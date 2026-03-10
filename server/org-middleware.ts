import type { Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import type { OrgRole } from "@shared/schema";

export interface OrgRequest extends Request {
  user?: any;
  orgId?: string;
  orgRole?: OrgRole;
}

export async function resolveOrg(req: OrgRequest, res: Response, next: NextFunction) {
  if (!req.user?.claims?.sub) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  const userId = req.user.claims.sub;

  const orgIdFromHeader = req.headers["x-org-id"] as string | undefined;
  const orgIdFromQuery = req.query.orgId as string | undefined;
  const orgId = orgIdFromHeader || orgIdFromQuery;

  if (orgId) {
    const member = await storage.getOrgMember(orgId, userId);
    if (!member) {
      return res.status(403).json({ message: "You do not have access to this organization" });
    }
    req.orgId = orgId;
    req.orgRole = member.role as OrgRole;
    return next();
  }

  const memberships = await storage.getUserOrgs(userId);
  if (memberships.length === 0) {
    req.orgId = undefined;
    req.orgRole = undefined;
    return next();
  }

  req.orgId = memberships[0].orgId;
  req.orgRole = memberships[0].role as OrgRole;
  next();
}

export function requireOrg(req: OrgRequest, res: Response, next: NextFunction) {
  if (!req.orgId) {
    return res.status(400).json({ message: "No organization selected. Please create or join an organization." });
  }
  next();
}

export function requireOrgRole(...roles: OrgRole[]) {
  return (req: OrgRequest, res: Response, next: NextFunction) => {
    if (!req.orgId || !req.orgRole) {
      return res.status(400).json({ message: "No organization selected" });
    }
    if (!roles.includes(req.orgRole)) {
      return res.status(403).json({ message: "Insufficient permissions for this action" });
    }
    next();
  };
}
