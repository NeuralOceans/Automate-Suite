import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Globe, Users, Calendar, Edit3, ShieldCheck, Building2 } from "lucide-react";
import type { WebsiteProject, User } from "@shared/schema";

type ProjectWithUser = WebsiteProject & {
  user: { id: string; email: string | null; firstName: string | null; lastName: string | null } | null;
};

type OrgWithDetails = {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  memberCount: number;
  ownerName: string;
  createdAt: string;
};

export default function AdminDashboard() {
  const [, navigate] = useLocation();

  const { data: adminStatus, isLoading: statusLoading } = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/status"],
  });

  const { data: projects, isLoading: projectsLoading } = useQuery<ProjectWithUser[]>({
    queryKey: ["/api/admin/website-projects"],
    enabled: adminStatus?.isAdmin === true,
  });

  const { data: organizations, isLoading: orgsLoading } = useQuery<OrgWithDetails[]>({
    queryKey: ["/api/admin/organizations"],
    enabled: adminStatus?.isAdmin === true,
  });

  if (statusLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (!adminStatus?.isAdmin) {
    return (
      <div className="p-6 text-center">
        <ShieldCheck className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-xl font-semibold">Admin Access Required</h2>
        <p className="text-muted-foreground mt-2">
          You don't have permission to view this page.
        </p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/dashboard")}>
          Go to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-admin-title">
          <ShieldCheck className="h-6 w-6 text-primary" />
          Admin Dashboard
        </h1>
        <p className="text-muted-foreground">Manage all users and website projects across the platform.</p>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Building2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-total-orgs">{organizations?.length || 0}</p>
              <p className="text-sm text-muted-foreground">Organizations</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Globe className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-total-projects">{projects?.length || 0}</p>
              <p className="text-sm text-muted-foreground">Total Projects</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2 bg-accent/10 rounded-lg">
              <Users className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {new Set(projects?.map(p => p.userId) || []).size}
              </p>
              <p className="text-sm text-muted-foreground">Active Users</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <Globe className="h-5 w-5 text-purple-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {projects?.filter(p => p.status === "published").length || 0}
              </p>
              <p className="text-sm text-muted-foreground">Published Sites</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Website Projects</CardTitle>
          <CardDescription>View and manage website projects from all users.</CardDescription>
        </CardHeader>
        <CardContent>
          {projectsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}
            </div>
          ) : projects && projects.length > 0 ? (
            <div className="space-y-3">
              {projects.map(project => (
                <div
                  key={project.id}
                  className="flex items-center justify-between gap-4 p-4 border rounded-lg flex-wrap"
                  data-testid={`admin-project-${project.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Globe className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{project.businessName}</p>
                      <p className="text-xs text-muted-foreground">
                        {project.user
                          ? `${project.user.firstName || ""} ${project.user.lastName || ""} (${project.user.email})`
                          : "Unknown user"
                        }
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary">{project.industry}</Badge>
                    <Badge variant={project.status === "published" ? "default" : "outline"}>
                      {project.status}
                    </Badge>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {project.updatedAt ? new Date(project.updatedAt).toLocaleDateString() : ""}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/website-builder/${project.id}`)}
                      data-testid={`admin-view-${project.id}`}
                    >
                      <Edit3 className="h-3 w-3 mr-1" />
                      View
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">No projects yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            All Organizations
          </CardTitle>
          <CardDescription>View all tenant organizations on the platform.</CardDescription>
        </CardHeader>
        <CardContent>
          {orgsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}
            </div>
          ) : organizations && organizations.length > 0 ? (
            <div className="space-y-3">
              {organizations.map(org => (
                <div
                  key={org.id}
                  className="flex items-center justify-between gap-4 p-4 border rounded-lg flex-wrap"
                  data-testid={`admin-org-${org.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Building2 className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{org.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Owner: {org.ownerName} | Slug: {org.slug}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary">
                      <Users className="h-3 w-3 mr-1" />
                      {org.memberCount} member{org.memberCount !== 1 ? "s" : ""}
                    </Badge>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {org.createdAt ? new Date(org.createdAt).toLocaleDateString() : ""}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">No organizations yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
