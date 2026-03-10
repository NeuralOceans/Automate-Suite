import { storage } from "./storage";
import { createNotification, notifyOrgMembers } from "./notification-service";
import type { PlanLimits, UsageActionType } from "@shared/schema";

const PLAN_LIMITS: Record<string, PlanLimits> = {
  basic: {
    ai_generation: 50,
    website_build: 3,
    chatbot_conversation: 200,
    email_send: 500,
    lead_capture: 100,
    review_request: 50,
    social_media_post: 30,
    content_creation: 20,
    api_call: 1000,
  },
  growth: {
    ai_generation: 500,
    website_build: 15,
    chatbot_conversation: 2000,
    email_send: 5000,
    lead_capture: 1000,
    review_request: 500,
    social_media_post: 300,
    content_creation: 200,
    api_call: 10000,
  },
  enterprise: {
    ai_generation: -1,
    website_build: -1,
    chatbot_conversation: -1,
    email_send: -1,
    lead_capture: -1,
    review_request: -1,
    social_media_post: -1,
    content_creation: -1,
    api_call: -1,
  },
};

export function getPlanLimits(plan: string): PlanLimits {
  return PLAN_LIMITS[plan] || PLAN_LIMITS.basic;
}

export async function trackUsage(params: {
  orgId: string;
  userId: string;
  actionType: UsageActionType;
  productSlug?: string;
  quantity?: number;
  metadata?: Record<string, unknown>;
}): Promise<{ allowed: boolean; current: number; limit: number }> {
  const org = await storage.getOrganization(params.orgId);
  const plan = org?.plan || "basic";
  const limits = getPlanLimits(plan);
  const limit = limits[params.actionType as keyof PlanLimits] ?? -1;

  if (limit !== -1) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const summary = await storage.getUsageSummary(params.orgId, startOfMonth);
    const currentUsage = summary.find(s => s.actionType === params.actionType);
    const current = currentUsage?.total ?? 0;

    if (current >= limit) {
      const owners = (await storage.getOrgMembers(params.orgId)).filter(m => m.role === "owner");
      for (const owner of owners) {
        await createNotification({
          orgId: params.orgId,
          userId: owner.userId,
          type: "usage_limit",
          title: "Usage Limit Reached",
          message: `Your ${params.actionType.replace(/_/g, " ")} usage has reached the ${plan} plan limit of ${limit}. Upgrade your plan for more capacity.`,
          link: "/usage",
        });
      }
      return { allowed: false, current, limit };
    }

    if (current >= limit * 0.8 && current < limit * 0.8 + (params.quantity || 1)) {
      const owners = (await storage.getOrgMembers(params.orgId)).filter(m => m.role === "owner");
      for (const owner of owners) {
        await createNotification({
          orgId: params.orgId,
          userId: owner.userId,
          type: "usage_warning",
          title: "Usage Warning",
          message: `You've used ${Math.round((current / limit) * 100)}% of your ${params.actionType.replace(/_/g, " ")} allowance for this month.`,
          link: "/usage",
        });
      }
    }
  }

  await storage.createUsageRecord({
    orgId: params.orgId,
    userId: params.userId,
    actionType: params.actionType,
    productSlug: params.productSlug || null,
    quantity: params.quantity || 1,
    metadata: params.metadata || null,
  });

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const summaryAfter = await storage.getUsageSummary(params.orgId, startOfMonth);
  const currentAfter = summaryAfter.find(s => s.actionType === params.actionType)?.total ?? 0;

  return { allowed: true, current: currentAfter, limit };
}

export async function getUsageDashboard(orgId: string): Promise<{
  plan: string;
  limits: PlanLimits;
  usage: Record<string, { current: number; limit: number; percentage: number }>;
}> {
  const org = await storage.getOrganization(orgId);
  const plan = org?.plan || "basic";
  const limits = getPlanLimits(plan);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const summary = await storage.getUsageSummary(orgId, startOfMonth);

  const usage: Record<string, { current: number; limit: number; percentage: number }> = {};
  for (const [key, limit] of Object.entries(limits)) {
    const current = summary.find(s => s.actionType === key)?.total ?? 0;
    usage[key] = {
      current,
      limit: limit === -1 ? Infinity : limit,
      percentage: limit === -1 ? 0 : Math.round((current / limit) * 100),
    };
  }

  return { plan, limits, usage };
}
