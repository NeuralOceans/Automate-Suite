import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Plus,
  Trash2,
  Loader2,
  Copy,
  Check,
  Image,
  FileText,
  Film,
  File,
  Search,
  X,
} from "lucide-react";

interface MediaAsset {
  id: string;
  url: string;
  name: string;
  altText: string;
  fileType: string;
  tags: string[];
}

interface MediaLibraryPanelProps {
  projectId: string;
}

export default function MediaLibraryPanel({ projectId }: MediaLibraryPanelProps) {
  const { toast } = useToast();
  const [showAddForm, setShowAddForm] = useState(false);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [altText, setAltText] = useState("");
  const [fileType, setFileType] = useState("image");
  const [tags, setTags] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: assets = [], isLoading } = useQuery<MediaAsset[]>({
    queryKey: ["/api/media-assets", projectId],
  });

  const addAssetMutation = useMutation({
    mutationFn: async (data: Omit<MediaAsset, "id">) => {
      const res = await apiRequest("POST", `/api/media-assets/${projectId}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/media-assets", projectId] });
      setUrl("");
      setName("");
      setAltText("");
      setFileType("image");
      setTags("");
      setShowAddForm(false);
      toast({ title: "Asset Added" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to add asset", description: error.message, variant: "destructive" });
    },
  });

  const deleteAssetMutation = useMutation({
    mutationFn: async (assetId: string) => {
      await apiRequest("DELETE", `/api/media-assets/${assetId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/media-assets", projectId] });
      toast({ title: "Asset Deleted" });
    },
  });

  const copyUrl = (asset: MediaAsset) => {
    navigator.clipboard.writeText(asset.url);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 2000);
    toast({ title: "URL copied to clipboard" });
  };

  const handleAdd = () => {
    if (!url.trim() || !name.trim()) return;
    addAssetMutation.mutate({
      url: url.trim(),
      name: name.trim(),
      altText: altText.trim(),
      fileType,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
    });
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case "image": return <Image className="h-8 w-8 text-muted-foreground" />;
      case "video": return <Film className="h-8 w-8 text-muted-foreground" />;
      case "document": return <FileText className="h-8 w-8 text-muted-foreground" />;
      default: return <File className="h-8 w-8 text-muted-foreground" />;
    }
  };

  const filteredAssets = assets.filter((a) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      a.name.toLowerCase().includes(q) ||
      a.tags?.some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <div className="p-3 space-y-3" data-testid="media-library-panel">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Image className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Media Library</span>
        </div>
        <Badge variant="secondary" className="text-xs">{assets.length}</Badge>
      </div>

      <div className="relative">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or tag..."
          className="pl-7 text-xs"
          data-testid="input-media-search"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-2 top-1/2 -translate-y-1/2"
          >
            <X className="h-3 w-3 text-muted-foreground" />
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      ) : filteredAssets.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">
          {searchQuery ? "No matching assets" : "No media assets yet"}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {filteredAssets.map((asset) => (
            <Card
              key={asset.id}
              className="cursor-pointer"
              onClick={() => copyUrl(asset)}
              data-testid={`card-media-${asset.id}`}
            >
              <CardContent className="p-2">
                <div className="aspect-square rounded bg-muted flex items-center justify-center mb-1 overflow-hidden">
                  {asset.fileType === "image" ? (
                    <img
                      src={asset.url}
                      alt={asset.altText || asset.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                        (e.target as HTMLImageElement).parentElement!.innerHTML = '<div class="flex items-center justify-center h-full"><span class="text-xs text-muted-foreground">Failed</span></div>';
                      }}
                    />
                  ) : (
                    getFileIcon(asset.fileType)
                  )}
                </div>
                <p className="text-xs font-medium truncate" data-testid={`text-media-name-${asset.id}`}>
                  {asset.name}
                </p>
                <div className="flex items-center justify-between gap-1 mt-1">
                  <Badge variant="outline" className="text-xs">{asset.fileType}</Badge>
                  <div className="flex gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5"
                      onClick={(e) => { e.stopPropagation(); copyUrl(asset); }}
                      data-testid={`button-copy-url-${asset.id}`}
                    >
                      {copiedId === asset.id ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5"
                      onClick={(e) => { e.stopPropagation(); deleteAssetMutation.mutate(asset.id); }}
                      data-testid={`button-delete-media-${asset.id}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showAddForm ? (
        <div className="space-y-2 border rounded-md p-3">
          <div className="space-y-1">
            <Label className="text-xs">URL</Label>
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/image.jpg"
              data-testid="input-media-url"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Image"
              data-testid="input-media-name"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Alt Text</Label>
            <Input
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Description for accessibility"
              data-testid="input-media-alt"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">File Type</Label>
            <Select value={fileType} onValueChange={setFileType}>
              <SelectTrigger data-testid="select-media-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="image">Image</SelectItem>
                <SelectItem value="video">Video</SelectItem>
                <SelectItem value="document">Document</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Tags (comma-separated)</Label>
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="hero, background, photo"
              data-testid="input-media-tags"
            />
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              className="flex-1"
              onClick={handleAdd}
              disabled={!url.trim() || !name.trim() || addAssetMutation.isPending}
              data-testid="button-add-media"
            >
              {addAssetMutation.isPending ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : null}
              Add Asset
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowAddForm(false)}
            >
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
          data-testid="button-show-add-media"
        >
          <Plus className="h-3 w-3 mr-1" />
          Add Asset
        </Button>
      )}
    </div>
  );
}
