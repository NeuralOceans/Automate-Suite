import { useState, useCallback, useRef, useEffect } from "react";

export interface ElementInfo {
  type: "section" | "element" | "image" | "link" | "button" | "heading" | "text" | "form-field";
  tag: string;
  path: string;
  sectionIndex: number;
  text: string;
  src: string;
  href: string;
  styles: Record<string, string>;
  id: string;
  className: string;
  innerHTML: string;
}

export interface SectionInfo {
  index: number;
  label: string;
  tag: string;
}

interface HistoryEntry {
  html: string;
  timestamp: number;
}

const MAX_HISTORY = 50;

export function useVisualEditor(
  iframeRef: React.RefObject<HTMLIFrameElement | null>,
  onHtmlChange: (html: string) => void,
) {
  const [editMode, setEditMode] = useState(false);
  const [selectedElement, setSelectedElement] = useState<ElementInfo | null>(null);
  const [sections, setSections] = useState<SectionInfo[]>([]);
  const [showImagePicker, setShowImagePicker] = useState(false);

  const historyRef = useRef<HistoryEntry[]>([]);
  const historyIndexRef = useRef(-1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const sendToIframe = useCallback((type: string, data: Record<string, unknown> = {}) => {
    const iframe = iframeRef.current;
    if (!iframe?.contentWindow) return;
    iframe.contentWindow.postMessage({ source: "agentive-editor-parent", type, data }, "*");
  }, [iframeRef]);

  const pushHistory = useCallback((html: string) => {
    const history = historyRef.current;
    const idx = historyIndexRef.current;

    if (idx < history.length - 1) {
      historyRef.current = history.slice(0, idx + 1);
    }

    historyRef.current.push({ html, timestamp: Date.now() });
    if (historyRef.current.length > MAX_HISTORY) {
      historyRef.current.shift();
    }
    historyIndexRef.current = historyRef.current.length - 1;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
  }, []);

  const undo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current--;
    const entry = historyRef.current[historyIndexRef.current];
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(true);
    sendToIframe("replace-html", { html: entry.html });
    onHtmlChange(entry.html);
  }, [onHtmlChange, sendToIframe]);

  const redo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current++;
    const entry = historyRef.current[historyIndexRef.current];
    setCanUndo(true);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
    sendToIframe("replace-html", { html: entry.html });
    onHtmlChange(entry.html);
  }, [onHtmlChange, sendToIframe]);

  const applyStyle = useCallback((styles: Record<string, string>) => {
    sendToIframe("apply-style", { styles });
  }, [sendToIframe]);

  const deleteSection = useCallback((sectionIndex: number) => {
    sendToIframe("delete-section", { sectionIndex });
  }, [sendToIframe]);

  const deleteSelected = useCallback(() => {
    if (!selectedElement) return;
    if (selectedElement.type === "section") {
      sendToIframe("delete-section", { sectionIndex: selectedElement.sectionIndex });
    } else {
      sendToIframe("delete-element", {});
    }
    setSelectedElement(null);
  }, [sendToIframe, selectedElement]);

  const insertSection = useCallback((html: string, insertIndex: number) => {
    sendToIframe("insert-section", { html, insertIndex });
  }, [sendToIframe]);

  const replaceImage = useCallback((src: string) => {
    sendToIframe("replace-image", { src });
    setShowImagePicker(false);
  }, [sendToIframe]);

  const deselectElement = useCallback(() => {
    sendToIframe("deselect", {});
    setSelectedElement(null);
  }, [sendToIframe]);

  const requestSections = useCallback(() => {
    sendToIframe("get-sections", {});
  }, [sendToIframe]);

  const moveSection = useCallback((fromIndex: number, toIndex: number) => {
    sendToIframe("move-section", { fromIndex, toIndex });
  }, [sendToIframe]);

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (!e.data || e.data.source !== "agentive-editor") return;
      const { type, data } = e.data;

      switch (type) {
        case "element-selected":
          setSelectedElement(data as ElementInfo);
          if (data.type === "image") {
            setShowImagePicker(false);
          }
          break;
        case "element-deselected":
          setSelectedElement(null);
          break;
        case "html-changed":
          pushHistory(data.html);
          onHtmlChange(data.html);
          break;
        case "text-edited":
          break;
        case "sections-list":
          setSections(data.sections as SectionInfo[]);
          break;
        case "editor-ready":
          requestSections();
          break;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [pushHistory, onHtmlChange, requestSections]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!editMode) return;
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === "y" || (e.key === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editMode, undo, redo]);

  const initializeHistory = useCallback((html: string) => {
    historyRef.current = [{ html, timestamp: Date.now() }];
    historyIndexRef.current = 0;
    setCanUndo(false);
    setCanRedo(false);
  }, []);

  return {
    editMode,
    setEditMode,
    selectedElement,
    setSelectedElement,
    sections,
    showImagePicker,
    setShowImagePicker,
    canUndo,
    canRedo,
    undo,
    redo,
    applyStyle,
    deleteSection,
    deleteSelected,
    insertSection,
    replaceImage,
    deselectElement,
    requestSections,
    moveSection,
    sendToIframe,
    initializeHistory,
    pushHistory,
  };
}
