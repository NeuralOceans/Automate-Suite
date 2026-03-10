import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Star, Plus, Trash2, Send, Pencil, ExternalLink, Globe } from "lucide-react";
import type { WebsiteProject, ReviewTemplate, ReviewRequest } from "@shared/schema";

function getStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return <Badge variant="secondary">Pending</Badge>;
    case "sent":
      return <Badge variant="default">Sent</Badge>;
    case "completed":
      return <Badge variant="outline">Completed</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function getPlatformLabel(platform: string) {
  switch (platform) {
    case "google": return "Google";
    case "trustpilot": return "Trustpilot";
    case "yelp": return "Yelp";
    default: return platform;
  }
}

export default function ReviewsPage() {
  const { toast } = useToast();
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ReviewTemplate | null>(null);
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);

  const [templateName, setTemplateName] = useState("");
  const [templateSubject, setTemplateSubject] = useState("");
  const [templateBody, setTemplateBody] = useState("");
  const [templatePlatform, setTemplatePlatform] = useState("google");
  const [templateReviewUrl, setTemplateReviewUrl] = useState("");

  const [requestTemplateId, setRequestTemplateId] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");

  const { data: projects, isLoading: projectsLoading } = useQuery<WebsiteProject[]>({
    queryKey: ["/api/website-projects"],
  });

  const { data: templates, isLoading: templatesLoading } = useQuery<ReviewTemplate[]>({
    queryKey: ["/api/review-templates", selectedProject],
    enabled: !!selectedProject,
  });

  const { data: requests, isLoading: requestsLoading } = useQuery<ReviewRequest[]>({
    queryKey: ["/api/review-requests"],
  });

  const createTemplateMutation = useMutation({
    mutationFn: (data: { projectId: string; name: string; subject: string; body: string; reviewUrl: string; platform: string }) =>
      apiRequest("POST", "/api/review-templates", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/review-templates", selectedProject] });
      toast({ title: "Template created" });
      resetTemplateForm();
      setTemplateDialogOpen(false);
    },
    onError: () => toast({ title: "Failed to create template", variant: "destructive" }),
  });

  const updateTemplateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name: string; subject: string; body: string; reviewUrl: string; platform: string } }) =>
      apiRequest("PATCH", `/api/review-templates/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/review-templates", selectedProject] });
      toast({ title: "Template updated" });
      resetTemplateForm();
      setTemplateDialogOpen(false);
      setEditingTemplate(null);
    },
    onError: () => toast({ title: "Failed to update template", variant: "destructive" }),
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/review-templates/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/review-templates", selectedProject] });
      toast({ title: "Template deleted" });
    },
    onError: () => toast({ title: "Failed to delete template", variant: "destructive" }),
  });

  const createRequestMutation = useMutation({
    mutationFn: (data: { templateId: string; projectId: string; recipientName: string; recipientEmail: string }) =>
      apiRequest("POST", "/api/review-requests", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/review-requests"] });
      toast({ title: "Review request sent" });
      setRequestDialogOpen(false);
      setRequestTemplateId("");
      setRecipientName("");
      setRecipientEmail("");
    },
    onError: () => toast({ title: "Failed to send review request", variant: "destructive" }),
  });

  const updateRequestMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest("PATCH", `/api/review-requests/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/review-requests"] });
      toast({ title: "Request status updated" });
    },
    onError: () => toast({ title: "Failed to update request", variant: "destructive" }),
  });

  const deleteRequestMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/review-requests/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/review-requests"] });
      toast({ title: "Request deleted" });
    },
    onError: () => toast({ title: "Failed to delete request", variant: "destructive" }),
  });

  function resetTemplateForm() {
    setTemplateName("");
    setTemplateSubject("");
    setTemplateBody("");
    setTemplatePlatform("google");
    setTemplateReviewUrl("");
  }

  function openEditTemplate(template: ReviewTemplate) {
    setEditingTemplate(template);
    setTemplateName(template.name);
    setTemplateSubject(template.subject);
    setTemplateBody(template.body);
    setTemplatePlatform(template.platform);
    setTemplateReviewUrl(template.reviewUrl || "");
    setTemplateDialogOpen(true);
  }

  function handleTemplateSubmit() {
    if (!templateName || !templateSubject || !templateBody) return;
    if (editingTemplate) {
      updateTemplateMutation.mutate({
        id: editingTemplate.id,
        data: { name: templateName, subject: templateSubject, body: templateBody, reviewUrl: templateReviewUrl, platform: templatePlatform },
      });
    } else {
      createTemplateMutation.mutate({
        projectId: selectedProject,
        name: templateName,
        subject: templateSubject,
        body: templateBody,
        reviewUrl: templateReviewUrl,
        platform: templatePlatform,
      });
    }
  }

  function handleSendRequest() {
    if (!requestTemplateId || !recipientEmail) return;
    createRequestMutation.mutate({
      templateId: requestTemplateId,
      projectId: selectedProject,
      recipientName,
      recipientEmail,
    });
  }

  const projectRequests = (requests || []).filter(r => r.projectId === selectedProject);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6" data-testid="reviews-page">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-reviews-title">
            <Star className="h-6 w-6 text-primary" />
            Reviews
          </h1>
          <p className="text-muted-foreground">Manage review templates and send review requests to customers.</p>
        </div>
        <Select value={selectedProject} onValueChange={setSelectedProject} data-testid="select-reviews-project">
          <SelectTrigger className="w-[220px]" data-testid="trigger-reviews-project">
            <SelectValue placeholder="Select a project" />
          </SelectTrigger>
          <SelectContent>
            {projectsLoading ? (
              <SelectItem value="loading" disabled>Loading...</SelectItem>
            ) : projects?.length ? (
              projects.map(p => (
                <SelectItem key={p.id} value={p.id} data-testid={`select-project-${p.id}`}>{p.businessName}</SelectItem>
              ))
            ) : (
              <SelectItem value="none" disabled>No projects found</SelectItem>
            )}
          </SelectContent>
        </Select>
      </div>

      {!selectedProject ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Star className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2" data-testid="text-select-project-prompt">Select a Project</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              Choose a website project to manage review templates and send review requests.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
              <CardTitle className="text-base">Review Templates</CardTitle>
              <Dialog open={templateDialogOpen} onOpenChange={(open) => {
                setTemplateDialogOpen(open);
                if (!open) {
                  resetTemplateForm();
                  setEditingTemplate(null);
                }
              }}>
                <DialogTrigger asChild>
                  <Button size="sm" data-testid="button-create-template">
                    <Plus className="h-4 w-4 mr-1" />
                    New Template
                  </Button>
                </DialogTrigger>
                <DialogContent data-testid="dialog-template-form">
                  <DialogHeader>
                    <DialogTitle data-testid="text-template-dialog-title">{editingTemplate ? "Edit Template" : "Create Template"}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Name</label>
                      <Input
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        placeholder="Template name"
                        data-testid="input-template-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Subject</label>
                      <Input
                        value={templateSubject}
                        onChange={(e) => setTemplateSubject(e.target.value)}
                        placeholder="Email subject line"
                        data-testid="input-template-subject"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Body</label>
                      <Textarea
                        value={templateBody}
                        onChange={(e) => setTemplateBody(e.target.value)}
                        placeholder="Email body content"
                        rows={4}
                        className="resize-none"
                        data-testid="input-template-body"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Platform</label>
                      <Select value={templatePlatform} onValueChange={setTemplatePlatform}>
                        <SelectTrigger data-testid="select-template-platform">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="google">Google</SelectItem>
                          <SelectItem value="trustpilot">Trustpilot</SelectItem>
                          <SelectItem value="yelp">Yelp</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Review URL</label>
                      <Input
                        value={templateReviewUrl}
                        onChange={(e) => setTemplateReviewUrl(e.target.value)}
                        placeholder="https://..."
                        data-testid="input-template-review-url"
                      />
                    </div>
                    <Button
                      className="w-full"
                      onClick={handleTemplateSubmit}
                      disabled={!templateName || !templateSubject || !templateBody || createTemplateMutation.isPending || updateTemplateMutation.isPending}
                      data-testid="button-submit-template"
                    >
                      {editingTemplate ? "Save Changes" : "Create Template"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {templatesLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => <Skeleton key={i} className="h-20" />)}
                </div>
              ) : templates && templates.length > 0 ? (
                <div className="space-y-3">
                  {templates.map(template => (
                    <div
                      key={template.id}
                      className="border rounded-md p-4 space-y-2"
                      data-testid={`template-card-${template.id}`}
                    >
                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-2 min-w-0">
                          <Globe className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="font-medium text-sm truncate" data-testid={`text-template-name-${template.id}`}>{template.name}</span>
                          <Badge variant="secondary" className="text-xs">{getPlatformLabel(template.platform)}</Badge>
                        </div>
                        <div className="flex items-center gap-1">
                          {template.reviewUrl && (
                            <a href={template.reviewUrl} target="_blank" rel="noopener noreferrer">
                              <Button size="icon" variant="ghost" data-testid={`button-open-review-url-${template.id}`}>
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                            </a>
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => openEditTemplate(template)}
                            data-testid={`button-edit-template-${template.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteTemplateMutation.mutate(template.id)}
                            disabled={deleteTemplateMutation.isPending}
                            data-testid={`button-delete-template-${template.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground" data-testid={`text-template-subject-${template.id}`}>{template.subject}</p>
                      <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`text-template-body-${template.id}`}>{template.body}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Star className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold" data-testid="text-no-templates">No templates yet</h3>
                  <p className="text-sm text-muted-foreground mt-1">Create a review template to start sending review requests.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
              <CardTitle className="text-base">Review Requests</CardTitle>
              <Dialog open={requestDialogOpen} onOpenChange={setRequestDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    size="sm"
                    disabled={!templates || templates.length === 0}
                    data-testid="button-send-request"
                  >
                    <Send className="h-4 w-4 mr-1" />
                    Send Request
                  </Button>
                </DialogTrigger>
                <DialogContent data-testid="dialog-request-form">
                  <DialogHeader>
                    <DialogTitle data-testid="text-request-dialog-title">Send Review Request</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Template</label>
                      <Select value={requestTemplateId} onValueChange={setRequestTemplateId}>
                        <SelectTrigger data-testid="select-request-template">
                          <SelectValue placeholder="Select a template" />
                        </SelectTrigger>
                        <SelectContent>
                          {templates?.map(t => (
                            <SelectItem key={t.id} value={t.id} data-testid={`select-template-option-${t.id}`}>{t.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Recipient Name</label>
                      <Input
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="Customer name"
                        data-testid="input-recipient-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Recipient Email</label>
                      <Input
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        placeholder="customer@example.com"
                        type="email"
                        data-testid="input-recipient-email"
                      />
                    </div>
                    <Button
                      className="w-full"
                      onClick={handleSendRequest}
                      disabled={!requestTemplateId || !recipientEmail || createRequestMutation.isPending}
                      data-testid="button-submit-request"
                    >
                      <Send className="h-4 w-4 mr-1" />
                      Send Review Request
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {requestsLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => <Skeleton key={i} className="h-16" />)}
                </div>
              ) : projectRequests.length > 0 ? (
                <div className="space-y-2">
                  {projectRequests.map(request => (
                    <div
                      key={request.id}
                      className="border rounded-md p-4 flex items-center justify-between gap-4 flex-wrap"
                      data-testid={`request-card-${request.id}`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm" data-testid={`text-request-recipient-${request.id}`}>
                            {request.recipientName || request.recipientEmail}
                          </span>
                          {getStatusBadge(request.status)}
                        </div>
                        <p className="text-xs text-muted-foreground" data-testid={`text-request-email-${request.id}`}>{request.recipientEmail}</p>
                        {request.createdAt && (
                          <p className="text-xs text-muted-foreground">
                            Created {new Date(request.createdAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Select
                          value={request.status}
                          onValueChange={(val) => updateRequestMutation.mutate({ id: request.id, status: val })}
                        >
                          <SelectTrigger className="w-[130px]" data-testid={`select-request-status-${request.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="sent">Sent</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteRequestMutation.mutate(request.id)}
                          disabled={deleteRequestMutation.isPending}
                          data-testid={`button-delete-request-${request.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Send className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold" data-testid="text-no-requests">No review requests yet</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {templates && templates.length > 0
                      ? "Send a review request to start collecting customer reviews."
                      : "Create a template first, then send review requests."}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
