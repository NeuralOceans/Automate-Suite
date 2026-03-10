import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Accessibility,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle,
  Wrench,
} from "lucide-react";

interface AccessibilityIssue {
  severity: string;
  element: string;
  issue: string;
  fix: string;
  wcagRule?: string;
}

interface AccessibilityReport {
  score: number;
  grade: string;
  issues: AccessibilityIssue[];
  passed?: string[];
  lastRunAt: string;
}

interface AccessibilityPanelProps {
  projectId: string;
  project: any;
}

export default function AccessibilityPanel({ projectId, project }: AccessibilityPanelProps) {
  const { toast } = useToast();
  const [expandedSeverity, setExpandedSeverity] = useState<string | null>(null);
  const [showPassed, setShowPassed] = useState(false);

  const report: AccessibilityReport | null = project.accessibilityReport || null;

  const checkMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/website-builder/check-accessibility", {
        projectId,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", projectId] });
      toast({ title: "Accessibility Check Complete" });
    },
    onError: (error: Error) => {
      toast({ title: "Check Failed", description: error.message, variant: "destructive" });
    },
  });

  const applyFixMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/website-builder/iterate", {
        projectId,
        prompt: "Improve the website's accessibility based on the following issues: " +
          (report?.issues || []).map((i) => `${i.issue} (${i.fix})`).join("; ") +
          ". Apply WCAG 2.1 AA best practices including proper alt text, ARIA labels, color contrast, keyboard navigation, and semantic HTML.",
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects", projectId] });
      toast({ title: "Accessibility Fixes Applied" });
    },
    onError: (error: Error) => {
      toast({ title: "Fix Failed", description: error.message, variant: "destructive" });
    },
  });

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600 dark:text-green-400";
    if (score >= 50) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getScoreStroke = (score: number) => {
    if (score >= 80) return "stroke-green-500";
    if (score >= 50) return "stroke-yellow-500";
    return "stroke-red-500";
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "critical": return <AlertCircle className="h-3 w-3 text-red-500" />;
      case "warning": return <AlertTriangle className="h-3 w-3 text-yellow-500" />;
      default: return <Info className="h-3 w-3 text-blue-500" />;
    }
  };

  const getSeverityBadgeVariant = (severity: string) => {
    switch (severity) {
      case "critical": return "destructive" as const;
      case "warning": return "secondary" as const;
      default: return "outline" as const;
    }
  };

  const groupedIssues = (report?.issues || []).reduce<Record<string, AccessibilityIssue[]>>(
    (acc, issue) => {
      const key = issue.severity || "info";
      if (!acc[key]) acc[key] = [];
      acc[key].push(issue);
      return acc;
    },
    {}
  );

  const severityOrder = ["critical", "warning", "info"];
  const circumference = 2 * Math.PI * 40;
  const scoreOffset = report ? circumference - (report.score / 100) * circumference : circumference;

  return (
    <div className="p-3 space-y-3" data-testid="accessibility-panel">
      <div className="flex items-center gap-2">
        <Accessibility className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-semibold">Accessibility</span>
      </div>

      <Button
        className="w-full"
        onClick={() => checkMutation.mutate()}
        disabled={checkMutation.isPending || !project.currentHtml}
        data-testid="button-run-accessibility-check"
      >
        {checkMutation.isPending ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Accessibility className="h-4 w-4 mr-2" />
        )}
        Run Check
      </Button>

      {report && (
        <>
          <div className="flex justify-center py-2">
            <div className="relative">
              <svg width="100" height="100" viewBox="0 0 100 100" data-testid="accessibility-score">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-muted/30"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={scoreOffset}
                  className={getScoreStroke(report.score)}
                  transform="rotate(-90 50 50)"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-xl font-bold ${getScoreColor(report.score)}`}>
                  {report.score}
                </span>
                <span className="text-xs text-muted-foreground">/100</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-center text-muted-foreground">
            Last checked: {new Date(report.lastRunAt).toLocaleString()}
          </p>

          {report.issues.length > 0 && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => applyFixMutation.mutate()}
              disabled={applyFixMutation.isPending}
              data-testid="button-apply-accessibility-fix"
            >
              {applyFixMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Wrench className="h-4 w-4 mr-2" />
              )}
              Apply Fix
            </Button>
          )}

          <div className="space-y-2">
            {severityOrder.map((severity) => {
              const issues = groupedIssues[severity];
              if (!issues || issues.length === 0) return null;
              const isExpanded = expandedSeverity === severity;
              return (
                <div key={severity}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-between"
                    onClick={() => setExpandedSeverity(isExpanded ? null : severity)}
                    data-testid={`button-toggle-severity-${severity}`}
                  >
                    <div className="flex items-center gap-1">
                      {getSeverityIcon(severity)}
                      <span className="text-xs capitalize">{severity}</span>
                    </div>
                    <Badge variant={getSeverityBadgeVariant(severity)} className="text-xs">
                      {issues.length}
                    </Badge>
                  </Button>
                  {isExpanded && (
                    <div className="space-y-1 mt-1 ml-2">
                      {issues.map((issue, i) => (
                        <Card key={i} data-testid={`card-issue-${severity}-${i}`}>
                          <CardContent className="p-2">
                            <p className="text-xs font-medium">{issue.issue}</p>
                            {issue.element && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Element: <code className="bg-muted px-1 rounded">{issue.element}</code>
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground mt-0.5">{issue.fix}</p>
                            {issue.wcagRule && (
                              <Badge variant="outline" className="mt-1 text-xs">{issue.wcagRule}</Badge>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {report.passed && report.passed.length > 0 && (
            <div>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-between"
                onClick={() => setShowPassed(!showPassed)}
                data-testid="button-toggle-passed"
              >
                <div className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3 text-green-500" />
                  <span className="text-xs">Passed Checks</span>
                </div>
                <Badge variant="outline" className="text-xs">{report.passed.length}</Badge>
              </Button>
              {showPassed && (
                <div className="space-y-1 mt-1 ml-2">
                  {report.passed.map((check, i) => (
                    <div key={i} className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CheckCircle className="h-3 w-3 text-green-500 flex-shrink-0" />
                      <span>{check}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
