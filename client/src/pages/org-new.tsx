import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOrg } from "@/hooks/use-org";
import { useToast } from "@/hooks/use-toast";
import { Building2 } from "lucide-react";

export default function CreateOrganizationPage() {
  const [, navigate] = useLocation();
  const { createOrg } = useOrg();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  function handleNameChange(value: string) {
    setName(value);
    const autoSlug = value
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 50);
    setSlug(autoSlug);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;
    createOrg.mutate({ name: name.trim(), slug: slug.trim() });
    toast({ title: "Organization created successfully" });
    navigate("/dashboard");
  }

  return (
    <div className="flex items-center justify-center min-h-[80vh] p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto p-3 bg-primary/10 rounded-lg w-fit mb-2">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <CardTitle>Create Organization</CardTitle>
          <CardDescription>
            Set up a new organization to manage your team and projects
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="org-name">Organization Name</Label>
              <Input
                id="org-name"
                placeholder="My Company"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                data-testid="input-org-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="org-slug">URL Slug</Label>
              <Input
                id="org-slug"
                placeholder="my-company"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                data-testid="input-org-slug"
              />
              <p className="text-xs text-muted-foreground">
                Only lowercase letters, numbers, and hyphens
              </p>
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={createOrg.isPending || !name.trim() || !slug.trim()}
              data-testid="button-create-org-submit"
            >
              {createOrg.isPending ? "Creating..." : "Create Organization"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
