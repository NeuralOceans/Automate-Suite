import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RotateCcw, Loader2, GitCompare } from "lucide-react";

interface Version {
  id: string;
  versionNumber: number;
  html: string;
  prompt?: string;
  createdAt: string;
}

interface VersionComparePanelProps {
  projectId: string;
  project: any;
}

export default function VersionComparePanel({ projectId, project }: VersionComparePanelProps) {
  const { toast } = useToast();
  const versions: Version[] = project.versions || [];
  const [versionA, setVersionA] = useState<string>("");
  const [versionB, setVersionB] = useState<string>("");
  const iframeARef = useRef<HTMLIFrameElement>(null);
  const iframeBRef = useRef<HTMLIFrameElement>(null);

  const restoreMutation = useMutation({
    mutationFn: async (versionId: string) => {
      const res = await apiRequest("POST", "/api/website-builder/restore-version", {
        projectId,
        versionId,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", projectId] });
      toast({ title: "Version Restored", description: "The selected version has been restored." });
    },
    onError: (error: Error) => {
      toast({ title: "Restore Failed", description: error.message, variant: "destructive" });
    },
  });

  const selectedA = versions.find((v) => v.id === versionA);
  const selectedB = versions.find((v) => v.id === versionB);

  useEffect(() => {
    if (selectedA?.html && iframeARef.current) {
      const doc = iframeARef.current.contentDocument;
      if (doc) {
        doc.open();
        doc.write(selectedA.html);
        doc.close();
      }
    }
  }, [selectedA?.html]);

  useEffect(() => {
    if (selectedB?.html && iframeBRef.current) {
      const doc = iframeBRef.current.contentDocument;
      if (doc) {
        doc.open();
        doc.write(selectedB.html);
        doc.close();
      }
    }
  }, [selectedB?.html]);

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  if (versions.length === 0) {
    return (
      <div className="p-3 text-center" data-testid="version-compare-panel">
        <GitCompare className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-xs text-muted-foreground">
          No versions available yet. Generate or iterate on your website to create versions.
        </p>
      </div>
    );
  }

  return (
    <div className="p-3 space-y-3" data-testid="version-compare-panel">
      <div className="flex items-center gap-2">
        <GitCompare className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-semibold">Compare Versions</span>
      </div>

      <div className="space-y-2">
        <div className="space-y-1">
          <Label className="text-xs">Version A</Label>
          <Select value={versionA} onValueChange={setVersionA}>
            <SelectTrigger data-testid="select-version-a">
              <SelectValue placeholder="Select version" />
            </SelectTrigger>
            <SelectContent>
              {versions.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  v{v.versionNumber} - {formatDate(v.createdAt)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Version B</Label>
          <Select value={versionB} onValueChange={setVersionB}>
            <SelectTrigger data-testid="select-version-b">
              <SelectValue placeholder="Select version" />
            </SelectTrigger>
            <SelectContent>
              {versions.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  v{v.versionNumber} - {formatDate(v.createdAt)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {(selectedA || selectedB) && (
        <div className="space-y-2">
          {selectedA && (
            <Card data-testid="card-version-a">
              <CardContent className="p-2 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Badge variant="secondary" className="text-xs">v{selectedA.versionNumber}</Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDate(selectedA.createdAt)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => restoreMutation.mutate(selectedA.id)}
                    disabled={restoreMutation.isPending}
                    data-testid="button-restore-version-a"
                  >
                    {restoreMutation.isPending ? (
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    ) : (
                      <RotateCcw className="h-3 w-3 mr-1" />
                    )}
                    Restore
                  </Button>
                </div>
                {selectedA.prompt && (
                  <p className="text-xs text-muted-foreground truncate">
                    {selectedA.prompt}
                  </p>
                )}
                <div className="border rounded overflow-hidden" style={{ height: "150px" }}>
                  <iframe
                    ref={iframeARef}
                    className="w-full h-full border-0"
                    title="Version A Preview"
                    sandbox="allow-scripts allow-same-origin"
                    style={{ transform: "scale(0.3)", transformOrigin: "top left", width: "333%", height: "333%" }}
                    data-testid="iframe-version-a"
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {selectedB && (
            <Card data-testid="card-version-b">
              <CardContent className="p-2 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Badge variant="secondary" className="text-xs">v{selectedB.versionNumber}</Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDate(selectedB.createdAt)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => restoreMutation.mutate(selectedB.id)}
                    disabled={restoreMutation.isPending}
                    data-testid="button-restore-version-b"
                  >
                    {restoreMutation.isPending ? (
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    ) : (
                      <RotateCcw className="h-3 w-3 mr-1" />
                    )}
                    Restore
                  </Button>
                </div>
                {selectedB.prompt && (
                  <p className="text-xs text-muted-foreground truncate">
                    {selectedB.prompt}
                  </p>
                )}
                <div className="border rounded overflow-hidden" style={{ height: "150px" }}>
                  <iframe
                    ref={iframeBRef}
                    className="w-full h-full border-0"
                    title="Version B Preview"
                    sandbox="allow-scripts allow-same-origin"
                    style={{ transform: "scale(0.3)", transformOrigin: "top left", width: "333%", height: "333%" }}
                    data-testid="iframe-version-b"
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
