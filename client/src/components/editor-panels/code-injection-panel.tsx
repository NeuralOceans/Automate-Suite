import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Save, Loader2, Code, AlertTriangle } from "lucide-react";

interface CodeInjectionPanelProps {
  projectId: string;
  project: any;
}

export default function CodeInjectionPanel({ projectId, project }: CodeInjectionPanelProps) {
  const { toast } = useToast();
  const customCode = project.customCode || { head: "", body: "" };

  const [headCode, setHeadCode] = useState(customCode.head || "");
  const [bodyCode, setBodyCode] = useState(customCode.body || "");

  useEffect(() => {
    const cc = project.customCode || { head: "", body: "" };
    setHeadCode(cc.head || "");
    setBodyCode(cc.body || "");
  }, [project.id]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", `/api/website-projects/${projectId}`, {
        customCode: {
          head: headCode,
          body: bodyCode,
        },
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", projectId] });
      toast({ title: "Custom Code Saved" });
    },
    onError: (error: Error) => {
      toast({ title: "Save Failed", description: error.message, variant: "destructive" });
    },
  });

  return (
    <div className="p-3 space-y-3" data-testid="code-injection-panel">
      <div className="flex items-center gap-2">
        <Code className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-semibold">Code Injection</span>
      </div>

      <Card className="border-yellow-500/30 bg-yellow-500/5">
        <CardContent className="p-2 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-yellow-700 dark:text-yellow-400">
            Custom code is injected directly into your website. Only add code from trusted sources.
          </p>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-xs font-medium">Head Code</Label>
          <Badge variant="outline" className="text-xs">
            &lt;head&gt;
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Analytics scripts, meta tags, custom CSS
        </p>
        <Textarea
          value={headCode}
          onChange={(e) => setHeadCode(e.target.value)}
          placeholder="<!-- Add analytics, meta tags, CSS here -->"
          className="font-mono text-xs resize-none"
          rows={6}
          data-testid="textarea-head-code"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-xs font-medium">Body Code</Label>
          <Badge variant="outline" className="text-xs">
            &lt;/body&gt;
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Tracking pixels, chat widgets, custom scripts
        </p>
        <Textarea
          value={bodyCode}
          onChange={(e) => setBodyCode(e.target.value)}
          placeholder="<!-- Add tracking, widgets, scripts here -->"
          className="font-mono text-xs resize-none"
          rows={6}
          data-testid="textarea-body-code"
        />
      </div>

      <Card>
        <CardContent className="p-2">
          <p className="text-xs font-medium text-muted-foreground mb-1">Injection Preview</p>
          <div className="font-mono text-xs text-muted-foreground space-y-1">
            <p>&lt;html&gt;</p>
            <p className="ml-2">&lt;head&gt;</p>
            <p className="ml-4">...existing head content...</p>
            {headCode && (
              <p className="ml-4 text-blue-600 dark:text-blue-400 truncate">
                {headCode.split("\n")[0]}...
              </p>
            )}
            <p className="ml-2">&lt;/head&gt;</p>
            <p className="ml-2">&lt;body&gt;</p>
            <p className="ml-4">...page content...</p>
            {bodyCode && (
              <p className="ml-4 text-green-600 dark:text-green-400 truncate">
                {bodyCode.split("\n")[0]}...
              </p>
            )}
            <p className="ml-2">&lt;/body&gt;</p>
            <p>&lt;/html&gt;</p>
          </div>
        </CardContent>
      </Card>

      <Button
        className="w-full"
        onClick={() => saveMutation.mutate()}
        disabled={saveMutation.isPending}
        data-testid="button-save-custom-code"
      >
        {saveMutation.isPending ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Save className="h-4 w-4 mr-2" />
        )}
        Save Custom Code
      </Button>
    </div>
  );
}
