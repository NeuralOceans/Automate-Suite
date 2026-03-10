import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Plus, 
  MessageSquare, 
  Clock, 
  CheckCircle,
  AlertCircle,
  Loader2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { SupportCase } from "@shared/schema";

export default function SupportPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newCase, setNewCase] = useState({
    subject: "",
    description: "",
    category: "general",
    priority: "normal",
  });
  const { toast } = useToast();

  const { data: cases, isLoading } = useQuery<SupportCase[]>({
    queryKey: ["/api/support-cases"],
  });

  const createCaseMutation = useMutation({
    mutationFn: async (caseData: typeof newCase) => {
      return await apiRequest("POST", "/api/support-cases", caseData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/support-cases"] });
      setIsDialogOpen(false);
      setNewCase({ subject: "", description: "", category: "general", priority: "normal" });
      toast({
        title: "Case Created",
        description: "Your support case has been submitted.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create case",
        variant: "destructive",
      });
    },
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "open":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case "in-progress":
        return <Clock className="h-4 w-4 text-blue-500" />;
      case "resolved":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      default:
        return <MessageSquare className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      open: "default",
      "in-progress": "secondary",
      resolved: "outline",
    };
    return <Badge variant={variants[status] || "secondary"}>{status}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const colors: Record<string, string> = {
      low: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
      normal: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
      high: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300",
      urgent: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
    };
    return (
      <Badge variant="outline" className={colors[priority] || ""}>
        {priority}
      </Badge>
    );
  };

  return (
    <div className="p-6 space-y-6" data-testid="support-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-2">Help Center</h1>
          <p className="text-muted-foreground">
            Create and manage your support cases.
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-case">
              <Plus className="h-4 w-4 mr-2" />
              New Case
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Support Case</DialogTitle>
              <DialogDescription>
                Describe your issue and we'll get back to you as soon as possible.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Subject</label>
                <Input
                  placeholder="Brief description of your issue"
                  value={newCase.subject}
                  onChange={(e) => setNewCase({ ...newCase, subject: e.target.value })}
                  data-testid="input-case-subject"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Category</label>
                <Select
                  value={newCase.category}
                  onValueChange={(value) => setNewCase({ ...newCase, category: value })}
                >
                  <SelectTrigger data-testid="select-case-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="billing">Billing</SelectItem>
                    <SelectItem value="technical">Technical</SelectItem>
                    <SelectItem value="product">Product</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Priority</label>
                <Select
                  value={newCase.priority}
                  onValueChange={(value) => setNewCase({ ...newCase, priority: value })}
                >
                  <SelectTrigger data-testid="select-case-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Description</label>
                <Textarea
                  placeholder="Provide more details about your issue..."
                  rows={4}
                  value={newCase.description}
                  onChange={(e) => setNewCase({ ...newCase, description: e.target.value })}
                  data-testid="input-case-description"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => createCaseMutation.mutate(newCase)}
                disabled={!newCase.subject.trim() || !newCase.description.trim() || createCaseMutation.isPending}
                data-testid="button-submit-case"
              >
                {createCaseMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Case"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))
        ) : cases && cases.length > 0 ? (
          cases.map((caseItem) => (
            <Card key={caseItem.id} data-testid={`case-${caseItem.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    {getStatusIcon(caseItem.status)}
                    <div className="min-w-0">
                      <h3 className="font-medium truncate">{caseItem.subject}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                        {caseItem.description}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs text-muted-foreground">
                          {caseItem.createdAt
                            ? new Date(caseItem.createdAt).toLocaleDateString()
                            : ""}
                        </span>
                        {caseItem.category && (
                          <Badge variant="outline" className="text-xs">
                            {caseItem.category}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    {getStatusBadge(caseItem.status)}
                    {getPriorityBadge(caseItem.priority)}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center">
              <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-medium mb-2">No Support Cases</h3>
              <p className="text-muted-foreground mb-4">
                You haven't created any support cases yet.
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Case
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
