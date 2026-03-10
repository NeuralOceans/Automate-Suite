import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ImagePlus } from "lucide-react";
import type { ElementInfo } from "@/hooks/use-visual-editor";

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

interface ElementEditorPanelProps {
  element: ElementInfo;
  onApplyStyle: (styles: Record<string, string>) => void;
  onImageSwap: () => void;
}

export default function ElementEditorPanel({
  element,
  onApplyStyle,
  onImageSwap,
}: ElementEditorPanelProps) {
  const [color, setColor] = useState("#000000");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [fontSize, setFontSize] = useState(16);
  const [fontWeight, setFontWeight] = useState("400");
  const [textAlign, setTextAlign] = useState("left");
  const [borderRadius, setBorderRadius] = useState(0);
  const [opacity, setOpacity] = useState(100);
  const [boxShadow, setBoxShadow] = useState("none");
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [lineHeight, setLineHeight] = useState(1.5);
  const [paddingV, setPaddingV] = useState(0);
  const [paddingH, setPaddingH] = useState(0);

  useEffect(() => {
    if (element?.styles) {
      setColor(rgbToHex(element.styles.color || ""));
      setBgColor(rgbToHex(element.styles.backgroundColor || ""));
      setFontSize(parsePixelValue(element.styles.fontSize || "16px"));
      setFontWeight(element.styles.fontWeight || "400");
      setTextAlign(element.styles.textAlign || "left");
      setBorderRadius(parsePixelValue(element.styles.borderRadius || "0"));
      setOpacity(Math.round(parseFloat(element.styles.opacity || "1") * 100));
      setBoxShadow(element.styles.boxShadow || "none");
      setLetterSpacing(parsePixelValue(element.styles.letterSpacing || "0"));
      setLineHeight(parseFloat(element.styles.lineHeight || "1.5") || 1.5);
      setPaddingV(parsePixelValue(element.styles.paddingTop || "0"));
      setPaddingH(parsePixelValue(element.styles.paddingLeft || "0"));
    }
  }, [element]);

  const apply = (prop: string, value: string) => {
    onApplyStyle({ [prop]: value });
  };

  const typeLabel =
    element.type === "heading" ? "Heading" :
    element.type === "text" ? "Text" :
    element.type === "button" ? "Button" :
    element.type === "link" ? "Link" :
    element.type === "image" ? "Image" :
    element.type === "form-field" ? "Form Field" :
    "Element";

  return (
    <div className="p-3 space-y-4" data-testid="element-editor-panel">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Element Editor</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <Badge variant="secondary">{typeLabel}</Badge>
            <span className="text-xs text-muted-foreground">&lt;{element.tag}&gt;</span>
          </div>
        </div>
      </div>

      {element.text && (
        <p className="text-xs text-muted-foreground border rounded-md p-2 truncate">
          {element.text.substring(0, 80)}
        </p>
      )}

      {element.type === "image" && (
        <div className="space-y-2">
          <Button
            variant="outline"
            className="w-full justify-start"
            onClick={onImageSwap}
            data-testid="button-swap-image"
          >
            <ImagePlus className="h-4 w-4 mr-2" />
            Swap Image
          </Button>
          {element.src && (
            <p className="text-xs text-muted-foreground truncate">
              {element.src.substring(0, 60)}
            </p>
          )}
        </div>
      )}

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label className="text-xs">Text Color</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={color}
              onChange={e => {
                setColor(e.target.value);
                apply("color", e.target.value);
              }}
              className="h-9 w-9 rounded-md border cursor-pointer"
              data-testid="input-el-text-color"
            />
            <Input
              value={color}
              onChange={e => {
                setColor(e.target.value);
                if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) apply("color", e.target.value);
              }}
              className="font-mono text-xs"
              data-testid="input-el-text-hex"
            />
          </div>
        </div>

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
              data-testid="input-el-bg-color"
            />
            <Input
              value={bgColor}
              onChange={e => {
                setBgColor(e.target.value);
                if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) apply("backgroundColor", e.target.value);
              }}
              className="font-mono text-xs"
              data-testid="input-el-bg-hex"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Font Size</Label>
            <span className="text-xs text-muted-foreground">{fontSize}px</span>
          </div>
          <input
            type="range"
            min={8}
            max={96}
            value={fontSize}
            onChange={e => {
              const v = Number(e.target.value);
              setFontSize(v);
              apply("fontSize", v + "px");
            }}
            className="w-full accent-primary"
            data-testid="slider-el-font-size"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Font Weight</Label>
          <Select value={fontWeight} onValueChange={v => { setFontWeight(v); apply("fontWeight", v); }}>
            <SelectTrigger data-testid="select-el-font-weight">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="300">Light (300)</SelectItem>
              <SelectItem value="400">Normal (400)</SelectItem>
              <SelectItem value="500">Medium (500)</SelectItem>
              <SelectItem value="600">Semibold (600)</SelectItem>
              <SelectItem value="700">Bold (700)</SelectItem>
              <SelectItem value="800">Extra Bold (800)</SelectItem>
              <SelectItem value="900">Black (900)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Text Alignment</Label>
          <Select value={textAlign} onValueChange={v => { setTextAlign(v); apply("textAlign", v); }}>
            <SelectTrigger data-testid="select-el-text-align">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="center">Center</SelectItem>
              <SelectItem value="right">Right</SelectItem>
            </SelectContent>
          </Select>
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
              data-testid="slider-el-border-radius"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Opacity</Label>
              <span className="text-xs text-muted-foreground">{opacity}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={opacity}
              onChange={e => {
                const v = Number(e.target.value);
                setOpacity(v);
                apply("opacity", String(v / 100));
              }}
              className="w-full accent-primary"
              data-testid="slider-el-opacity"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Box Shadow</Label>
            <Select value={boxShadow === "none" ? "none" : "custom"} onValueChange={v => {
              const shadows: Record<string, string> = {
                none: "none",
                sm: "0 1px 2px rgba(0,0,0,0.05)",
                md: "0 4px 6px rgba(0,0,0,0.1)",
                lg: "0 10px 15px rgba(0,0,0,0.1)",
                xl: "0 20px 25px rgba(0,0,0,0.1)",
              };
              const val = shadows[v] || "none";
              setBoxShadow(val);
              apply("boxShadow", val);
            }}>
              <SelectTrigger data-testid="select-el-shadow">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="sm">Small</SelectItem>
                <SelectItem value="md">Medium</SelectItem>
                <SelectItem value="lg">Large</SelectItem>
                <SelectItem value="xl">Extra Large</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="border-t pt-3 space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Letter Spacing</Label>
              <span className="text-xs text-muted-foreground">{letterSpacing}px</span>
            </div>
            <input
              type="range"
              min={-2}
              max={10}
              step={0.5}
              value={letterSpacing}
              onChange={e => {
                const v = Number(e.target.value);
                setLetterSpacing(v);
                apply("letterSpacing", v + "px");
              }}
              className="w-full accent-primary"
              data-testid="slider-el-letter-spacing"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Line Height</Label>
              <span className="text-xs text-muted-foreground">{lineHeight.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={0.8}
              max={3}
              step={0.1}
              value={lineHeight}
              onChange={e => {
                const v = Number(e.target.value);
                setLineHeight(v);
                apply("lineHeight", String(v));
              }}
              className="w-full accent-primary"
              data-testid="slider-el-line-height"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Padding</Label>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">Vertical</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={paddingV}
                  onChange={e => {
                    const v = Number(e.target.value);
                    setPaddingV(v);
                    apply("paddingTop", v + "px");
                    apply("paddingBottom", v + "px");
                  }}
                  className="text-xs"
                  data-testid="input-el-padding-v"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">Horizontal</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={paddingH}
                  onChange={e => {
                    const v = Number(e.target.value);
                    setPaddingH(v);
                    apply("paddingLeft", v + "px");
                    apply("paddingRight", v + "px");
                  }}
                  className="text-xs"
                  data-testid="input-el-padding-h"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
