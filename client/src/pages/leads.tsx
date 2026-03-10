import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  Mail,
  Phone,
  Search,
  ArrowLeft,
  Calendar,
  MessageSquare,
  Trash2,
  Loader2,
  UserCheck,
  UserX,
  Clock,
  Filter,
  Sparkles,
  Target,
  TrendingUp,
  Flame,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { Lead } from "@shared/schema";

type LeadWithConversation = Lead & {
  conversation?: {
    id: string;
    messages: { role: string; content: string; createdAt: string }[];
  } | null;
};

const statusOptions = [
  { value: "new", label: "New", color: "bg-blue-500" },
  { value: "contacted", label: "Contacted", color: "bg-yellow-500" },
  { value: "qualified", label: "Qualified", color: "bg-emerald-500" },
  { value: "converted", label: "Converted", color: "bg-primary" },
  { value: "lost", label: "Lost", color: "bg-destructive" },
];

function getStatusBadge(status: string) {
  const opt = statusOptions.find(s => s.value === status);
  const label = opt?.label || status;
  switch (status) {
    case "new": return <Badge variant="secondary">{label}</Badge>;
    case "contacted": return <Badge variant="outline">{label}</Badge>;
    case "qualified": return <Badge className="bg-emerald-500 text-white border-emerald-600">{label}</Badge>;
    case "converted": return <Badge>{label}</Badge>;
    case "lost": return <Badge variant="destructive">{label}</Badge>;
    default: return <Badge variant="outline">{label}</Badge>;
  }
}

export default function LeadsPage() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedLead, setSelectedLead] = useState<string | null>(null);
  const [notes, setNotes] = useState("");

  const { data: leads, isLoading } = useQuery<Lead[]>({
    queryKey: ["/api/leads"],
  });

  const { data: leadDetail, isLoading: detailLoading } = useQuery<LeadWithConversation>({
    queryKey: ["/api/leads", selectedLead],
    enabled: !!selectedLead,
  });

  const updateLeadMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Lead> }) =>
      apiRequest("PATCH", `/api/leads/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ title: "Lead updated" });
    },
    onError: () => toast({ title: "Failed to update lead", variant: "destructive" }),
  });

  const deleteLeadMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/leads/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      setSelectedLead(null);
      toast({ title: "Lead deleted" });
    },
  });

  const scoreLeadMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/leads/${id}/score`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ title: "Lead scored successfully" });
    },
    onError: () => toast({ title: "Failed to score lead", variant: "destructive" }),
  });

  const scoreAllMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/leads/score-all"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ title: "All leads scored" });
    },
    onError: () => toast({ title: "Failed to score leads", variant: "destructive" }),
  });

  const filteredLeads = (leads || []).filter(lead => {
    const matchesSearch = !searchQuery ||
      lead.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.phone?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || lead.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: leads?.length || 0,
    new: leads?.filter(l => l.status === "new").length || 0,
    contacted: leads?.filter(l => l.status === "contacted").length || 0,
    qualified: leads?.filter(l => l.status === "qualified").length || 0,
    converted: leads?.filter(l => l.status === "converted").length || 0,
  };

  if (selectedLead && leadDetail) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setSelectedLead(null)} data-testid="button-back-to-leads">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-xl font-bold" data-testid="text-lead-detail-name">{leadDetail.name || leadDetail.email}</h1>
          {getStatusBadge(leadDetail.status)}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <a href={`mailto:${leadDetail.email}`} className="text-primary underline" data-testid="text-lead-email">
                  {leadDetail.email}
                </a>
              </div>
              {leadDetail.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span data-testid="text-lead-phone">{leadDetail.phone}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">
                  Captured {leadDetail.createdAt ? new Date(leadDetail.createdAt).toLocaleDateString() : ""}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Source: {leadDetail.source}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle className="text-base">Lead Score</CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => scoreLeadMutation.mutate(leadDetail.id)}
                  disabled={scoreLeadMutation.isPending}
                  data-testid="button-score-lead"
                >
                  {scoreLeadMutation.isPending ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Target className="h-3 w-3 mr-1" />}
                  {leadDetail.score != null ? "Re-score" : "Score"}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {leadDetail.score != null ? (
                <>
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${leadDetail.score >= 70 ? "bg-red-500/10" : leadDetail.score >= 40 ? "bg-amber-500/10" : "bg-muted"}`}>
                      {leadDetail.score >= 70 ? <Flame className="h-5 w-5 text-red-500" /> : leadDetail.score >= 40 ? <TrendingUp className="h-5 w-5 text-amber-500" /> : <Target className="h-5 w-5 text-muted-foreground" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-lg" data-testid="text-lead-score">{leadDetail.score}/100</span>
                        <Badge variant={leadDetail.score >= 70 ? "destructive" : leadDetail.score >= 40 ? "secondary" : "outline"}>
                          {leadDetail.score >= 70 ? "Hot" : leadDetail.score >= 40 ? "Warm" : "Cold"}
                        </Badge>
                      </div>
                      <Progress value={leadDetail.score} className="h-2" />
                    </div>
                  </div>
                  {leadDetail.scoreFactors && Object.keys(leadDetail.scoreFactors).length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">Score Factors</p>
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(leadDetail.scoreFactors).map(([key, val]) => (
                          <Badge key={key} variant="outline" className="text-xs">
                            {key.replace(/_/g, " ")}: +{val as number}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {leadDetail.lastScoredAt && (
                    <p className="text-xs text-muted-foreground">
                      Last scored: {new Date(leadDetail.lastScoredAt).toLocaleString()}
                    </p>
                  )}
                </>
              ) : (
                <div className="text-center py-4">
                  <Target className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Click "Score" to analyze this lead</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status & Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={leadDetail.status}
                  onValueChange={(val) =>
                    updateLeadMutation.mutate({ id: leadDetail.id, data: { status: val } })
                  }
                >
                  <SelectTrigger data-testid="select-lead-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  defaultValue={leadDetail.notes || ""}
                  className="resize-none"
                  rows={3}
                  placeholder="Add notes about this lead..."
                  onBlur={(e) => {
                    if (e.target.value !== (leadDetail.notes || "")) {
                      updateLeadMutation.mutate({ id: leadDetail.id, data: { notes: e.target.value } });
                    }
                  }}
                  data-testid="input-lead-notes"
                />
              </div>

              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  if (confirm("Are you sure you want to delete this lead?")) {
                    deleteLeadMutation.mutate(leadDetail.id);
                  }
                }}
                disabled={deleteLeadMutation.isPending}
                data-testid="button-delete-lead"
              >
                <Trash2 className="h-3 w-3 mr-1" />
                Delete Lead
              </Button>
            </CardContent>
          </Card>
        </div>

        {leadDetail.conversation && leadDetail.conversation.messages.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Conversation History</CardTitle>
              <CardDescription>Chat conversation that led to this lead capture</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {leadDetail.conversation.messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`rounded-lg p-3 text-sm ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground ml-12"
                        : "bg-muted mr-12"
                    }`}
                    data-testid={`conversation-message-${i}`}
                  >
                    <span className="text-xs opacity-70 block mb-1">
                      {msg.role === "user" ? "Visitor" : "Bot"}
                    </span>
                    {msg.content}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-leads-title">
          <Users className="h-6 w-6 text-primary" />
          Leads
        </h1>
        <p className="text-muted-foreground">Manage visitors captured through your AI chatbots.</p>
      </div>

      <div className="flex justify-end">
        <Button
          variant="outline"
          onClick={() => scoreAllMutation.mutate()}
          disabled={scoreAllMutation.isPending || !leads?.length}
          data-testid="button-score-all-leads"
        >
          {scoreAllMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
          Score All Leads
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-xl font-bold" data-testid="stat-total-leads">{stats.total}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Clock className="h-4 w-4 text-blue-500" />
            </div>
            <div>
              <p className="text-xl font-bold" data-testid="stat-new-leads">{stats.new}</p>
              <p className="text-xs text-muted-foreground">New</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-lg">
              <UserCheck className="h-4 w-4 text-emerald-500" />
            </div>
            <div>
              <p className="text-xl font-bold" data-testid="stat-qualified-leads">{stats.qualified}</p>
              <p className="text-xs text-muted-foreground">Qualified</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <UserX className="h-4 w-4 text-purple-500" />
            </div>
            <div>
              <p className="text-xl font-bold" data-testid="stat-converted-leads">{stats.converted}</p>
              <p className="text-xs text-muted-foreground">Converted</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-leads"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]" data-testid="select-filter-status">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {statusOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}
            </div>
          ) : filteredLeads.length > 0 ? (
            <div className="space-y-2">
              {filteredLeads.map(lead => (
                <button
                  key={lead.id}
                  onClick={() => setSelectedLead(lead.id)}
                  className="w-full text-left p-4 border rounded-md flex items-center justify-between gap-4 hover-elevate flex-wrap"
                  data-testid={`lead-row-${lead.id}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 bg-muted rounded-full flex-shrink-0">
                      <Users className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{lead.name || "No name"}</p>
                      <p className="text-xs text-muted-foreground truncate">{lead.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {lead.score != null && (
                      <Badge
                        variant={lead.score >= 70 ? "destructive" : lead.score >= 40 ? "secondary" : "outline"}
                        className="text-xs"
                        data-testid={`lead-score-badge-${lead.id}`}
                      >
                        {lead.score >= 70 ? <Flame className="h-3 w-3 mr-1" /> : null}
                        {lead.score}
                      </Badge>
                    )}
                    {getStatusBadge(lead.status)}
                    <span className="text-xs text-muted-foreground">
                      {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString() : ""}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold">No leads yet</h3>
              <p className="text-sm text-muted-foreground mt-1">
                {leads && leads.length > 0
                  ? "No leads match your filters."
                  : "Enable lead collection on your chatbot to start capturing visitor information."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
