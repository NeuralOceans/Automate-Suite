import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Zap, Globe, MessageSquare, Mail, UserCheck, Star, Share2, FileText, Code } from "lucide-react";

interface UsageMetric {
  current: number;
  limit: number | null;
  percentage: number;
}

interface UsageData {
  plan: string;
  limits: Record<string, number | null>;
  usage: Record<string, UsageMetric>;
}

const actionTypeConfig: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  ai_generation: { label: "AI Generations", icon: Zap },
  website_build: { label: "Website Builds", icon: Globe },
  chatbot_conversation: { label: "Chatbot Conversations", icon: MessageSquare },
  email_send: { label: "Emails Sent", icon: Mail },
  lead_capture: { label: "Leads Captured", icon: UserCheck },
  review_request: { label: "Review Requests", icon: Star },
  social_media_post: { label: "Social Posts", icon: Share2 },
  content_creation: { label: "Content Created", icon: FileText },
  api_call: { label: "API Calls", icon: Code },
};

function getProgressColor(percentage: number): string {
  if (percentage < 60) return "bg-green-500";
  if (percentage < 80) return "bg-yellow-500";
  return "bg-red-500";
}

export default function UsagePage() {
  const { data, isLoading } = useQuery<UsageData>({ queryKey: ["/api/usage"] });

  if (isLoading) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Failed to load usage data</p>
        </div>
      </div>
    );
  }

  const usageEntries = Object.entries(data.usage).filter(([key]) => actionTypeConfig[key]);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-usage-title">Usage & Limits</h1>
          <p className="text-muted-foreground">Monitor your organization's usage against plan limits</p>
        </div>
        <Badge variant="outline" className="text-base" data-testid="badge-plan-name">
          {data.plan.charAt(0).toUpperCase() + data.plan.slice(1)} Plan
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {usageEntries.map(([key, metric]) => {
          const config = actionTypeConfig[key];
          const Icon = config.icon;
          const isUnlimited = metric.limit === null || metric.limit === -1 || metric.limit === Infinity;
          const progressColor = getProgressColor(metric.percentage);

          return (
            <Card key={key} data-testid={`card-usage-${key}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    {config.label}
                  </CardTitle>
                  {isUnlimited && (
                    <Badge variant="secondary" className="text-xs" data-testid={`badge-unlimited-${key}`}>
                      Unlimited
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {!isUnlimited && (
                  <>
                    <div data-testid={`progress-${key}`}>
                      <Progress
                        value={Math.min(metric.percentage, 100)}
                        className="h-2"
                      />
                      <style>{`
                        [data-testid="${`progress-${key}`}"] div[style*="transform"] {
                          background-color: ${progressColor} !important;
                        }
                      `}</style>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground" data-testid={`text-usage-${key}`}>
                        {metric.current} of {metric.limit}
                      </span>
                      <span
                        className="font-semibold"
                        data-testid={`text-percentage-${key}`}
                        style={{ color: progressColor }}
                      >
                        {metric.percentage}%
                      </span>
                    </div>
                  </>
                )}
                {isUnlimited && (
                  <div className="text-sm text-muted-foreground" data-testid={`text-unlimited-usage-${key}`}>
                    You have unlimited access to this feature
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
