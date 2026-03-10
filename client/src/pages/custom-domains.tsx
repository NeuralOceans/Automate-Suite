import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Globe, Plus, Trash2, CheckCircle, Clock, Shield, AlertCircle, Copy, ExternalLink } from "lucide-react";
import type { CustomDomain, WebsiteProject } from "@shared/schema";

function getVerificationStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return <Badge variant="secondary">Pending</Badge>;
    case "verified":
      return <Badge className="bg-green-600 text-white hover:bg-green-700">Verified</Badge>;
    case "failed":
      return <Badge variant="destructive">Failed</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function getSSLStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return (
        <div className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          <Badge variant="outline">Pending</Badge>
        </div>
      );
    case "provisioning":
      return (
        <div className="flex items-center gap-1">
          <Clock className="h-3 w-3 text-amber-600" />
          <Badge variant="secondary">Provisioning</Badge>
        </div>
      );
    case "active":
      return (
        <div className="flex items-center gap-1">
          <Shield className="h-3 w-3 text-green-600" />
          <Badge className="bg-green-600 text-white hover:bg-green-700">Active</Badge>
        </div>
      );
    default:
      return (
        <div className="flex items-center gap-1">
          <Badge variant="outline">{status}</Badge>
        </div>
      );
  }
}

export default function CustomDomainsPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState("");
  const [domainInput, setDomainInput] = useState("");

  // Queries
  const { data: domains, isLoading: domainsLoading } = useQuery<CustomDomain[]>({
    queryKey: ["/api/custom-domains"],
  });

  const { data: projects, isLoading: projectsLoading } = useQuery<WebsiteProject[]>({
    queryKey: ["/api/website-projects"],
  });

  // Mutations
  const createDomainMutation = useMutation({
    mutationFn: (data: { projectId: string; domain: string }) =>
      apiRequest("POST", "/api/custom-domains", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/custom-domains"] });
      toast({ title: "Domain created successfully" });
      setDialogOpen(false);
      setSelectedProject("");
      setDomainInput("");
    },
    onError: (error) => {
      toast({
        title: "Failed to create domain",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    },
  });

  const verifyDomainMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/custom-domains/${id}/verify`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/custom-domains"] });
      toast({ title: "Domain verification initiated" });
    },
    onError: (error) => {
      toast({
        title: "Failed to verify domain",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    },
  });

  const deleteDomainMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/custom-domains/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/custom-domains"] });
      toast({ title: "Domain deleted successfully" });
    },
    onError: (error) => {
      toast({
        title: "Failed to delete domain",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    },
  });

  function handleCreateDomain() {
    if (!selectedProject || !domainInput.trim()) {
      toast({
        title: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }
    createDomainMutation.mutate({
      projectId: selectedProject,
      domain: domainInput.trim(),
    });
  }

  async function copyToClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied to clipboard" });
    } catch {
      toast({
        title: "Failed to copy",
        variant: "destructive",
      });
    }
  }

  const project = selectedProject ? projects?.find(p => p.id === selectedProject) : null;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6" data-testid="custom-domains-page">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-custom-domains-title">
            <Globe className="h-6 w-6 text-primary" />
            Custom Domains
          </h1>
          <p className="text-muted-foreground">Manage custom domains for your website projects.</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-domain">
              <Plus className="h-4 w-4 mr-1" />
              Add Domain
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="dialog-add-domain">
            <DialogHeader>
              <DialogTitle data-testid="text-dialog-title">Add Custom Domain</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="project-select">Website Project</Label>
                <Select value={selectedProject} onValueChange={setSelectedProject}>
                  <SelectTrigger id="project-select" data-testid="select-project">
                    <SelectValue placeholder="Select a project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projectsLoading ? (
                      <SelectItem value="loading" disabled>
                        Loading...
                      </SelectItem>
                    ) : projects && projects.length > 0 ? (
                      projects.map((p) => (
                        <SelectItem key={p.id} value={p.id} data-testid={`select-project-option-${p.id}`}>
                          {p.businessName}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="none" disabled>
                        No projects found
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="domain-input">Domain Name</Label>
                <Input
                  id="domain-input"
                  value={domainInput}
                  onChange={(e) => setDomainInput(e.target.value)}
                  placeholder="example.com"
                  data-testid="input-domain"
                />
              </div>
              <Button
                className="w-full"
                onClick={handleCreateDomain}
                disabled={createDomainMutation.isPending || !selectedProject || !domainInput.trim()}
                data-testid="button-submit-domain"
              >
                {createDomainMutation.isPending ? "Creating..." : "Add Domain"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Domains</CardTitle>
          <CardDescription>Manage your custom domains and SSL certificates</CardDescription>
        </CardHeader>
        <CardContent>
          {domainsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-32" />
              ))}
            </div>
          ) : domains && domains.length > 0 ? (
            <div className="space-y-4">
              {domains.map((domain) => {
                const domainProject = projects?.find(p => p.id === domain.projectId);
                const isPending = domain.verificationStatus === "pending";
                
                return (
                  <Card key={domain.id} className="bg-card" data-testid={`card-domain-${domain.id}`}>
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-4 flex-wrap">
                          <div className="space-y-2 flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-semibold text-lg break-words" data-testid={`text-domain-name-${domain.id}`}>
                                {domain.domain}
                              </h3>
                              {getVerificationStatusBadge(domain.verificationStatus)}
                            </div>
                            {domainProject && (
                              <p className="text-sm text-muted-foreground" data-testid={`text-domain-project-${domain.id}`}>
                                Project: {domainProject.businessName}
                              </p>
                            )}
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <span>SSL Status:</span>
                              {getSSLStatusBadge(domain.sslStatus)}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            {isPending && (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => verifyDomainMutation.mutate(domain.id)}
                                disabled={verifyDomainMutation.isPending}
                                data-testid={`button-verify-domain-${domain.id}`}
                                title="Verify domain"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => deleteDomainMutation.mutate(domain.id)}
                              disabled={deleteDomainMutation.isPending}
                              data-testid={`button-delete-domain-${domain.id}`}
                              title="Delete domain"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        {isPending && (
                          <div className="border-t pt-4 space-y-3 bg-amber-50 dark:bg-amber-950/20 rounded p-3">
                            <div className="flex items-start gap-2">
                              <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                              <div className="space-y-2 flex-1 min-w-0">
                                <p className="font-medium text-sm" data-testid={`text-verification-title-${domain.id}`}>
                                  Verify Your Domain
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  Add the following TXT record to your domain's DNS settings:
                                </p>
                                <div className="bg-background border rounded p-2 flex items-center justify-between gap-2 mt-2">
                                  <code className="text-xs font-mono break-all" data-testid={`text-verification-token-${domain.id}`}>
                                    {domain.verificationToken}
                                  </code>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => copyToClipboard(domain.verificationToken)}
                                    data-testid={`button-copy-token-${domain.id}`}
                                    className="flex-shrink-0"
                                    title="Copy token"
                                  >
                                    <Copy className="h-4 w-4" />
                                  </Button>
                                </div>
                                <p className="text-xs text-muted-foreground mt-2">
                                  After adding the DNS record, click the verify button to check if the domain has been verified.
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <Globe className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold" data-testid="text-no-domains">
                No custom domains yet
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Add a custom domain to start using it with your website project.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
