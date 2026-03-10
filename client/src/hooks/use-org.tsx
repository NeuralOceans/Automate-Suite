import { createContext, useContext, useCallback, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";

interface Organization {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  role: string;
  createdAt: string;
}

interface OrgContextType {
  orgs: Organization[];
  currentOrg: Organization | null;
  isLoading: boolean;
  switchOrg: (orgId: string) => void;
  createOrg: {
    mutate: (data: { name: string; slug: string }) => void;
    isPending: boolean;
  };
}

const OrgContext = createContext<OrgContextType | null>(null);

export function OrgProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();

  const { data: orgs = [], isLoading: orgsLoading } = useQuery<Organization[]>({
    queryKey: ["/api/orgs"],
    enabled: isAuthenticated,
  });

  const ensureDefaultOrg = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/orgs/ensure-default");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orgs"] });
    },
  });

  const createOrg = useMutation({
    mutationFn: async (data: { name: string; slug: string }) => {
      const res = await apiRequest("POST", "/api/orgs", data);
      return res.json();
    },
    onSuccess: (newOrg: Organization) => {
      queryClient.invalidateQueries({ queryKey: ["/api/orgs"] });
      localStorage.setItem("agentive-current-org", newOrg.id);
    },
  });

  useEffect(() => {
    if (isAuthenticated && !orgsLoading && orgs.length === 0) {
      ensureDefaultOrg.mutate();
    }
  }, [isAuthenticated, orgsLoading, orgs.length]);

  const storedOrgId = typeof window !== "undefined" ? localStorage.getItem("agentive-current-org") : null;
  const currentOrg = orgs.find(o => o.id === storedOrgId) || orgs[0] || null;

  const switchOrg = useCallback((orgId: string) => {
    localStorage.setItem("agentive-current-org", orgId);
    queryClient.invalidateQueries();
  }, []);

  return (
    <OrgContext.Provider value={{ orgs, currentOrg, isLoading: orgsLoading, switchOrg, createOrg }}>
      {children}
    </OrgContext.Provider>
  );
}

export function useOrg() {
  const ctx = useContext(OrgContext);
  if (!ctx) throw new Error("useOrg must be used within OrgProvider");
  return ctx;
}
