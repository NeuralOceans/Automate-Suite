import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts";
import { Eye, MessageSquare, UserCheck, TrendingUp, BarChart3 } from "lucide-react";
import type { WebsiteProject } from "@shared/schema";

type AnalyticsData = {
  summary: { eventType: string; count: number }[];
  dailyCounts: Record<string, Record<string, number>>;
  totalEvents: number;
};

export default function AnalyticsPage() {
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [dateRange, setDateRange] = useState<string>("30");

  const { data: projects, isLoading: projectsLoading } = useQuery<WebsiteProject[]>({
    queryKey: ["/api/website-projects"],
  });

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(dateRange));

  const analyticsUrl = selectedProject
    ? `/api/analytics/${selectedProject}?startDate=${startDate.toISOString()}&endDate=${new Date().toISOString()}`
    : null;

  const { data: analytics, isLoading: analyticsLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics", selectedProject, dateRange],
    queryFn: async () => {
      const res = await fetch(analyticsUrl!, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    },
    enabled: !!selectedProject,
  });

  const getMetricCount = (type: string) => {
    if (!analytics?.summary) return 0;
    const item = analytics.summary.find(s => s.eventType === type);
    return item?.count || 0;
  };

  const chartData = analytics?.dailyCounts
    ? Object.entries(analytics.dailyCounts)
        .map(([date, counts]) => ({
          date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          rawDate: date,
          pageviews: counts.pageview || 0,
          chats: counts.chat_start || 0,
          leads: counts.lead_capture || 0,
          bookings: counts.booking || 0,
        }))
        .sort((a, b) => a.rawDate.localeCompare(b.rawDate))
    : [];

  const metrics = [
    { label: "Page Views", value: getMetricCount("pageview"), icon: Eye, color: "text-blue-500" },
    { label: "Chat Conversations", value: getMetricCount("chat_start"), icon: MessageSquare, color: "text-purple-500" },
    { label: "Leads Captured", value: getMetricCount("lead_capture"), icon: UserCheck, color: "text-emerald-500" },
    { label: "Bookings", value: getMetricCount("booking"), icon: TrendingUp, color: "text-amber-500" },
  ];

  const totalViews = getMetricCount("pageview");
  const totalLeads = getMetricCount("lead_capture");
  const conversionRate = totalViews > 0 ? ((totalLeads / totalViews) * 100).toFixed(1) : "0.0";

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6" data-testid="analytics-page">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-analytics-title">Analytics</h1>
          <p className="text-sm text-muted-foreground">Track your website performance and visitor engagement</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Select value={selectedProject} onValueChange={setSelectedProject} data-testid="select-analytics-project">
            <SelectTrigger className="w-[220px]" data-testid="trigger-analytics-project">
              <SelectValue placeholder="Select a project" />
            </SelectTrigger>
            <SelectContent>
              {projects?.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.businessName}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={dateRange} onValueChange={setDateRange} data-testid="select-date-range">
            <SelectTrigger className="w-[150px]" data-testid="trigger-date-range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="14">Last 14 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {!selectedProject ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Select a Project</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              Choose a website project to view its analytics data including page views, conversations, and lead conversions.
            </p>
          </CardContent>
        </Card>
      ) : projectsLoading || analyticsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-20" /></CardContent></Card>
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {metrics.map(m => (
              <Card key={m.label}>
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{m.label}</CardTitle>
                  <m.icon className={`h-4 w-4 ${m.color}`} />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid={`stat-${m.label.toLowerCase().replace(/\s+/g, "-")}`}>
                    {m.value.toLocaleString()}
                  </div>
                </CardContent>
              </Card>
            ))}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Conversion Rate</CardTitle>
                <TrendingUp className="h-4 w-4 text-indigo-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-conversion-rate">{conversionRate}%</div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Daily Traffic</CardTitle>
              </CardHeader>
              <CardContent>
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "6px" }} />
                      <Bar dataKey="pageviews" fill="#6366F1" name="Page Views" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">
                    No traffic data yet. Analytics will appear once visitors start using your website.
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Engagement Trends</CardTitle>
              </CardHeader>
              <CardContent>
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "6px" }} />
                      <Legend />
                      <Line type="monotone" dataKey="chats" stroke="#8B5CF6" name="Chats" strokeWidth={2} />
                      <Line type="monotone" dataKey="leads" stroke="#10B981" name="Leads" strokeWidth={2} />
                      <Line type="monotone" dataKey="bookings" stroke="#F59E0B" name="Bookings" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">
                    No engagement data yet. Start chatbot conversations and capture leads to see trends.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
