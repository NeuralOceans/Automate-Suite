import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Save,
  Loader2,
  FileText,
} from "lucide-react";

interface PageItem {
  id: string;
  title: string;
  slug: string;
  html: string;
  navOrder: number;
  visible?: boolean;
}

interface PagesPanelProps {
  projectId: string;
  project: any;
}

export default function PagesPanel({ projectId, project }: PagesPanelProps) {
  const { toast } = useToast();

  const defaultPages: PageItem[] = [
    { id: "home", title: "Home", slug: "/", html: "", navOrder: 0, visible: true },
  ];

  const [pages, setPages] = useState<PageItem[]>(
    project.pages?.items || defaultPages
  );
  const [activePageId, setActivePageId] = useState<string>(
    project.pages?.activePageId || "home"
  );
  const [newPageName, setNewPageName] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    setPages(project.pages?.items || defaultPages);
    setActivePageId(project.pages?.activePageId || "home");
  }, [project.id]);

  const saveMutation = useMutation({
    mutationFn: async (data: { items: PageItem[]; activePageId: string }) => {
      const res = await apiRequest("PATCH", `/api/website-projects/${projectId}`, {
        pages: {
          activePageId: data.activePageId,
          items: data.items,
        },
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", projectId] });
      toast({ title: "Pages Saved" });
    },
    onError: (error: Error) => {
      toast({ title: "Save Failed", description: error.message, variant: "destructive" });
    },
  });

  const generateSlug = (name: string) => {
    return "/" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  };

  const addPage = () => {
    if (!newPageName.trim()) return;
    const slug = generateSlug(newPageName);
    const id = slug.replace("/", "") || `page-${Date.now()}`;
    const newPage: PageItem = {
      id,
      title: newPageName.trim(),
      slug,
      html: "",
      navOrder: pages.length,
      visible: true,
    };
    setPages([...pages, newPage]);
    setNewPageName("");
    setShowAddForm(false);
  };

  const removePage = (pageId: string) => {
    if (pageId === "home") return;
    const updated = pages.filter((p) => p.id !== pageId);
    setPages(updated);
    if (activePageId === pageId) {
      setActivePageId("home");
    }
  };

  const movePage = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= pages.length) return;
    const updated = [...pages];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    updated.forEach((p, i) => (p.navOrder = i));
    setPages(updated);
  };

  const toggleVisibility = (index: number) => {
    const updated = [...pages];
    updated[index] = { ...updated[index], visible: !updated[index].visible };
    setPages(updated);
  };

  const selectPage = (pageId: string) => {
    setActivePageId(pageId);
  };

  return (
    <div className="p-3 space-y-3" data-testid="pages-panel">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Pages</span>
        </div>
        <Badge variant="secondary" className="text-xs">{pages.length}</Badge>
      </div>

      <div className="space-y-1">
        {pages.map((page, index) => (
          <Card
            key={page.id}
            className={`cursor-pointer ${activePageId === page.id ? "border-primary" : ""}`}
            onClick={() => selectPage(page.id)}
            data-testid={`card-page-${page.id}`}
          >
            <CardContent className="p-2">
              <div className="flex items-center justify-between gap-1">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate" data-testid={`text-page-title-${page.id}`}>
                    {page.title}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{page.slug}</p>
                </div>
                <div className="flex items-center gap-0.5 flex-shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={(e) => { e.stopPropagation(); movePage(index, "up"); }}
                    disabled={index === 0}
                    data-testid={`button-page-up-${page.id}`}
                  >
                    <ArrowUp className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={(e) => { e.stopPropagation(); movePage(index, "down"); }}
                    disabled={index === pages.length - 1}
                    data-testid={`button-page-down-${page.id}`}
                  >
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={(e) => { e.stopPropagation(); toggleVisibility(index); }}
                    data-testid={`button-page-visibility-${page.id}`}
                  >
                    {page.visible !== false ? (
                      <Eye className="h-3 w-3" />
                    ) : (
                      <EyeOff className="h-3 w-3 text-muted-foreground" />
                    )}
                  </Button>
                  {page.id !== "home" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={(e) => { e.stopPropagation(); removePage(page.id); }}
                      data-testid={`button-page-delete-${page.id}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {showAddForm ? (
        <div className="space-y-2">
          <Input
            value={newPageName}
            onChange={(e) => setNewPageName(e.target.value)}
            placeholder="Page name"
            onKeyDown={(e) => { if (e.key === "Enter") addPage(); }}
            data-testid="input-new-page-name"
          />
          {newPageName && (
            <p className="text-xs text-muted-foreground">
              Slug: {generateSlug(newPageName)}
            </p>
          )}
          <div className="flex gap-2">
            <Button size="sm" onClick={addPage} disabled={!newPageName.trim()} data-testid="button-confirm-add-page">
              Add
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setShowAddForm(false); setNewPageName(""); }}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => setShowAddForm(true)}
          data-testid="button-add-page"
        >
          <Plus className="h-3 w-3 mr-1" />
          Add Page
        </Button>
      )}

      <Button
        className="w-full"
        onClick={() => saveMutation.mutate({ items: pages, activePageId })}
        disabled={saveMutation.isPending}
        data-testid="button-save-pages"
      >
        {saveMutation.isPending ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Save className="h-4 w-4 mr-2" />
        )}
        Save Pages
      </Button>
    </div>
  );
}
