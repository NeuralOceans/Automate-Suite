import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2, Move, ChevronUp, ChevronDown } from "lucide-react";
import type { ElementInfo, SectionInfo } from "@/hooks/use-visual-editor";

function parsePixelValue(val: string): number {
  const n = parseFloat(val);
  return isNaN(n) ? 0 : Math.round(n);
}

function rgbToHex(rgb: string): string {
  if (rgb.startsWith("#")) return rgb;
  const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return "#000000";
  const r = parseInt(match[1]).toString(16).padStart(2, "0");
  const g = parseInt(match[2]).toString(16).padStart(2, "0");
  const b = parseInt(match[3]).toString(16).padStart(2, "0");
  return `#${r}${g}${b}`;
}

interface SectionEditorPanelProps {
  element: ElementInfo;
  sections: SectionInfo[];
  onApplyStyle: (styles: Record<string, string>) => void;
  onDeleteSection: (index: number) => void;
  onMoveSection: (fromIndex: number, toIndex: number) => void;
}

export default function SectionEditorPanel({
  element,
  sections,
  onApplyStyle,
  onDeleteSection,
  onMoveSection,
}: SectionEditorPanelProps) {
  const [bgColor, setBgColor] = useState("#ffffff");
  const [textColor, setTextColor] = useState("#000000");
  const [fontSize, setFontSize] = useState(16);
  const [paddingTop, setPaddingTop] = useState(40);
  const [paddingBottom, setPaddingBottom] = useState(40);
  const [paddingLeft, setPaddingLeft] = useState(20);
  const [paddingRight, setPaddingRight] = useState(20);
  const [textAlign, setTextAlign] = useState("left");
  const [borderRadius, setBorderRadius] = useState(0);
  const [borderWidth, setBorderWidth] = useState(0);
  const [borderColor, setBorderColor] = useState("#e5e7eb");

  useEffect(() => {
    if (element?.styles) {
      setBgColor(rgbToHex(element.styles.backgroundColor || ""));
      setTextColor(rgbToHex(element.styles.color || ""));
      setFontSize(parsePixelValue(element.styles.fontSize || "16px"));
      setPaddingTop(parsePixelValue(element.styles.paddingTop || "0"));
      setPaddingBottom(parsePixelValue(element.styles.paddingBottom || "0"));
      setPaddingLeft(parsePixelValue(element.styles.paddingLeft || "0"));
      setPaddingRight(parsePixelValue(element.styles.paddingRight || "0"));
      setTextAlign(element.styles.textAlign || "left");
      setBorderRadius(parsePixelValue(element.styles.borderRadius || "0"));
      setBorderWidth(parsePixelValue(element.styles.borderWidth || "0"));
      setBorderColor(rgbToHex(element.styles.borderColor || "#e5e7eb"));
    }
  }, [element]);

  const apply = (prop: string, value: string) => {
    onApplyStyle({ [prop]: value });
  };

  const sectionIdx = element.sectionIndex;
  const canMoveUp = sectionIdx > 0;
  const canMoveDown = sectionIdx < sections.length - 1;

  return (
    <div className="p-3 space-y-4" data-testid="section-editor-panel">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Section Editor</p>
          <p className="text-xs text-muted-foreground truncate">{element.tag}{element.id ? `#${element.id}` : ""}</p>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          disabled={!canMoveUp}
          onClick={() => onMoveSection(sectionIdx, sectionIdx - 1)}
          data-testid="button-move-section-up"
        >
          <ChevronUp className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          disabled={!canMoveDown}
          onClick={() => onMoveSection(sectionIdx, sectionIdx + 1)}
          data-testid="button-move-section-down"
        >
          <ChevronDown className="h-4 w-4" />
        </Button>
        <div className="flex-1" />
        <Button
          variant="destructive"
          size="sm"
          onClick={() => onDeleteSection(sectionIdx)}
          data-testid="button-delete-section"
        >
          <Trash2 className="h-3 w-3 mr-1" />
          Remove
        </Button>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label className="text-xs">Background Color</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={bgColor}
              onChange={e => {
                setBgColor(e.target.value);
                apply("backgroundColor", e.target.value);
              }}
              className="h-9 w-9 rounded-md border cursor-pointer"
              data-testid="input-section-bg-color"
            />
            <Input
              value={bgColor}
              onChange={e => {
                setBgColor(e.target.value);
                if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) {
                  apply("backgroundColor", e.target.value);
                }
              }}
              className="font-mono text-xs"
              data-testid="input-section-bg-hex"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Text Color</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={textColor}
              onChange={e => {
                setTextColor(e.target.value);
                apply("color", e.target.value);
              }}
              className="h-9 w-9 rounded-md border cursor-pointer"
              data-testid="input-section-text-color"
            />
            <Input
              value={textColor}
              onChange={e => {
                setTextColor(e.target.value);
                if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) {
                  apply("color", e.target.value);
                }
              }}
              className="font-mono text-xs"
              data-testid="input-section-text-hex"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Text Alignment</Label>
          <Select value={textAlign} onValueChange={v => { setTextAlign(v); apply("textAlign", v); }}>
            <SelectTrigger data-testid="select-text-align">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="center">Center</SelectItem>
              <SelectItem value="right">Right</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Font Size</Label>
            <span className="text-xs text-muted-foreground">{fontSize}px</span>
          </div>
          <input
            type="range"
            min={10}
            max={72}
            value={fontSize}
            onChange={e => {
              const v = Number(e.target.value);
              setFontSize(v);
              apply("fontSize", v + "px");
            }}
            className="w-full accent-primary"
            data-testid="slider-section-font-size"
          />
        </div>

        <div className="border-t pt-3">
          <Label className="text-xs font-medium">Padding</Label>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Top</Label>
              <Input
                type="number"
                min={0}
                max={200}
                value={paddingTop}
                onChange={e => {
                  const v = Number(e.target.value);
                  setPaddingTop(v);
                  apply("paddingTop", v + "px");
                }}
                className="text-xs"
                data-testid="input-padding-top"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Bottom</Label>
              <Input
                type="number"
                min={0}
                max={200}
                value={paddingBottom}
                onChange={e => {
                  const v = Number(e.target.value);
                  setPaddingBottom(v);
                  apply("paddingBottom", v + "px");
                }}
                className="text-xs"
                data-testid="input-padding-bottom"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Left</Label>
              <Input
                type="number"
                min={0}
                max={200}
                value={paddingLeft}
                onChange={e => {
                  const v = Number(e.target.value);
                  setPaddingLeft(v);
                  apply("paddingLeft", v + "px");
                }}
                className="text-xs"
                data-testid="input-padding-left"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Right</Label>
              <Input
                type="number"
                min={0}
                max={200}
                value={paddingRight}
                onChange={e => {
                  const v = Number(e.target.value);
                  setPaddingRight(v);
                  apply("paddingRight", v + "px");
                }}
                className="text-xs"
                data-testid="input-padding-right"
              />
            </div>
          </div>
        </div>

        <div className="border-t pt-3 space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Border Radius</Label>
              <span className="text-xs text-muted-foreground">{borderRadius}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={50}
              value={borderRadius}
              onChange={e => {
                const v = Number(e.target.value);
                setBorderRadius(v);
                apply("borderRadius", v + "px");
              }}
              className="w-full accent-primary"
              data-testid="slider-border-radius"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Border Width</Label>
              <span className="text-xs text-muted-foreground">{borderWidth}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              value={borderWidth}
              onChange={e => {
                const v = Number(e.target.value);
                setBorderWidth(v);
                apply("borderWidth", v + "px");
                if (v > 0) apply("borderStyle", "solid");
              }}
              className="w-full accent-primary"
              data-testid="slider-border-width"
            />
          </div>

          {borderWidth > 0 && (
            <div className="space-y-1.5">
              <Label className="text-xs">Border Color</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={borderColor}
                  onChange={e => {
                    setBorderColor(e.target.value);
                    apply("borderColor", e.target.value);
                  }}
                  className="h-9 w-9 rounded-md border cursor-pointer"
                  data-testid="input-border-color"
                />
                <span className="text-xs font-mono text-muted-foreground">{borderColor}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
