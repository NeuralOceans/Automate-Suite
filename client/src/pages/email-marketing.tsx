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
import {
  Mail,
  Plus,
  Trash2,
  Sparkles,
  Send,
  ChevronDown,
  ChevronUp,
  Pencil,
} from "lucide-react";
import type { WebsiteProject, EmailSequence, EmailStep } from "@shared/schema";

function StepEditor({
  step,
  sequenceId,
  onClose,
}: {
  step?: EmailStep;
  sequenceId: string;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [subject, setSubject] = useState(step?.subject || "");
  const [body, setBody] = useState(step?.body || "");
  const [delayDays, setDelayDays] = useState(String(step?.delayDays || 0));
  const [stepOrder, setStepOrder] = useState(String(step?.stepOrder || 1));

  const createStep = useMutation({
    mutationFn: (data: {
      sequenceId: string;
      stepOrder: number;
      subject: string;
      body: string;
      delayDays: number;
    }) => apiRequest("POST", "/api/email-steps", data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/email-steps", sequenceId],
      });
      toast({ title: "Step created" });
      onClose();
    },
    onError: () =>
      toast({ title: "Failed to create step", variant: "destructive" }),
  });

  const updateStep = useMutation({
    mutationFn: (data: {
      subject: string;
      body: string;
      delayDays: number;
      stepOrder: number;
    }) => apiRequest("PATCH", `/api/email-steps/${step!.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/email-steps", sequenceId],
      });
      toast({ title: "Step updated" });
      onClose();
    },
    onError: () =>
      toast({ title: "Failed to update step", variant: "destructive" }),
  });

  const handleSubmit = () => {
    const payload = {
      subject,
      body,
      delayDays: parseInt(delayDays) || 0,
      stepOrder: parseInt(stepOrder) || 1,
    };
    if (step) {
      updateStep.mutate(payload);
    } else {
      createStep.mutate({ ...payload, sequenceId });
    }
  };

  const isPending = createStep.isPending || updateStep.isPending;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Step Order</label>
          <Input
            type="number"
            min="1"
            value={stepOrder}
            onChange={(e) => setStepOrder(e.target.value)}
            data-testid="input-step-order"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Delay (days)</label>
          <Input
            type="number"
            min="0"
            value={delayDays}
            onChange={(e) => setDelayDays(e.target.value)}
            data-testid="input-step-delay"
          />
        </div>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Subject</label>
        <Input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Email subject line"
          data-testid="input-step-subject"
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Body</label>
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Email body content"
          rows={6}
          className="resize-none"
          data-testid="input-step-body"
        />
      </div>
      <div className="flex justify-end gap-2 flex-wrap">
        <Button variant="outline" onClick={onClose} data-testid="button-cancel-step">
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={isPending || !subject || !body}
          data-testid="button-save-step"
        >
          {isPending ? "Saving..." : step ? "Update Step" : "Add Step"}
        </Button>
      </div>
    </div>
  );
}

function SequenceCard({ sequence }: { sequence: EmailSequence }) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [editingStep, setEditingStep] = useState<EmailStep | null>(null);
  const [addingStep, setAddingStep] = useState(false);

  const { data: steps, isLoading: stepsLoading } = useQuery<EmailStep[]>({
    queryKey: ["/api/email-steps", sequence.id],
    enabled: expanded,
  });

  const toggleStatus = useMutation({
    mutationFn: () =>
      apiRequest("PATCH", `/api/email-sequences/${sequence.id}`, {
        status: sequence.status === "active" ? "draft" : "active",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/email-sequences", sequence.projectId],
      });
      toast({
        title: `Sequence ${sequence.status === "active" ? "paused" : "activated"}`,
      });
    },
    onError: () =>
      toast({ title: "Failed to update status", variant: "destructive" }),
  });

  const deleteSequence = useMutation({
    mutationFn: () =>
      apiRequest("DELETE", `/api/email-sequences/${sequence.id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/email-sequences", sequence.projectId],
      });
      toast({ title: "Sequence deleted" });
    },
    onError: () =>
      toast({ title: "Failed to delete sequence", variant: "destructive" }),
  });

  const generateSteps = useMutation({
    mutationFn: () =>
      apiRequest("POST", `/api/email-sequences/${sequence.id}/generate`),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/email-steps", sequence.id],
      });
      toast({ title: "Steps generated via AI" });
    },
    onError: () =>
      toast({ title: "Failed to generate steps", variant: "destructive" }),
  });

  const deleteStep = useMutation({
    mutationFn: (stepId: string) =>
      apiRequest("DELETE", `/api/email-steps/${stepId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/email-steps", sequence.id],
      });
      toast({ title: "Step deleted" });
    },
    onError: () =>
      toast({ title: "Failed to delete step", variant: "destructive" }),
  });

  return (
    <Card data-testid={`card-sequence-${sequence.id}`}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <CardTitle className="text-base" data-testid={`text-sequence-name-${sequence.id}`}>
            {sequence.name}
          </CardTitle>
          <Badge variant={sequence.status === "active" ? "default" : "secondary"} data-testid={`badge-sequence-status-${sequence.id}`}>
            {sequence.status}
          </Badge>
          <Badge variant="outline" data-testid={`badge-sequence-trigger-${sequence.id}`}>
            {sequence.trigger === "lead_capture" ? "Lead Capture" : "Appointment Booking"}
          </Badge>
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => toggleStatus.mutate()}
            disabled={toggleStatus.isPending}
            data-testid={`button-toggle-status-${sequence.id}`}
          >
            <Send className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => {
              setExpanded(!expanded);
            }}
            data-testid={`button-expand-sequence-${sequence.id}`}
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => deleteSequence.mutate()}
            disabled={deleteSequence.isPending}
            data-testid={`button-delete-sequence-${sequence.id}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      {expanded && (
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-sm text-muted-foreground">
              {steps?.length || 0} step(s) in this sequence
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => generateSteps.mutate()}
                disabled={generateSteps.isPending}
                data-testid={`button-generate-steps-${sequence.id}`}
              >
                <Sparkles className="h-4 w-4 mr-1" />
                {generateSteps.isPending ? "Generating..." : "AI Generate"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setAddingStep(true);
                  setEditingStep(null);
                }}
                data-testid={`button-add-step-${sequence.id}`}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Step
              </Button>
            </div>
          </div>

          {stepsLoading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : steps && steps.length > 0 ? (
            <div className="space-y-2">
              {steps
                .sort((a, b) => a.stepOrder - b.stepOrder)
                .map((step) => (
                  <div
                    key={step.id}
                    className="border rounded-md p-3 flex items-start justify-between gap-3"
                    data-testid={`step-row-${step.id}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="text-xs">
                          Step {step.stepOrder}
                        </Badge>
                        {step.delayDays > 0 && (
                          <span className="text-xs text-muted-foreground">
                            +{step.delayDays} day(s) delay
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium mt-1" data-testid={`text-step-subject-${step.id}`}>
                        {step.subject}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate" data-testid={`text-step-body-preview-${step.id}`}>
                        {step.body.substring(0, 120)}
                        {step.body.length > 120 ? "..." : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingStep(step);
                          setAddingStep(false);
                        }}
                        data-testid={`button-edit-step-${step.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteStep.mutate(step.id)}
                        disabled={deleteStep.isPending}
                        data-testid={`button-delete-step-${step.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Mail className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                No steps yet. Add steps manually or use AI to generate them.
              </p>
            </div>
          )}

          {(addingStep || editingStep) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  {editingStep ? "Edit Step" : "Add New Step"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <StepEditor
                  step={editingStep || undefined}
                  sequenceId={sequence.id}
                  onClose={() => {
                    setAddingStep(false);
                    setEditingStep(null);
                  }}
                />
              </CardContent>
            </Card>
          )}
        </CardContent>
      )}
    </Card>
  );
}

export default function EmailMarketingPage() {
  const { toast } = useToast();
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTrigger, setNewTrigger] = useState("lead_capture");

  const { data: projects, isLoading: projectsLoading } = useQuery<
    WebsiteProject[]
  >({
    queryKey: ["/api/website-projects"],
  });

  const { data: sequences, isLoading: sequencesLoading } = useQuery<
    EmailSequence[]
  >({
    queryKey: ["/api/email-sequences", selectedProject],
    enabled: !!selectedProject,
  });

  const createSequence = useMutation({
    mutationFn: (data: { projectId: string; name: string; trigger: string }) =>
      apiRequest("POST", "/api/email-sequences", data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/email-sequences", selectedProject],
      });
      toast({ title: "Sequence created" });
      setCreateOpen(false);
      setNewName("");
      setNewTrigger("lead_capture");
    },
    onError: () =>
      toast({ title: "Failed to create sequence", variant: "destructive" }),
  });

  const sendCounts = sequences?.reduce(
    (acc, seq) => {
      acc.total += 1;
      if (seq.status === "active") acc.active += 1;
      if (seq.status === "draft") acc.draft += 1;
      return acc;
    },
    { total: 0, active: 0, draft: 0 },
  ) || { total: 0, active: 0, draft: 0 };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6" data-testid="email-marketing-page">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-email-marketing-title">
            <Mail className="h-6 w-6 text-primary" />
            Email Marketing
          </h1>
          <p className="text-sm text-muted-foreground">
            Create and manage automated email sequences for your leads
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Select
            value={selectedProject}
            onValueChange={setSelectedProject}
          >
            <SelectTrigger className="w-[220px]" data-testid="trigger-select-project">
              <SelectValue placeholder="Select a project" />
            </SelectTrigger>
            <SelectContent>
              {projects?.map((p) => (
                <SelectItem key={p.id} value={p.id} data-testid={`option-project-${p.id}`}>
                  {p.businessName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedProject && (
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-sequence">
                  <Plus className="h-4 w-4 mr-1" />
                  New Sequence
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Email Sequence</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Sequence Name</label>
                    <Input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Welcome Series"
                      data-testid="input-sequence-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Trigger</label>
                    <Select value={newTrigger} onValueChange={setNewTrigger}>
                      <SelectTrigger data-testid="trigger-sequence-trigger">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="lead_capture">Lead Capture</SelectItem>
                        <SelectItem value="appointment_booking">
                          Appointment Booking
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex justify-end gap-2 flex-wrap">
                    <Button
                      variant="outline"
                      onClick={() => setCreateOpen(false)}
                      data-testid="button-cancel-create"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() =>
                        createSequence.mutate({
                          projectId: selectedProject,
                          name: newName,
                          trigger: newTrigger,
                        })
                      }
                      disabled={createSequence.isPending || !newName}
                      data-testid="button-submit-sequence"
                    >
                      {createSequence.isPending ? "Creating..." : "Create"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {!selectedProject ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Mail className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Select a Project</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              Choose a website project to manage its email sequences and
              automated campaigns.
            </p>
          </CardContent>
        </Card>
      ) : projectsLoading || sequencesLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Mail className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xl font-bold" data-testid="stat-total-sequences">
                    {sendCounts.total}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Total Sequences
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 bg-emerald-500/10 rounded-lg">
                  <Send className="h-4 w-4 text-emerald-500" />
                </div>
                <div>
                  <p className="text-xl font-bold" data-testid="stat-active-sequences">
                    {sendCounts.active}
                  </p>
                  <p className="text-xs text-muted-foreground">Active</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 bg-amber-500/10 rounded-lg">
                  <Pencil className="h-4 w-4 text-amber-500" />
                </div>
                <div>
                  <p className="text-xl font-bold" data-testid="stat-draft-sequences">
                    {sendCounts.draft}
                  </p>
                  <p className="text-xs text-muted-foreground">Drafts</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {sequences && sequences.length > 0 ? (
            <div className="space-y-4">
              {sequences.map((seq) => (
                <SequenceCard key={seq.id} sequence={seq} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Mail className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Sequences Yet</h3>
                <p className="text-sm text-muted-foreground text-center max-w-md mb-4">
                  Create your first email sequence to start automating
                  follow-ups with your leads.
                </p>
                <Button
                  onClick={() => setCreateOpen(true)}
                  data-testid="button-create-first-sequence"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Create Sequence
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
