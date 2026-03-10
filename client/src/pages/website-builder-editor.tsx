import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Loader2,
  Sparkles,
  Send,
  Download,
  Monitor,
  Tablet,
  Smartphone,
  History,
  Palette,
  LayoutGrid,
  RotateCcw,
  Check,
  ChevronDown,
  ChevronUp,
  Bot,
  Wand2,
  Type,
  Droplets,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  GripVertical,
  SlidersHorizontal,
  ImagePlus,
  Link2,
  X,
  FileText,
  Plus,
  MousePointer2,
  Undo2,
  Redo2,
  PencilLine,
  Layers,
  Trash2,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import ChatbotConfigPanel from "@/components/chatbot-config-panel";
import SEOPanel from "@/components/editor-panels/seo-panel";
import PagesPanel from "@/components/editor-panels/pages-panel";
import FormBuilderPanel from "@/components/editor-panels/form-builder-panel";
import MediaLibraryPanel from "@/components/editor-panels/media-library-panel";
import VersionComparePanel from "@/components/editor-panels/version-compare-panel";
import AccessibilityPanel from "@/components/editor-panels/accessibility-panel";
import CodeInjectionPanel from "@/components/editor-panels/code-injection-panel";
import PerformancePanel from "@/components/editor-panels/performance-panel";
import SectionEditorPanel from "@/components/editor-panels/section-editor-panel";
import ElementEditorPanel from "@/components/editor-panels/element-editor-panel";
import SectionTemplatesPanel from "@/components/editor-panels/section-templates-panel";
import { useVisualEditor } from "@/hooks/use-visual-editor";
import { getEditorBridgeScript } from "@/lib/visual-editor-bridge";
import type { WebsiteProject, WebsiteVersion } from "@shared/schema";

type DeviceMode = "desktop" | "tablet" | "mobile";

type ProjectWithVersions = WebsiteProject & { versions: WebsiteVersion[] };

const styleTemplates = [
  { id: "minimal", label: "Minimal" },
  { id: "bold", label: "Bold" },
  { id: "corporate", label: "Corporate" },
  { id: "creative", label: "Creative" },
  { id: "modern", label: "Modern" },
];

const sectionOptions = [
  { id: "hero", label: "Hero" },
  { id: "about", label: "About" },
  { id: "services", label: "Services" },
  { id: "testimonials", label: "Testimonials" },
  { id: "pricing", label: "Pricing" },
  { id: "team", label: "Team" },
  { id: "portfolio", label: "Portfolio" },
  { id: "faq", label: "FAQ" },
  { id: "contact", label: "Contact" },
  { id: "blog", label: "Blog" },
];

const fontOptions = [
  "Inter",
  "Roboto",
  "Open Sans",
  "Lato",
  "Montserrat",
  "Poppins",
  "Playfair Display",
  "Merriweather",
  "Raleway",
  "Nunito",
  "Source Sans 3",
  "DM Sans",
  "Outfit",
  "Space Grotesk",
];

const colorPresets = [
  { name: "Professional Blue", bg: "#ffffff", text: "#1a1a2e", accent: "#3b82f6", secondary: "#60a5fa" },
  { name: "Warm Sunset", bg: "#fffbf5", text: "#2d1b00", accent: "#f97316", secondary: "#fb923c" },
  { name: "Nature Green", bg: "#f0fdf4", text: "#14532d", accent: "#22c55e", secondary: "#4ade80" },
  { name: "Elegant Dark", bg: "#1a1a2e", text: "#e2e8f0", accent: "#a78bfa", secondary: "#c4b5fd" },
  { name: "Fresh Coral", bg: "#fff5f5", text: "#1a1a2e", accent: "#f43f5e", secondary: "#fb7185" },
];

function ImageSwapInput({ onApply, onCancel }: { onApply: (url: string) => void; onCancel: () => void }) {
  const [imageUrl, setImageUrl] = useState("");
  return (
    <div className="p-3 border-t space-y-2">
      <Label className="text-xs">Replace Image URL</Label>
      <div className="flex gap-2">
        <Input
          placeholder="https://example.com/image.jpg"
          value={imageUrl}
          onChange={e => setImageUrl(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter" && imageUrl.trim()) onApply(imageUrl.trim());
          }}
          className="text-xs"
          data-testid="input-image-url"
        />
        <Button
          size="sm"
          onClick={() => { if (imageUrl.trim()) onApply(imageUrl.trim()); }}
          disabled={!imageUrl.trim()}
          data-testid="button-apply-image"
        >
          Apply
        </Button>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="w-full"
        onClick={onCancel}
        data-testid="button-cancel-image"
      >
        Cancel
      </Button>
    </div>
  );
}

export default function WebsiteBuilderEditor() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const editModeRef = useRef(false);
  const [deviceMode, setDeviceMode] = useState<DeviceMode>("desktop");
  const [iterationPrompt, setIterationPrompt] = useState("");
  const [showSidebar, setShowSidebar] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [activePanel, setActivePanel] = useState<"style" | "sections" | "history" | "chatbot" | "customize" | "seo" | "pages" | "forms" | "media" | "compare" | "accessibility" | "code" | "performance" | "visual-section" | "visual-element" | "visual-templates" | null>(null);
  const [customizeTab, setCustomizeTab] = useState<"typography" | "colors" | "sections" | "spacing">("typography");
  const [customizations, setCustomizations] = useState({
    headingFont: "Inter",
    bodyFont: "Inter",
    headingSize: 42,
    bodySize: 16,
    bgColor: "#ffffff",
    textColor: "#333333",
    accentColor: "#6366F1",
    secondaryColor: "#8B5CF6",
    sectionPadding: 60,
    contentWidth: 1200,
  });
  const [sectionOrder, setSectionOrder] = useState<{ id: string; label: string; visible: boolean }[]>([]);

  const { data: project, isLoading } = useQuery<ProjectWithVersions>({
    queryKey: ["/api/website-projects", id],
  });

  const { data: chatbotConfig } = useQuery<{ id: string; enabled: boolean }>({
    queryKey: ["/api/chatbot-config", id],
    enabled: !!id,
  });

  const saveVisualEditMutation = useMutation({
    mutationFn: async (html: string) => {
      const res = await apiRequest("PATCH", `/api/website-projects/${id}`, { currentHtml: html });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", id] });
    },
  });

  const handleVisualHtmlChange = useCallback((html: string) => {
    if (!id) return;
    saveVisualEditMutation.mutate(html);
  }, [id, saveVisualEditMutation]);

  const visualEditor = useVisualEditor(iframeRef, handleVisualHtmlChange);

  useEffect(() => {
    if (visualEditor.selectedElement) {
      setShowSidebar(true);
      if (visualEditor.selectedElement.type === "section") {
        setActivePanel("visual-section");
      } else {
        setActivePanel("visual-element");
      }
    }
  }, [visualEditor.selectedElement]);

  useEffect(() => {
    if (project?.sections) {
      const projectSections = project.sections as string[];
      setSectionOrder(
        sectionOptions.map(s => ({
          id: s.id,
          label: s.label,
          visible: projectSections.includes(s.id),
        }))
      );
    }
  }, [project?.sections]);


  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/website-builder/generate", { projectId: id });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", id] });
      toast({ title: "Website Generated", description: "Your website is ready! Check the preview." });
    },
    onError: (error: Error) => {
      toast({ title: "Generation Failed", description: error.message, variant: "destructive" });
    },
  });

  const iterateMutation = useMutation({
    mutationFn: async (prompt: string) => {
      const res = await apiRequest("POST", "/api/website-builder/iterate", { projectId: id, prompt });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", id] });
      setIterationPrompt("");
      toast({ title: "Changes Applied", description: "Your website has been updated." });
    },
    onError: (error: Error) => {
      toast({ title: "Update Failed", description: error.message, variant: "destructive" });
    },
  });

  const applyStyleMutation = useMutation({
    mutationFn: async (style: string) => {
      const res = await apiRequest("POST", "/api/website-builder/apply-style", { projectId: id, style });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", id] });
      toast({ title: "Style Applied", description: "Design style has been updated." });
    },
    onError: (error: Error) => {
      toast({ title: "Style Update Failed", description: error.message, variant: "destructive" });
    },
  });

  const restoreVersionMutation = useMutation({
    mutationFn: async (versionId: string) => {
      const res = await apiRequest("POST", "/api/website-builder/restore-version", { projectId: id, versionId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", id] });
      toast({ title: "Version Restored", description: "Previous version has been restored." });
    },
    onError: (error: Error) => {
      toast({ title: "Restore Failed", description: error.message, variant: "destructive" });
    },
  });

  const updateSectionsMutation = useMutation({
    mutationFn: async (sections: string[]) => {
      const res = await apiRequest("PATCH", `/api/website-projects/${id}`, { sections });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", id] });
    },
  });


  const getActivePageHtml = () => {
    const pages = project?.pages as any;
    if (pages?.activePageId && pages?.items?.length) {
      const activePage = pages.items.find((p: any) => p.id === pages.activePageId);
      if (activePage?.html) return activePage.html;
    }
    return project?.currentHtml || "";
  };

  const getProcessedHtml = (html: string) => {
    let processed = html;

    const seo = project?.seoSettings as any;
    if (seo) {
      const seoTags: string[] = [];
      if (seo.metaTitle) seoTags.push(`<title>${seo.metaTitle}</title>`);
      if (seo.metaDescription) seoTags.push(`<meta name="description" content="${seo.metaDescription}">`);
      if (seo.keywords) {
        const kw = typeof seo.keywords === 'string' ? seo.keywords : seo.keywords.join(', ');
        if (kw) seoTags.push(`<meta name="keywords" content="${kw}">`);
      }
      if (seo.ogTitle) seoTags.push(`<meta property="og:title" content="${seo.ogTitle}">`);
      if (seo.ogDescription) seoTags.push(`<meta property="og:description" content="${seo.ogDescription}">`);
      if (seo.ogImage) seoTags.push(`<meta property="og:image" content="${seo.ogImage}">`);
      if (seo.canonicalUrl) seoTags.push(`<link rel="canonical" href="${seo.canonicalUrl}">`);
      if (seo.robots) seoTags.push(`<meta name="robots" content="${seo.robots}">`);
      if (seoTags.length > 0) {
        const seoBlock = `\n<!-- SEO Settings -->\n${seoTags.join('\n')}\n`;
        if (processed.includes("</head>")) {
          processed = processed.replace("</head>", seoBlock + "</head>");
        }
      }
    }

    const customCode = project?.customCode as any;
    if (customCode?.head && processed.includes("</head>")) {
      processed = processed.replace("</head>", `\n<!-- Custom Head Code -->\n${customCode.head}\n</head>`);
    }
    if (customCode?.body && processed.includes("</body>")) {
      processed = processed.replace("</body>", `\n<!-- Custom Body Code -->\n${customCode.body}\n</body>`);
    }

    if (chatbotConfig?.enabled && chatbotConfig?.id && !processed.includes("agentive-chatbot-widget")) {
      const baseUrl = window.location.origin;
      const embedSnippet = `\n<!-- Agentive Chatbot Widget -->\n<script>\n(function() {\n  var chatbot = document.createElement('div');\n  chatbot.id = 'agentive-chatbot-widget';\n  document.body.appendChild(chatbot);\n  var script = document.createElement('script');\n  script.src = '${baseUrl}/api/chatbot-widget/${chatbotConfig.id}/widget.js';\n  script.async = true;\n  document.body.appendChild(script);\n})();\n</script>\n`;
      if (processed.includes("</body>")) {
        processed = processed.replace("</body>", embedSnippet + "</body>");
      } else {
        processed = processed + embedSnippet;
      }
    }

    return processed;
  };

  const writeIframeContent = useCallback(() => {
    if (editModeRef.current && !visualEditor.editMode) {
      editModeRef.current = false;
    }
    if (editModeRef.current) {
      return;
    }
    const html = getActivePageHtml();
    if (html && iframeRef.current) {
      const doc = iframeRef.current.contentDocument;
      if (doc) {
        let processed = getProcessedHtml(html);
        if (visualEditor.editMode) {
          const bridgeScript = getEditorBridgeScript();
          if (processed.includes("</body>")) {
            processed = processed.replace("</body>", bridgeScript + "</body>");
          } else {
            processed = processed + bridgeScript;
          }
        }
        doc.open();
        doc.write(processed);
        doc.close();
        if (visualEditor.editMode) {
          editModeRef.current = true;
          visualEditor.initializeHistory(html);
        }
      }
    }
  }, [project?.currentHtml, chatbotConfig?.enabled, chatbotConfig?.id, project?.seoSettings, project?.customCode, (project?.pages as any)?.activePageId, visualEditor.editMode]);

  useEffect(() => {
    writeIframeContent();
  }, [writeIframeContent]);

  useEffect(() => {
    if (!visualEditor.editMode) {
      editModeRef.current = false;
    }
  }, [visualEditor.editMode]);

  const handleIterate = () => {
    if (!iterationPrompt.trim()) return;
    iterateMutation.mutate(iterationPrompt);
  };

  const handleExport = () => {
    const html = getActivePageHtml();
    if (!html) return;
    const blob = new Blob([getProcessedHtml(html)], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.businessName.replace(/\s+/g, "-").toLowerCase()}-website.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: "Downloaded", description: "Your website file has been downloaded." });
  };

  const toggleSection = (sectionId: string) => {
    if (!project) return;
    const current = (project.sections as string[]) || [];
    const updated = current.includes(sectionId)
      ? current.filter(s => s !== sectionId)
      : [...current, sectionId];
    updateSectionsMutation.mutate(updated);
  };

  const getDeviceWidth = () => {
    switch (deviceMode) {
      case "mobile": return "375px";
      case "tablet": return "768px";
      default: return "100%";
    }
  };

  const moveSectionUp = (index: number) => {
    if (index === 0) return;
    const newOrder = [...sectionOrder];
    [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    setSectionOrder(newOrder);
  };

  const moveSectionDown = (index: number) => {
    if (index === sectionOrder.length - 1) return;
    const newOrder = [...sectionOrder];
    [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
    setSectionOrder(newOrder);
  };

  const toggleSectionVisibility = (index: number) => {
    const newOrder = [...sectionOrder];
    newOrder[index] = { ...newOrder[index], visible: !newOrder[index].visible };
    setSectionOrder(newOrder);
  };

  const handleApplyCustomizations = () => {
    const visibleSections = sectionOrder.filter(s => s.visible).map(s => s.id);
    updateSectionsMutation.mutate(visibleSections);

    const prompt = `Apply these design customizations to the website:
- Heading font: ${customizations.headingFont}, size: ${customizations.headingSize}px
- Body font: ${customizations.bodyFont}, size: ${customizations.bodySize}px
- Background color: ${customizations.bgColor}
- Text color: ${customizations.textColor}
- Accent/primary color: ${customizations.accentColor}
- Secondary color: ${customizations.secondaryColor}
- Section padding: ${customizations.sectionPadding}px top and bottom
- Content max-width: ${customizations.contentWidth}px
Load the fonts from Google Fonts CDN. Apply these changes consistently throughout all sections.`;
    iterateMutation.mutate(prompt);
  };

  const applyColorPreset = (preset: typeof colorPresets[0]) => {
    setCustomizations(prev => ({
      ...prev,
      bgColor: preset.bg,
      textColor: preset.text,
      accentColor: preset.accent,
      secondaryColor: preset.secondary,
    }));
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <div className="p-4 border-b">
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="flex-1 p-4">
          <Skeleton className="h-full" />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Project not found.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/website-builder")}>
          Back to Projects
        </Button>
      </div>
    );
  }

  const isGenerating = generateMutation.isPending;
  const isIterating = iterateMutation.isPending;
  const isApplyingStyle = applyStyleMutation.isPending;
  const isBusy = isGenerating || isIterating || isApplyingStyle;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-2 border-b bg-background flex-wrap">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => navigate("/website-builder")} data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="font-semibold text-sm" data-testid="text-project-title">{project.businessName}</h2>
            <p className="text-xs text-muted-foreground">{project.industry} &middot; {project.selectedStyle} style</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center border rounded-lg overflow-visible">
            <Button
              variant={deviceMode === "desktop" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setDeviceMode("desktop")}
              data-testid="button-device-desktop"
            >
              <Monitor className="h-4 w-4" />
            </Button>
            <Button
              variant={deviceMode === "tablet" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setDeviceMode("tablet")}
              data-testid="button-device-tablet"
            >
              <Tablet className="h-4 w-4" />
            </Button>
            <Button
              variant={deviceMode === "mobile" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setDeviceMode("mobile")}
              data-testid="button-device-mobile"
            >
              <Smartphone className="h-4 w-4" />
            </Button>
          </div>

          {project.currentHtml && (
            <>
              <div className="flex items-center border rounded-lg overflow-visible">
                <Button
                  variant={visualEditor.editMode ? "default" : "ghost"}
                  size="sm"
                  onClick={() => {
                    const wasEditMode = visualEditor.editMode;
                    visualEditor.setEditMode(!wasEditMode);
                    if (wasEditMode) {
                      visualEditor.deselectElement();
                      setActivePanel(null);
                    }
                  }}
                  data-testid="button-toggle-edit-mode"
                >
                  <MousePointer2 className="h-3 w-3 mr-1" />
                  {visualEditor.editMode ? "Exit Edit" : "Visual Edit"}
                </Button>
                {visualEditor.editMode && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => visualEditor.deleteSelected()}
                    disabled={!visualEditor.selectedElement}
                    data-testid="button-delete-selected"
                    title="Delete selected element"
                    className="text-destructive"
                  >
                    <Trash2 className="h-3 w-3 mr-1" />
                    Delete
                  </Button>
                )}
              </div>

              {visualEditor.editMode && (
                <>
                  <Button
                    variant={activePanel === "visual-templates" ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setShowSidebar(true);
                      setActivePanel(activePanel === "visual-templates" ? null : "visual-templates");
                    }}
                    data-testid="button-insert-section"
                    title="Insert a new section"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Insert Section
                  </Button>
                  <div className="flex items-center border rounded-lg overflow-visible">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={visualEditor.undo}
                      disabled={!visualEditor.canUndo}
                      data-testid="button-undo"
                      title="Undo (Ctrl+Z)"
                    >
                      <Undo2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={visualEditor.redo}
                      disabled={!visualEditor.canRedo}
                      data-testid="button-redo"
                      title="Redo (Ctrl+Y)"
                    >
                      <Redo2 className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}

              <Button variant="outline" size="sm" onClick={handleExport} data-testid="button-export">
                <Download className="h-3 w-3 mr-1" />
                Export
              </Button>
            </>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowSidebar(!showSidebar)}
          >
            {showSidebar ? <ChevronUp className="h-3 w-3 mr-1" /> : <ChevronDown className="h-3 w-3 mr-1" />}
            Tools
          </Button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 bg-muted/50 flex items-start justify-center p-4 overflow-auto">
            {project.currentHtml ? (
              <div
                className="bg-white shadow-lg transition-all duration-300 h-full"
                style={{ width: getDeviceWidth(), maxWidth: "100%" }}
              >
                <iframe
                  ref={iframeRef}
                  className="w-full h-full border-0"
                  title="Website Preview"
                  sandbox="allow-scripts allow-same-origin"
                  data-testid="iframe-preview"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <Sparkles className="h-16 w-16 text-primary/30 mb-4" />
                <h3 className="text-lg font-semibold">Ready to Build</h3>
                <p className="text-muted-foreground mt-2 max-w-md">
                  Click the button below to generate your website. The AI will create a complete,
                  professional website based on your business details.
                </p>
                <Button
                  className="mt-6"
                  onClick={() => generateMutation.mutate()}
                  disabled={isGenerating}
                  data-testid="button-generate-initial"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Generating Your Website...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Generate Website
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>

          {project.currentHtml && (
            <div className="border-t p-3 bg-background">
              <div className="flex gap-2 max-w-3xl mx-auto">
                <Input
                  placeholder="Describe changes, e.g. 'Make the hero section bolder' or 'Add a dark mode theme'"
                  value={iterationPrompt}
                  onChange={e => setIterationPrompt(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleIterate(); } }}
                  disabled={isBusy}
                  data-testid="input-iteration"
                />
                <Button
                  onClick={handleIterate}
                  disabled={!iterationPrompt.trim() || isBusy}
                  data-testid="button-iterate"
                >
                  {isIterating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => generateMutation.mutate()}
                  disabled={isBusy}
                  data-testid="button-regenerate"
                >
                  {isGenerating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {isBusy && (
                <p className="text-xs text-center text-muted-foreground mt-2">
                  AI is working on your website. This may take a moment...
                </p>
              )}
            </div>
          )}
        </div>

        {showSidebar && (
          <div className="w-64 border-l bg-background overflow-y-auto flex-shrink-0">
            <div className="p-3 space-y-1">
              <Button
                variant={activePanel === "customize" ? "secondary" : "ghost"}
                className="w-full justify-start"
                onClick={() => setActivePanel(activePanel === "customize" ? null : "customize")}
                data-testid="button-panel-customize"
              >
                <Wand2 className="h-4 w-4 mr-2" />
                Customize
              </Button>
              <Button
                variant={activePanel === "style" ? "secondary" : "ghost"}
                className="w-full justify-start"
                onClick={() => setActivePanel(activePanel === "style" ? null : "style")}
                data-testid="button-panel-style"
              >
                <Palette className="h-4 w-4 mr-2" />
                Style Templates
              </Button>
              <Button
                variant={activePanel === "sections" ? "secondary" : "ghost"}
                className="w-full justify-start"
                onClick={() => setActivePanel(activePanel === "sections" ? null : "sections")}
                data-testid="button-panel-sections"
              >
                <LayoutGrid className="h-4 w-4 mr-2" />
                Sections
              </Button>
              <Button
                variant={activePanel === "pages" ? "secondary" : "ghost"}
                className="w-full justify-start"
                onClick={() => setActivePanel(activePanel === "pages" ? null : "pages")}
                data-testid="button-panel-pages"
              >
                <FileText className="h-4 w-4 mr-2" />
                Pages
              </Button>
              <Button
                variant={activePanel === "history" ? "secondary" : "ghost"}
                className="w-full justify-start"
                onClick={() => setActivePanel(activePanel === "history" ? null : "history")}
                data-testid="button-panel-history"
              >
                <History className="h-4 w-4 mr-2" />
                Version History
              </Button>
              <Button
                variant={activePanel === "chatbot" ? "secondary" : "ghost"}
                className="w-full justify-start"
                onClick={() => setActivePanel(activePanel === "chatbot" ? null : "chatbot")}
                data-testid="button-panel-chatbot"
              >
                <Bot className="h-4 w-4 mr-2" />
                AI Chatbot
              </Button>

              {visualEditor.editMode && (
                <>
                  <div className="border-t my-2" />
                  <p className="text-[10px] font-medium text-muted-foreground px-2 py-1 uppercase tracking-wider">Visual Editor</p>

                  {visualEditor.selectedElement && (
                    <Button
                      variant={activePanel === "visual-section" || activePanel === "visual-element" ? "secondary" : "ghost"}
                      className="w-full justify-start"
                      onClick={() => setActivePanel(
                        visualEditor.selectedElement?.type === "section" ? "visual-section" : "visual-element"
                      )}
                      data-testid="button-panel-visual-editor"
                    >
                      <PencilLine className="h-4 w-4 mr-2" />
                      {visualEditor.selectedElement.type === "section" ? "Section Style" : "Element Style"}
                    </Button>
                  )}

                  <Button
                    variant={activePanel === "visual-templates" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActivePanel(activePanel === "visual-templates" ? null : "visual-templates")}
                    data-testid="button-panel-visual-templates"
                  >
                    <Layers className="h-4 w-4 mr-2" />
                    Section Templates
                  </Button>

                  {visualEditor.selectedElement && (
                    <div className="px-2 py-1.5">
                      <p className="text-[10px] text-muted-foreground">
                        Selected: <span className="font-medium">{visualEditor.selectedElement.type}</span> &lt;{visualEditor.selectedElement.tag}&gt;
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full justify-start mt-1 text-xs"
                        onClick={() => {
                          visualEditor.deselectElement();
                          setActivePanel(null);
                        }}
                        data-testid="button-deselect"
                      >
                        <X className="h-3 w-3 mr-1" />
                        Deselect
                      </Button>
                    </div>
                  )}
                </>
              )}

              <div className="border-t my-2" />
              <button
                onClick={() => {
                  const willCollapse = showAdvanced;
                  setShowAdvanced(!showAdvanced);
                  if (willCollapse) {
                    const advancedPanels = ["seo", "pages", "forms", "media", "compare", "accessibility", "code", "performance"];
                    if (activePanel && advancedPanels.includes(activePanel)) {
                      setActivePanel(null);
                    }
                  }
                }}
                className="w-full flex items-center justify-between px-2 py-1 hover-elevate rounded-md"
                data-testid="button-toggle-advanced"
              >
                <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Advanced</span>
                {showAdvanced ? <ChevronUp className="h-3 w-3 text-muted-foreground" /> : <ChevronDown className="h-3 w-3 text-muted-foreground" />}
              </button>

              {showAdvanced && (
                <>
                  <Button
                    variant={activePanel === "seo" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActivePanel(activePanel === "seo" ? null : "seo")}
                    data-testid="button-panel-seo"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    SEO Manager
                  </Button>
                  <Button
                    variant={activePanel === "pages" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActivePanel(activePanel === "pages" ? null : "pages")}
                    data-testid="button-panel-pages"
                  >
                    <LayoutGrid className="h-4 w-4 mr-2" />
                    Pages
                  </Button>
                  <Button
                    variant={activePanel === "forms" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActivePanel(activePanel === "forms" ? null : "forms")}
                    data-testid="button-panel-forms"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Form Builder
                  </Button>
                  <Button
                    variant={activePanel === "media" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActivePanel(activePanel === "media" ? null : "media")}
                    data-testid="button-panel-media"
                  >
                    <ImagePlus className="h-4 w-4 mr-2" />
                    Media Library
                  </Button>
                  <Button
                    variant={activePanel === "compare" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActivePanel(activePanel === "compare" ? null : "compare")}
                    data-testid="button-panel-compare"
                  >
                    <SlidersHorizontal className="h-4 w-4 mr-2" />
                    Compare Versions
                  </Button>
                  <Button
                    variant={activePanel === "accessibility" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActivePanel(activePanel === "accessibility" ? null : "accessibility")}
                    data-testid="button-panel-accessibility"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Accessibility
                  </Button>
                  <Button
                    variant={activePanel === "code" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActivePanel(activePanel === "code" ? null : "code")}
                    data-testid="button-panel-code"
                  >
                    <Link2 className="h-4 w-4 mr-2" />
                    Custom Code
                  </Button>
                  <Button
                    variant={activePanel === "performance" ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActivePanel(activePanel === "performance" ? null : "performance")}
                    data-testid="button-panel-performance"
                  >
                    <Sparkles className="h-4 w-4 mr-2" />
                    Performance
                  </Button>
                </>
              )}
            </div>

            {activePanel === "customize" && (
              <div className="border-t">
                <div className="p-3 flex gap-1">
                  <button
                    onClick={() => setCustomizeTab("typography")}
                    className={`flex-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors toggle-elevate ${customizeTab === "typography" ? "toggle-elevated bg-primary/10 text-primary" : ""}`}
                    data-testid="tab-typography"
                  >
                    <Type className="h-3 w-3 mx-auto mb-0.5" />
                    Type
                  </button>
                  <button
                    onClick={() => setCustomizeTab("colors")}
                    className={`flex-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors toggle-elevate ${customizeTab === "colors" ? "toggle-elevated bg-primary/10 text-primary" : ""}`}
                    data-testid="tab-colors"
                  >
                    <Droplets className="h-3 w-3 mx-auto mb-0.5" />
                    Colors
                  </button>
                  <button
                    onClick={() => setCustomizeTab("sections")}
                    className={`flex-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors toggle-elevate ${customizeTab === "sections" ? "toggle-elevated bg-primary/10 text-primary" : ""}`}
                    data-testid="tab-sections"
                  >
                    <LayoutGrid className="h-3 w-3 mx-auto mb-0.5" />
                    Order
                  </button>
                  <button
                    onClick={() => setCustomizeTab("spacing")}
                    className={`flex-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors toggle-elevate ${customizeTab === "spacing" ? "toggle-elevated bg-primary/10 text-primary" : ""}`}
                    data-testid="tab-spacing"
                  >
                    <SlidersHorizontal className="h-3 w-3 mx-auto mb-0.5" />
                    Space
                  </button>
                </div>

                <div className="p-3 border-t space-y-3">
                  {customizeTab === "typography" && (
                    <>
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Heading Font</Label>
                        <Select
                          value={customizations.headingFont}
                          onValueChange={(val) => setCustomizations(prev => ({ ...prev, headingFont: val }))}
                        >
                          <SelectTrigger data-testid="select-heading-font">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {fontOptions.map(font => (
                              <SelectItem key={font} value={font}>{font}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Body Font</Label>
                        <Select
                          value={customizations.bodyFont}
                          onValueChange={(val) => setCustomizations(prev => ({ ...prev, bodyFont: val }))}
                        >
                          <SelectTrigger data-testid="select-body-font">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {fontOptions.map(font => (
                              <SelectItem key={font} value={font}>{font}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs text-muted-foreground">Heading Size</Label>
                          <span className="text-xs font-medium">{customizations.headingSize}px</span>
                        </div>
                        <input
                          type="range"
                          min={24}
                          max={72}
                          value={customizations.headingSize}
                          onChange={e => setCustomizations(prev => ({ ...prev, headingSize: Number(e.target.value) }))}
                          className="w-full accent-primary"
                          data-testid="slider-heading-size"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs text-muted-foreground">Body Size</Label>
                          <span className="text-xs font-medium">{customizations.bodySize}px</span>
                        </div>
                        <input
                          type="range"
                          min={12}
                          max={24}
                          value={customizations.bodySize}
                          onChange={e => setCustomizations(prev => ({ ...prev, bodySize: Number(e.target.value) }))}
                          className="w-full accent-primary"
                          data-testid="slider-body-size"
                        />
                      </div>
                    </>
                  )}

                  {customizeTab === "colors" && (
                    <>
                      <Label className="text-xs text-muted-foreground">Color Scheme</Label>
                      <div className="space-y-2">
                        {colorPresets.map(preset => (
                          <button
                            key={preset.name}
                            onClick={() => applyColorPreset(preset)}
                            className="w-full text-left px-3 py-2 rounded-md text-sm border border-border transition-colors flex items-center gap-2 toggle-elevate"
                            data-testid={`preset-${preset.name.toLowerCase().replace(/\s+/g, "-")}`}
                          >
                            <div className="flex gap-1">
                              <div className="h-4 w-4 rounded-full border" style={{ backgroundColor: preset.bg }} />
                              <div className="h-4 w-4 rounded-full border" style={{ backgroundColor: preset.accent }} />
                              <div className="h-4 w-4 rounded-full border" style={{ backgroundColor: preset.secondary }} />
                            </div>
                            <span>{preset.name}</span>
                          </button>
                        ))}
                      </div>

                      <div className="border-t pt-3 space-y-3">
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Background</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={customizations.bgColor}
                              onChange={e => setCustomizations(prev => ({ ...prev, bgColor: e.target.value }))}
                              className="h-9 w-9 rounded-md border cursor-pointer"
                              data-testid="input-bg-color"
                            />
                            <span className="text-xs font-mono text-muted-foreground">{customizations.bgColor}</span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Text</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={customizations.textColor}
                              onChange={e => setCustomizations(prev => ({ ...prev, textColor: e.target.value }))}
                              className="h-9 w-9 rounded-md border cursor-pointer"
                              data-testid="input-text-color"
                            />
                            <span className="text-xs font-mono text-muted-foreground">{customizations.textColor}</span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Accent / Primary</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={customizations.accentColor}
                              onChange={e => setCustomizations(prev => ({ ...prev, accentColor: e.target.value }))}
                              className="h-9 w-9 rounded-md border cursor-pointer"
                              data-testid="input-accent-color"
                            />
                            <span className="text-xs font-mono text-muted-foreground">{customizations.accentColor}</span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Secondary</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={customizations.secondaryColor}
                              onChange={e => setCustomizations(prev => ({ ...prev, secondaryColor: e.target.value }))}
                              className="h-9 w-9 rounded-md border cursor-pointer"
                              data-testid="input-secondary-color"
                            />
                            <span className="text-xs font-mono text-muted-foreground">{customizations.secondaryColor}</span>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {customizeTab === "sections" && (
                    <>
                      <Label className="text-xs text-muted-foreground">Reorder & Toggle Sections</Label>
                      <div className="space-y-1">
                        {sectionOrder.map((section, index) => (
                          <div
                            key={section.id}
                            className="flex items-center gap-1 px-2 py-1.5 rounded-md border border-border text-sm"
                            data-testid={`section-row-${section.id}`}
                          >
                            <GripVertical className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                            <span className={`flex-1 truncate ${!section.visible ? "text-muted-foreground line-through" : ""}`}>
                              {section.label}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => moveSectionUp(index)}
                              disabled={index === 0}
                              data-testid={`move-up-${section.id}`}
                            >
                              <ArrowUp className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => moveSectionDown(index)}
                              disabled={index === sectionOrder.length - 1}
                              data-testid={`move-down-${section.id}`}
                            >
                              <ArrowDown className="h-3 w-3" />
                            </Button>
                            <Switch
                              checked={section.visible}
                              onCheckedChange={() => toggleSectionVisibility(index)}
                              data-testid={`toggle-visibility-${section.id}`}
                            />
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {customizeTab === "spacing" && (
                    <>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs text-muted-foreground">Section Padding</Label>
                          <span className="text-xs font-medium">{customizations.sectionPadding}px</span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={120}
                          value={customizations.sectionPadding}
                          onChange={e => setCustomizations(prev => ({ ...prev, sectionPadding: Number(e.target.value) }))}
                          className="w-full accent-primary"
                          data-testid="slider-section-padding"
                        />
                        <p className="text-xs text-muted-foreground">Top and bottom padding for each section</p>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs text-muted-foreground">Content Max Width</Label>
                          <span className="text-xs font-medium">{customizations.contentWidth}px</span>
                        </div>
                        <input
                          type="range"
                          min={800}
                          max={1400}
                          value={customizations.contentWidth}
                          onChange={e => setCustomizations(prev => ({ ...prev, contentWidth: Number(e.target.value) }))}
                          className="w-full accent-primary"
                          data-testid="slider-content-width"
                        />
                        <p className="text-xs text-muted-foreground">Maximum width of content area</p>
                      </div>
                    </>
                  )}
                </div>

                <div className="p-3 border-t">
                  <Button
                    className="w-full"
                    onClick={handleApplyCustomizations}
                    disabled={isBusy}
                    data-testid="button-apply-customizations"
                  >
                    {isIterating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Applying...
                      </>
                    ) : (
                      <>
                        <Wand2 className="h-4 w-4 mr-2" />
                        Apply Customizations
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {activePanel === "style" && (
              <div className="p-3 border-t space-y-2">
                <Label className="text-xs text-muted-foreground">Design Style</Label>
                {styleTemplates.map(style => (
                  <button
                    key={style.id}
                    onClick={() => applyStyleMutation.mutate(style.id)}
                    disabled={isBusy}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm border transition-colors flex items-center justify-between ${
                      project.selectedStyle === style.id
                        ? "border-primary bg-primary/10"
                        : "border-border hover-elevate"
                    }`}
                    data-testid={`apply-style-${style.id}`}
                  >
                    <span>{style.label}</span>
                    {project.selectedStyle === style.id && <Check className="h-3 w-3 text-primary" />}
                  </button>
                ))}
              </div>
            )}

            {activePanel === "sections" && (
              <div className="p-3 border-t space-y-2">
                <Label className="text-xs text-muted-foreground">Page Sections</Label>
                {sectionOptions.map(section => {
                  const isActive = ((project.sections as string[]) || []).includes(section.id);
                  return (
                    <button
                      key={section.id}
                      onClick={() => toggleSection(section.id)}
                      className={`w-full text-left px-3 py-2 rounded-md text-sm border transition-colors flex items-center justify-between ${
                        isActive
                          ? "border-primary bg-primary/10"
                          : "border-border hover-elevate"
                      }`}
                      data-testid={`toggle-section-${section.id}`}
                    >
                      <span>{section.label}</span>
                      {isActive && <Check className="h-3 w-3 text-primary" />}
                    </button>
                  );
                })}
                {project.currentHtml && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Changes will apply on next generation or iteration.
                  </p>
                )}
              </div>
            )}

            {activePanel === "history" && (
              <div className="p-3 border-t space-y-2">
                <Label className="text-xs text-muted-foreground">Version History</Label>
                {project.versions && project.versions.length > 0 ? (
                  project.versions.map(version => (
                    <div
                      key={version.id}
                      className="p-2 border rounded-md text-sm space-y-1"
                      data-testid={`version-${version.id}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="secondary">v{version.versionNumber}</Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => restoreVersionMutation.mutate(version.id)}
                          disabled={isBusy}
                          data-testid={`restore-version-${version.id}`}
                        >
                          <RotateCcw className="h-3 w-3 mr-1" />
                          Restore
                        </Button>
                      </div>
                      {version.prompt && (
                        <p className="text-xs text-muted-foreground truncate">{version.prompt}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {version.createdAt
                          ? new Date(version.createdAt).toLocaleString()
                          : ""}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">No versions yet. Generate a website to start.</p>
                )}
              </div>
            )}

            {activePanel === "chatbot" && id && (
              <div className="border-t">
                <ChatbotConfigPanel projectId={id} />
              </div>
            )}

            {activePanel === "seo" && id && project && (
              <div className="border-t">
                <SEOPanel projectId={id} project={project} />
              </div>
            )}

            {activePanel === "pages" && id && project && (
              <div className="border-t">
                <PagesPanel projectId={id} project={project} />
              </div>
            )}

            {activePanel === "forms" && id && (
              <div className="border-t">
                <FormBuilderPanel projectId={id} />
              </div>
            )}

            {activePanel === "media" && id && (
              <div className="border-t">
                <MediaLibraryPanel projectId={id} />
              </div>
            )}

            {activePanel === "compare" && id && project && (
              <div className="border-t">
                <VersionComparePanel projectId={id} project={project} />
              </div>
            )}

            {activePanel === "accessibility" && id && project && (
              <div className="border-t">
                <AccessibilityPanel projectId={id} project={project} />
              </div>
            )}

            {activePanel === "code" && id && project && (
              <div className="border-t">
                <CodeInjectionPanel projectId={id} project={project} />
              </div>
            )}

            {activePanel === "performance" && id && project && (
              <div className="border-t">
                <PerformancePanel projectId={id} project={project} />
              </div>
            )}

            {activePanel === "visual-section" && visualEditor.selectedElement?.type === "section" && (
              <div className="border-t">
                <SectionEditorPanel
                  element={visualEditor.selectedElement}
                  sections={visualEditor.sections}
                  onApplyStyle={visualEditor.applyStyle}
                  onDeleteSection={visualEditor.deleteSection}
                  onMoveSection={visualEditor.moveSection}
                />
              </div>
            )}

            {activePanel === "visual-element" && visualEditor.selectedElement && visualEditor.selectedElement.type !== "section" && (
              <div className="border-t">
                <ElementEditorPanel
                  element={visualEditor.selectedElement}
                  onApplyStyle={visualEditor.applyStyle}
                  onImageSwap={() => visualEditor.setShowImagePicker(true)}
                />
                {visualEditor.showImagePicker && (
                  <ImageSwapInput
                    onApply={(url) => visualEditor.replaceImage(url)}
                    onCancel={() => visualEditor.setShowImagePicker(false)}
                  />
                )}
              </div>
            )}

            {activePanel === "visual-templates" && (
              <div className="border-t">
                <SectionTemplatesPanel
                  sections={visualEditor.sections}
                  onInsertSection={visualEditor.insertSection}
                  onDeleteSection={visualEditor.deleteSection}
                  onMoveSection={visualEditor.moveSection}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
