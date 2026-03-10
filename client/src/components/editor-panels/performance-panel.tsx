import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Gauge,
  Zap,
  FileCode,
  Image,
  Clock,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";

interface PerformanceSuggestion {
  category: string;
  issue: string;
  fix: string;
  impact: string;
}

interface PerformanceReport {
  score: number;
  grade: string;
  suggestions: PerformanceSuggestion[];
  categories?: Record<string, { score: number; suggestions: string[] }>;
  stats?: {
    htmlSize: number;
    imageCount: number;
    scriptCount: number;
    estimatedLoadTime: string;
  };
  lastRunAt: string;
}

interface PerformancePanelProps {
  projectId: string;
  project: any;
}

export default function PerformancePanel({ projectId, project }: PerformancePanelProps) {
  const { toast } = useToast();
  const report: PerformanceReport | null = project.performanceReport || null;

  const analyzeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/website-builder/analyze-performance", {
        projectId,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", projectId] });
      toast({ title: "Performance Analysis Complete" });
    },
    onError: (error: Error) => {
      toast({ title: "Analysis Failed", description: error.message, variant: "destructive" });
    },
  });

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600 dark:text-green-400";
    if (score >= 50) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-green-500/10";
    if (score >= 50) return "bg-yellow-500/10";
    return "bg-red-500/10";
  };

  const getImpactVariant = (impact: string) => {
    switch (impact) {
      case "high": return "destructive" as const;
      case "medium": return "secondary" as const;
      default: return "outline" as const;
    }
  };

  const defaultCategories = [
    { name: "Performance", icon: Zap },
    { name: "Best Practices", icon: CheckCircle },
    { name: "SEO", icon: Gauge },
    { name: "Mobile", icon: FileCode },
  ];

  return (
    <div className="p-3 space-y-3" data-testid="performance-panel">
      <div className="flex items-center gap-2">
        <Gauge className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-semibold">Performance</span>
      </div>

      <Button
        className="w-full"
        onClick={() => analyzeMutation.mutate()}
        disabled={analyzeMutation.isPending || !project.currentHtml}
        data-testid="button-analyze-performance"
      >
        {analyzeMutation.isPending ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Gauge className="h-4 w-4 mr-2" />
        )}
        Analyze
      </Button>

      {report && (
        <>
          <div className={`rounded-lg p-4 text-center ${getScoreBg(report.score)}`} data-testid="performance-score">
            <p className={`text-4xl font-bold ${getScoreColor(report.score)}`}>
              {report.score}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Overall Score - Grade {report.grade}
            </p>
          </div>

          <p className="text-xs text-center text-muted-foreground">
            Last analyzed: {new Date(report.lastRunAt).toLocaleString()}
          </p>

          {report.stats && (
            <div className="grid grid-cols-2 gap-2">
              <Card>
                <CardContent className="p-2 flex items-center gap-2">
                  <FileCode className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium">
                      {report.stats.htmlSize ? `${(report.stats.htmlSize / 1024).toFixed(1)}KB` : "N/A"}
                    </p>
                    <p className="text-xs text-muted-foreground">HTML Size</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-2 flex items-center gap-2">
                  <Image className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium">{report.stats.imageCount ?? "N/A"}</p>
                    <p className="text-xs text-muted-foreground">Images</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-2 flex items-center gap-2">
                  <FileCode className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium">{report.stats.scriptCount ?? "N/A"}</p>
                    <p className="text-xs text-muted-foreground">Scripts</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-2 flex items-center gap-2">
                  <Clock className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium">{report.stats.estimatedLoadTime || "N/A"}</p>
                    <p className="text-xs text-muted-foreground">Load Time</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {report.categories && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Category Scores</p>
              {defaultCategories.map(({ name, icon: Icon }) => {
                const cat = report.categories?.[name.toLowerCase().replace(/\s+/g, "_")];
                const catScore = cat?.score ?? null;
                return (
                  <Card key={name} data-testid={`card-category-${name.toLowerCase().replace(/\s+/g, "-")}`}>
                    <CardContent className="p-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Icon className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs font-medium">{name}</span>
                        </div>
                        {catScore !== null && (
                          <span className={`text-xs font-bold ${getScoreColor(catScore)}`}>
                            {catScore}
                          </span>
                        )}
                      </div>
                      {cat?.suggestions && cat.suggestions.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {cat.suggestions.map((s, i) => (
                            <p key={i} className="text-xs text-muted-foreground ml-4">
                              {s}
                            </p>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {report.suggestions && report.suggestions.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 text-muted-foreground" />
                <p className="text-xs font-medium text-muted-foreground">Suggestions</p>
              </div>
              {report.suggestions.map((suggestion, i) => (
                <Card key={i} data-testid={`card-suggestion-${i}`}>
                  <CardContent className="p-2">
                    <div className="flex items-start justify-between gap-1">
                      <p className="text-xs font-medium flex-1">{suggestion.issue}</p>
                      <Badge variant={getImpactVariant(suggestion.impact)} className="text-xs flex-shrink-0">
                        {suggestion.impact}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{suggestion.fix}</p>
                    <Badge variant="outline" className="text-xs mt-1">{suggestion.category}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
