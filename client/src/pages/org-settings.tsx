import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useOrg } from "@/hooks/use-org";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Building2, UserPlus, Trash2, Shield, Crown, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface OrgMember {
  id: string;
  orgId: string;
  userId: string;
  role: string;
  user: { id: string; displayName: string; email: string | null; profileImageUrl: string | null } | null;
}

interface OrgInvite {
  id: string;
  orgId: string;
  email: string;
  role: string;
  status: string;
}

export default function OrgSettingsPage() {
  const { currentOrg, orgs } = useOrg();
  const { toast } = useToast();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [inviteOpen, setInviteOpen] = useState(false);

  const orgId = currentOrg?.id;
  const currentUserRole = currentOrg?.role;
  const isOwner = currentUserRole === "owner";
  const isAdmin = isOwner || currentUserRole === "admin";

  const { data: members = [], isLoading: membersLoading } = useQuery<OrgMember[]>({
    queryKey: ["/api/orgs", orgId, "members"],
    enabled: !!orgId,
  });

  const { data: invites = [], isLoading: invitesLoading } = useQuery<OrgInvite[]>({
    queryKey: ["/api/orgs", orgId, "invites"],
    enabled: !!orgId && isAdmin,
  });

  const inviteMember = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/orgs/${orgId}/invites`, {
        email: inviteEmail,
        role: inviteRole,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Invite sent successfully" });
      setInviteEmail("");
      setInviteOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/orgs", orgId, "invites"] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to send invite", description: error.message, variant: "destructive" });
    },
  });

  const updateMemberRole = useMutation({
    mutationFn: async ({ memberId, role }: { memberId: string; role: string }) => {
      const res = await apiRequest("PATCH", `/api/orgs/${orgId}/members/${memberId}`, { role });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Role updated" });
      queryClient.invalidateQueries({ queryKey: ["/api/orgs", orgId, "members"] });
    },
  });

  const removeMember = useMutation({
    mutationFn: async (memberId: string) => {
      await apiRequest("DELETE", `/api/orgs/${orgId}/members/${memberId}`);
    },
    onSuccess: () => {
      toast({ title: "Member removed" });
      queryClient.invalidateQueries({ queryKey: ["/api/orgs", orgId, "members"] });
    },
  });

  const deleteInvite = useMutation({
    mutationFn: async (inviteId: string) => {
      await apiRequest("DELETE", `/api/orgs/${orgId}/invites/${inviteId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orgs", orgId, "invites"] });
    },
  });

  if (!currentOrg) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        No organization selected. Please create or join an organization.
      </div>
    );
  }

  const roleIcon = (role: string) => {
    if (role === "owner") return <Crown className="h-3 w-3" />;
    if (role === "admin") return <Shield className="h-3 w-3" />;
    return <Users className="h-3 w-3" />;
  };

  const roleBadgeVariant = (role: string) => {
    if (role === "owner") return "default" as const;
    if (role === "admin") return "secondary" as const;
    return "outline" as const;
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-org-settings-title">Organization Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your organization, members, and permissions</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            General
          </CardTitle>
          <CardDescription>Basic information about your organization</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="text-muted-foreground text-xs">Name</Label>
            <p className="font-medium" data-testid="text-org-name">{currentOrg.name}</p>
          </div>
          <div>
            <Label className="text-muted-foreground text-xs">Slug</Label>
            <p className="text-sm text-muted-foreground" data-testid="text-org-slug">{currentOrg.slug}</p>
          </div>
          <div>
            <Label className="text-muted-foreground text-xs">Your Role</Label>
            <div className="mt-1">
              <Badge variant={roleBadgeVariant(currentUserRole || "member")}>
                {roleIcon(currentUserRole || "member")}
                <span className="ml-1 capitalize">{currentUserRole}</span>
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Members</CardTitle>
            <CardDescription>{members.length} member{members.length !== 1 ? "s" : ""}</CardDescription>
          </div>
          {isAdmin && (
            <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
              <DialogTrigger asChild>
                <Button size="sm" data-testid="button-invite-member">
                  <UserPlus className="h-4 w-4 mr-1" />
                  Invite
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Invite Team Member</DialogTitle>
                  <DialogDescription>Send an invitation to join your organization</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="invite-email">Email Address</Label>
                    <Input
                      id="invite-email"
                      type="email"
                      placeholder="colleague@example.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      data-testid="input-invite-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select value={inviteRole} onValueChange={setInviteRole}>
                      <SelectTrigger data-testid="select-invite-role">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="member">Member</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => inviteMember.mutate()}
                    disabled={!inviteEmail.trim() || inviteMember.isPending}
                    data-testid="button-send-invite"
                  >
                    {inviteMember.isPending ? "Sending..." : "Send Invite"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>
        <CardContent>
          {membersLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-3 p-3 rounded-md border"
                  data-testid={`member-row-${member.userId}`}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs">
                      {member.user?.displayName?.[0]?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {member.user?.displayName || "Unknown User"}
                    </p>
                  </div>
                  <Badge variant={roleBadgeVariant(member.role)} className="shrink-0">
                    {roleIcon(member.role)}
                    <span className="ml-1 capitalize">{member.role}</span>
                  </Badge>
                  {isAdmin && member.role !== "owner" && (
                    <div className="flex items-center gap-1">
                      <Select
                        value={member.role}
                        onValueChange={(role) => updateMemberRole.mutate({ memberId: member.id, role })}
                      >
                        <SelectTrigger className="w-24 h-8" data-testid={`select-role-${member.userId}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="member">Member</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="icon" variant="ghost" data-testid={`button-remove-member-${member.userId}`}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remove Member</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to remove {member.user?.displayName || "this member"} from the organization?
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => removeMember.mutate(member.id)}>
                              Remove
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Invites</CardTitle>
            <CardDescription>
              {invites.filter(i => i.status === "pending").length} pending invitation{invites.filter(i => i.status === "pending").length !== 1 ? "s" : ""}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {invitesLoading ? (
              <Skeleton className="h-12 w-full" />
            ) : invites.filter(i => i.status === "pending").length === 0 ? (
              <p className="text-sm text-muted-foreground">No pending invitations</p>
            ) : (
              <div className="space-y-2">
                {invites.filter(i => i.status === "pending").map((invite) => (
                  <div key={invite.id} className="flex items-center gap-3 p-3 rounded-md border">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{invite.email}</p>
                      <p className="text-xs text-muted-foreground capitalize">Invited as {invite.role}</p>
                    </div>
                    <Badge variant="outline" className="shrink-0">Pending</Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteInvite.mutate(invite.id)}
                      data-testid={`button-cancel-invite-${invite.id}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
