import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Save, Loader2, X, Search } from "lucide-react";

interface SeoPanelProps {
  projectId: string;
  project: any;
}

export default function SeoPanel({ projectId, project }: SeoPanelProps) {
  const { toast } = useToast();
  const seo = project.seoSettings || {};

  const [metaTitle, setMetaTitle] = useState(seo.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(seo.metaDescription || "");
  const [keywords, setKeywords] = useState(seo.keywords || "");
  const [ogTitle, setOgTitle] = useState(seo.ogTitle || "");
  const [ogDescription, setOgDescription] = useState(seo.ogDescription || "");
  const [ogImage, setOgImage] = useState(seo.ogImage || "");
  const [canonicalUrl, setCanonicalUrl] = useState(seo.canonicalUrl || "");
  const [robots, setRobots] = useState(seo.robots || "index");

  useEffect(() => {
    const s = project.seoSettings || {};
    setMetaTitle(s.metaTitle || "");
    setMetaDescription(s.metaDescription || "");
    setKeywords(s.keywords || "");
    setOgTitle(s.ogTitle || "");
    setOgDescription(s.ogDescription || "");
    setOgImage(s.ogImage || "");
    setCanonicalUrl(s.canonicalUrl || "");
    setRobots(s.robots || "index");
  }, [project.id]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", `/api/website-projects/${projectId}`, {
        seoSettings: {
          metaTitle,
          metaDescription,
          keywords,
          ogTitle,
          ogDescription,
          ogImage,
          canonicalUrl,
          robots,
        },
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", projectId] });
      toast({ title: "SEO Settings Saved" });
    },
    onError: (error: Error) => {
      toast({ title: "Save Failed", description: error.message, variant: "destructive" });
    },
  });

  const keywordList = keywords
    .split(",")
    .map((k: string) => k.trim())
    .filter(Boolean);

  const removeKeyword = (index: number) => {
    const list = [...keywordList];
    list.splice(index, 1);
    setKeywords(list.join(", "));
  };

  return (
    <div className="p-3 space-y-4" data-testid="seo-panel">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold">SEO Settings</span>
        </div>
      </div>

      <div className="space-y-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs">Meta Title</Label>
            <span className={`text-xs ${metaTitle.length > 60 ? "text-destructive" : "text-muted-foreground"}`}>
              {metaTitle.length}/60
            </span>
          </div>
          <Input
            value={metaTitle}
            onChange={(e) => setMetaTitle(e.target.value)}
            placeholder="Page title for search engines"
            maxLength={70}
            data-testid="input-seo-title"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs">Meta Description</Label>
            <span className={`text-xs ${metaDescription.length > 160 ? "text-destructive" : "text-muted-foreground"}`}>
              {metaDescription.length}/160
            </span>
          </div>
          <Textarea
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
            placeholder="Brief description for search results"
            className="resize-none"
            rows={3}
            maxLength={200}
            data-testid="input-seo-description"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Keywords (comma-separated)</Label>
          <Input
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="keyword1, keyword2, keyword3"
            data-testid="input-seo-keywords"
          />
          {keywordList.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1">
              {keywordList.map((kw: string, i: number) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  {kw}
                  <button
                    onClick={() => removeKeyword(i)}
                    className="ml-1"
                    data-testid={`button-remove-keyword-${i}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1">
          <Label className="text-xs">OG Title</Label>
          <Input
            value={ogTitle}
            onChange={(e) => setOgTitle(e.target.value)}
            placeholder="Open Graph title"
            data-testid="input-og-title"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">OG Description</Label>
          <Textarea
            value={ogDescription}
            onChange={(e) => setOgDescription(e.target.value)}
            placeholder="Open Graph description"
            className="resize-none"
            rows={2}
            data-testid="input-og-description"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">OG Image URL</Label>
          <Input
            value={ogImage}
            onChange={(e) => setOgImage(e.target.value)}
            placeholder="https://example.com/image.jpg"
            data-testid="input-og-image"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Canonical URL</Label>
          <Input
            value={canonicalUrl}
            onChange={(e) => setCanonicalUrl(e.target.value)}
            placeholder="https://example.com/page"
            data-testid="input-canonical-url"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Robots</Label>
          <Select value={robots} onValueChange={setRobots}>
            <SelectTrigger data-testid="select-robots">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="index">index, follow</SelectItem>
              <SelectItem value="noindex">noindex, nofollow</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="p-3">
          <p className="text-xs font-medium text-muted-foreground mb-2">Google Search Preview</p>
          <div data-testid="seo-preview">
            <p className="text-sm text-blue-600 dark:text-blue-400 truncate font-medium">
              {metaTitle || project.businessName || "Page Title"}
            </p>
            <p className="text-xs text-green-700 dark:text-green-500 truncate">
              {canonicalUrl || "https://yoursite.com"}
            </p>
            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
              {metaDescription || "Add a meta description to see how it appears in search results."}
            </p>
          </div>
        </CardContent>
      </Card>

      <Button
        className="w-full"
        onClick={() => saveMutation.mutate()}
        disabled={saveMutation.isPending}
        data-testid="button-save-seo"
      >
        {saveMutation.isPending ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Save className="h-4 w-4 mr-2" />
        )}
        Save SEO Settings
      </Button>
    </div>
  );
}
