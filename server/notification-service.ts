import { storage } from "./storage";
import type { InsertNotification, NotificationType } from "@shared/schema";

export async function createNotification(params: {
  orgId?: string | null;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await storage.createNotification({
      orgId: params.orgId || null,
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link || null,
      read: false,
      metadata: params.metadata || null,
    });
  } catch (error) {
    console.error("Failed to create notification:", error);
  }
}

export async function notifyOrgMembers(params: {
  orgId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  excludeUserId?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    const members = await storage.getOrgMembers(params.orgId);
    for (const member of members) {
      if (member.userId === params.excludeUserId) continue;
      await createNotification({
        orgId: params.orgId,
        userId: member.userId,
        type: params.type,
        title: params.title,
        message: params.message,
        link: params.link,
        metadata: params.metadata,
      });
    }
  } catch (error) {
    console.error("Failed to notify org members:", error);
  }
}
