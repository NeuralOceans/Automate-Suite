import { 
  organizations,
  orgMembers,
  orgInvites,
  users,
  type User,
  type Organization,
  type InsertOrganization,
  type OrgMember,
  type InsertOrgMember,
  type OrgInvite,
  type InsertOrgInvite,
  products, 
  productPricing,
  subscriptions, 
  supportCases, 
  chatMessages, 
  automationResults,
  websiteProjects,
  websiteVersions,
  chatbotConfigs,
  chatbotTrainingData,
  chatbotConversations,
  chatbotMessages,
  leads,
  analyticsEvents,
  bookingAvailability,
  appointments,
  emailSequences,
  emailSteps,
  emailSends,
  reviewTemplates,
  reviewRequests,
  type Product, 
  type InsertProduct,
  type ProductPricing,
  type InsertProductPricing,
  type Subscription, 
  type InsertSubscription,
  type SupportCase,
  type InsertSupportCase,
  type ChatMessage,
  type InsertChatMessage,
  type AutomationResult,
  type InsertAutomationResult,
  type WebsiteProject,
  type InsertWebsiteProject,
  type WebsiteVersion,
  type InsertWebsiteVersion,
  type ChatbotConfig,
  type InsertChatbotConfig,
  type ChatbotTrainingData as ChatbotTrainingDataType,
  type InsertChatbotTrainingData,
  type ChatbotConversation,
  type InsertChatbotConversation,
  type ChatbotMessage as ChatbotMessageType,
  type InsertChatbotMessage,
  type Lead,
  type InsertLead,
  type AnalyticsEvent,
  type InsertAnalyticsEvent,
  type BookingAvailability,
  type InsertBookingAvailability,
  type Appointment,
  type InsertAppointment,
  type EmailSequence,
  type InsertEmailSequence,
  type EmailStep,
  type InsertEmailStep,
  type EmailSend,
  type InsertEmailSend,
  type ReviewTemplate,
  type InsertReviewTemplate,
  type ReviewRequest,
  type InsertReviewRequest,
  notifications,
  type Notification,
  type InsertNotification,
  usageRecords,
  type UsageRecord,
  type InsertUsageRecord,
  contentCalendarItems,
  type ContentCalendarItem,
  type InsertContentCalendarItem,
  customDomains,
  type CustomDomain,
  type InsertCustomDomain,
  websiteForms,
  websiteFormSubmissions,
  type WebsiteForm,
  type InsertWebsiteForm,
  type WebsiteFormSubmission,
  type InsertWebsiteFormSubmission,
  mediaAssets,
  type MediaAsset,
  type InsertMediaAsset,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, gte, lte, sql, count, sum } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;

  // Products
  getProducts(): Promise<Product[]>;
  getProductById(id: string): Promise<Product | undefined>;
  getProductBySlug(slug: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  
  // Product Pricing
  getProductPricing(productId: string): Promise<ProductPricing[]>;
  createProductPricing(pricing: InsertProductPricing): Promise<ProductPricing>;
  
  // Subscriptions
  getSubscriptionsByUserId(userId: string): Promise<Subscription[]>;
  getSubscription(userId: string, productId: string): Promise<Subscription | undefined>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(id: string, updates: Partial<Subscription>): Promise<Subscription>;
  
  // Support Cases
  getSupportCasesByUserId(userId: string): Promise<SupportCase[]>;
  getSupportCase(id: string): Promise<SupportCase | undefined>;
  createSupportCase(supportCase: InsertSupportCase): Promise<SupportCase>;
  updateSupportCase(id: string, updates: Partial<SupportCase>): Promise<SupportCase>;
  
  // Chat Messages
  getChatMessagesByUserId(userId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  
  // Automation Results
  getAutomationResultsByUserId(userId: string, productId?: string): Promise<AutomationResult[]>;
  createAutomationResult(result: InsertAutomationResult): Promise<AutomationResult>;
  updateAutomationResult(id: string, updates: Partial<AutomationResult>): Promise<AutomationResult>;

  // Website Projects
  getWebsiteProjectsByUserId(userId: string): Promise<WebsiteProject[]>;
  getWebsiteProject(id: string): Promise<WebsiteProject | undefined>;
  getAllWebsiteProjects(): Promise<WebsiteProject[]>;
  createWebsiteProject(project: InsertWebsiteProject): Promise<WebsiteProject>;
  updateWebsiteProject(id: string, updates: Partial<WebsiteProject>): Promise<WebsiteProject>;
  deleteWebsiteProject(id: string): Promise<void>;

  // Website Versions
  getWebsiteVersions(projectId: string): Promise<WebsiteVersion[]>;
  createWebsiteVersion(version: InsertWebsiteVersion): Promise<WebsiteVersion>;

  // Chatbot Configs
  getChatbotConfigByProjectId(projectId: string): Promise<ChatbotConfig | undefined>;
  getChatbotConfig(id: string): Promise<ChatbotConfig | undefined>;
  createChatbotConfig(config: InsertChatbotConfig): Promise<ChatbotConfig>;
  updateChatbotConfig(id: string, updates: Partial<ChatbotConfig>): Promise<ChatbotConfig>;
  deleteChatbotConfig(id: string): Promise<void>;

  // Chatbot Training Data
  getChatbotTrainingData(chatbotId: string): Promise<ChatbotTrainingDataType[]>;
  getChatbotTrainingDataById(id: string): Promise<ChatbotTrainingDataType | undefined>;
  createChatbotTrainingData(data: InsertChatbotTrainingData): Promise<ChatbotTrainingDataType>;
  updateChatbotTrainingData(id: string, updates: Partial<ChatbotTrainingDataType>): Promise<ChatbotTrainingDataType>;
  deleteChatbotTrainingData(id: string): Promise<void>;

  // Chatbot Conversations
  getChatbotConversations(chatbotId: string): Promise<ChatbotConversation[]>;
  getChatbotConversation(id: string): Promise<ChatbotConversation | undefined>;
  createChatbotConversation(conversation: InsertChatbotConversation): Promise<ChatbotConversation>;
  updateChatbotConversation(id: string, updates: Partial<ChatbotConversation>): Promise<ChatbotConversation>;

  // Chatbot Messages
  getChatbotMessages(conversationId: string): Promise<ChatbotMessageType[]>;
  createChatbotMessage(message: InsertChatbotMessage): Promise<ChatbotMessageType>;

  // Leads
  getLeadsByUserId(userId: string): Promise<Lead[]>;
  getLeadsByProjectId(projectId: string): Promise<Lead[]>;
  getLead(id: string): Promise<Lead | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: string, updates: Partial<Lead>): Promise<Lead>;
  deleteLead(id: string): Promise<void>;

  // Analytics Events
  createAnalyticsEvent(event: InsertAnalyticsEvent): Promise<AnalyticsEvent>;
  getAnalyticsEvents(projectId: string, startDate?: Date, endDate?: Date): Promise<AnalyticsEvent[]>;
  getAnalyticsSummary(projectId: string, startDate?: Date, endDate?: Date): Promise<{ eventType: string; count: number }[]>;

  // Booking Availability
  getBookingAvailability(projectId: string): Promise<BookingAvailability[]>;
  getBookingAvailabilityById(id: string): Promise<BookingAvailability | undefined>;
  createBookingAvailability(availability: InsertBookingAvailability): Promise<BookingAvailability>;
  updateBookingAvailability(id: string, updates: Partial<BookingAvailability>): Promise<BookingAvailability>;
  deleteBookingAvailability(id: string): Promise<void>;

  // Appointments
  getAppointmentsByUserId(userId: string): Promise<Appointment[]>;
  getAppointmentsByProjectId(projectId: string): Promise<Appointment[]>;
  getAppointment(id: string): Promise<Appointment | undefined>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, updates: Partial<Appointment>): Promise<Appointment>;
  deleteAppointment(id: string): Promise<void>;

  // Email Sequences
  getEmailSequencesByUserId(userId: string): Promise<EmailSequence[]>;
  getEmailSequencesByProjectId(projectId: string): Promise<EmailSequence[]>;
  getEmailSequence(id: string): Promise<EmailSequence | undefined>;
  createEmailSequence(sequence: InsertEmailSequence): Promise<EmailSequence>;
  updateEmailSequence(id: string, updates: Partial<EmailSequence>): Promise<EmailSequence>;
  deleteEmailSequence(id: string): Promise<void>;

  // Email Steps
  getEmailSteps(sequenceId: string): Promise<EmailStep[]>;
  getEmailStep(id: string): Promise<EmailStep | undefined>;
  createEmailStep(step: InsertEmailStep): Promise<EmailStep>;
  updateEmailStep(id: string, updates: Partial<EmailStep>): Promise<EmailStep>;
  deleteEmailStep(id: string): Promise<void>;

  // Email Sends
  getEmailSends(stepId: string): Promise<EmailSend[]>;
  getEmailSendsBySequence(sequenceId: string): Promise<EmailSend[]>;
  createEmailSend(send: InsertEmailSend): Promise<EmailSend>;
  updateEmailSend(id: string, updates: Partial<EmailSend>): Promise<EmailSend>;

  // Review Templates
  getReviewTemplatesByUserId(userId: string): Promise<ReviewTemplate[]>;
  getReviewTemplatesByProjectId(projectId: string): Promise<ReviewTemplate[]>;
  getReviewTemplate(id: string): Promise<ReviewTemplate | undefined>;
  createReviewTemplate(template: InsertReviewTemplate): Promise<ReviewTemplate>;
  updateReviewTemplate(id: string, updates: Partial<ReviewTemplate>): Promise<ReviewTemplate>;
  deleteReviewTemplate(id: string): Promise<void>;

  // Review Requests
  getReviewRequests(templateId: string): Promise<ReviewRequest[]>;
  getReviewRequestsByUserId(userId: string): Promise<ReviewRequest[]>;
  getReviewRequest(id: string): Promise<ReviewRequest | undefined>;
  createReviewRequest(request: InsertReviewRequest): Promise<ReviewRequest>;
  updateReviewRequest(id: string, updates: Partial<ReviewRequest>): Promise<ReviewRequest>;
  deleteReviewRequest(id: string): Promise<void>;

  // Organizations
  createOrganization(org: InsertOrganization): Promise<Organization>;
  getOrganization(id: string): Promise<Organization | undefined>;
  getOrganizationBySlug(slug: string): Promise<Organization | undefined>;
  updateOrganization(id: string, updates: Partial<Organization>): Promise<Organization>;
  deleteOrganization(id: string): Promise<void>;
  getAllOrganizations(): Promise<Organization[]>;

  // Org Members
  getOrgMembers(orgId: string): Promise<OrgMember[]>;
  getOrgMember(orgId: string, userId: string): Promise<OrgMember | undefined>;
  getUserOrgs(userId: string): Promise<OrgMember[]>;
  createOrgMember(member: InsertOrgMember): Promise<OrgMember>;
  updateOrgMember(id: string, updates: Partial<OrgMember>): Promise<OrgMember>;
  deleteOrgMember(id: string): Promise<void>;

  // Org Invites
  getOrgInvites(orgId: string): Promise<OrgInvite[]>;
  getOrgInviteByEmail(orgId: string, email: string): Promise<OrgInvite | undefined>;
  createOrgInvite(invite: InsertOrgInvite): Promise<OrgInvite>;
  updateOrgInvite(id: string, updates: Partial<OrgInvite>): Promise<OrgInvite>;
  deleteOrgInvite(id: string): Promise<void>;
  getPendingInvitesForEmail(email: string): Promise<OrgInvite[]>;

  // Org-scoped data queries
  getWebsiteProjectsByOrgId(orgId: string): Promise<WebsiteProject[]>;
  getSubscriptionsByOrgId(orgId: string): Promise<Subscription[]>;
  getLeadsByOrgId(orgId: string): Promise<Lead[]>;
  getSupportCasesByOrgId(orgId: string): Promise<SupportCase[]>;
  getAutomationResultsByOrgId(orgId: string, productId?: string): Promise<AutomationResult[]>;
  getChatbotConfigsByOrgId(orgId: string): Promise<ChatbotConfig[]>;
  getEmailSequencesByOrgId(orgId: string): Promise<EmailSequence[]>;
  getReviewTemplatesByOrgId(orgId: string): Promise<ReviewTemplate[]>;
  getReviewRequestsByOrgId(orgId: string): Promise<ReviewRequest[]>;
  getAppointmentsByOrgId(orgId: string): Promise<Appointment[]>;

  // Notifications
  getNotification(id: string): Promise<Notification | undefined>;
  getNotificationsByUserId(userId: string, orgId?: string): Promise<Notification[]>;
  getUnreadNotificationCount(userId: string, orgId?: string): Promise<number>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationRead(id: string): Promise<Notification>;
  markAllNotificationsRead(userId: string, orgId?: string): Promise<void>;
  deleteNotification(id: string): Promise<void>;

  // Usage Records
  createUsageRecord(record: InsertUsageRecord): Promise<UsageRecord>;
  getUsageByOrgId(orgId: string, startDate?: Date, endDate?: Date): Promise<UsageRecord[]>;
  getUsageSummary(orgId: string, startDate?: Date, endDate?: Date): Promise<{ actionType: string; total: number }[]>;

  // Content Calendar
  getContentCalendarItems(orgId: string, startDate?: string, endDate?: string): Promise<ContentCalendarItem[]>;
  getContentCalendarItem(id: string): Promise<ContentCalendarItem | undefined>;
  createContentCalendarItem(item: InsertContentCalendarItem): Promise<ContentCalendarItem>;
  updateContentCalendarItem(id: string, updates: Partial<ContentCalendarItem>): Promise<ContentCalendarItem>;
  deleteContentCalendarItem(id: string): Promise<void>;

  // Custom Domains
  getCustomDomainsByOrgId(orgId: string): Promise<CustomDomain[]>;
  getCustomDomainsByProjectId(projectId: string): Promise<CustomDomain[]>;
  getCustomDomain(id: string): Promise<CustomDomain | undefined>;
  getCustomDomainByDomain(domain: string): Promise<CustomDomain | undefined>;
  createCustomDomain(domain: InsertCustomDomain): Promise<CustomDomain>;
  updateCustomDomain(id: string, updates: Partial<CustomDomain>): Promise<CustomDomain>;
  deleteCustomDomain(id: string): Promise<void>;

  // Website Forms
  getWebsiteFormsByProjectId(projectId: string): Promise<WebsiteForm[]>;
  getWebsiteForm(id: string): Promise<WebsiteForm | undefined>;
  createWebsiteForm(form: InsertWebsiteForm): Promise<WebsiteForm>;
  updateWebsiteForm(id: string, updates: Partial<WebsiteForm>): Promise<WebsiteForm>;
  deleteWebsiteForm(id: string): Promise<void>;

  // Website Form Submissions
  getFormSubmissions(formId: string): Promise<WebsiteFormSubmission[]>;
  getFormSubmissionsByProjectId(projectId: string): Promise<WebsiteFormSubmission[]>;
  createFormSubmission(submission: InsertWebsiteFormSubmission): Promise<WebsiteFormSubmission>;
  deleteFormSubmission(id: string): Promise<void>;

  // Media Assets
  getMediaAssetsByProjectId(projectId: string): Promise<MediaAsset[]>;
  getMediaAsset(id: string): Promise<MediaAsset | undefined>;
  createMediaAsset(asset: InsertMediaAsset): Promise<MediaAsset>;
  updateMediaAsset(id: string, updates: Partial<MediaAsset>): Promise<MediaAsset>;
  deleteMediaAsset(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products);
  }

  async getProductById(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.slug, slug));
    return product;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  // Product Pricing
  async getProductPricing(productId: string): Promise<ProductPricing[]> {
    return await db.select().from(productPricing).where(eq(productPricing.productId, productId));
  }

  async createProductPricing(pricing: InsertProductPricing): Promise<ProductPricing> {
    const [newPricing] = await db.insert(productPricing).values(pricing).returning();
    return newPricing;
  }

  // Subscriptions
  async getSubscriptionsByUserId(userId: string): Promise<Subscription[]> {
    return await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
  }

  async getSubscription(userId: string, productId: string): Promise<Subscription | undefined> {
    const [sub] = await db.select().from(subscriptions).where(
      and(eq(subscriptions.userId, userId), eq(subscriptions.productId, productId))
    );
    return sub;
  }

  async createSubscription(subscription: InsertSubscription): Promise<Subscription> {
    const [newSub] = await db.insert(subscriptions).values(subscription).returning();
    return newSub;
  }

  async updateSubscription(id: string, updates: Partial<Subscription>): Promise<Subscription> {
    const [updated] = await db.update(subscriptions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(subscriptions.id, id))
      .returning();
    return updated;
  }

  // Support Cases
  async getSupportCasesByUserId(userId: string): Promise<SupportCase[]> {
    return await db.select().from(supportCases)
      .where(eq(supportCases.userId, userId))
      .orderBy(desc(supportCases.createdAt));
  }

  async getSupportCase(id: string): Promise<SupportCase | undefined> {
    const [supportCase] = await db.select().from(supportCases).where(eq(supportCases.id, id));
    return supportCase;
  }

  async createSupportCase(supportCase: InsertSupportCase): Promise<SupportCase> {
    const [newCase] = await db.insert(supportCases).values(supportCase).returning();
    return newCase;
  }

  async updateSupportCase(id: string, updates: Partial<SupportCase>): Promise<SupportCase> {
    const [updated] = await db.update(supportCases)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(supportCases.id, id))
      .returning();
    return updated;
  }

  // Chat Messages
  async getChatMessagesByUserId(userId: string): Promise<ChatMessage[]> {
    return await db.select().from(chatMessages)
      .where(eq(chatMessages.userId, userId))
      .orderBy(desc(chatMessages.createdAt));
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [newMessage] = await db.insert(chatMessages).values(message).returning();
    return newMessage;
  }

  // Automation Results
  async getAutomationResultsByUserId(userId: string, productId?: string): Promise<AutomationResult[]> {
    if (productId) {
      return await db.select().from(automationResults)
        .where(and(eq(automationResults.userId, userId), eq(automationResults.productId, productId)))
        .orderBy(desc(automationResults.createdAt));
    }
    return await db.select().from(automationResults)
      .where(eq(automationResults.userId, userId))
      .orderBy(desc(automationResults.createdAt));
  }

  async createAutomationResult(result: InsertAutomationResult): Promise<AutomationResult> {
    const [newResult] = await db.insert(automationResults).values(result).returning();
    return newResult;
  }

  async updateAutomationResult(id: string, updates: Partial<AutomationResult>): Promise<AutomationResult> {
    const [updated] = await db.update(automationResults)
      .set(updates)
      .where(eq(automationResults.id, id))
      .returning();
    return updated;
  }

  // Website Projects
  async getWebsiteProjectsByUserId(userId: string): Promise<WebsiteProject[]> {
    return await db.select().from(websiteProjects)
      .where(eq(websiteProjects.userId, userId))
      .orderBy(desc(websiteProjects.updatedAt));
  }

  async getWebsiteProject(id: string): Promise<WebsiteProject | undefined> {
    const [project] = await db.select().from(websiteProjects).where(eq(websiteProjects.id, id));
    return project;
  }

  async getAllWebsiteProjects(): Promise<WebsiteProject[]> {
    return await db.select().from(websiteProjects).orderBy(desc(websiteProjects.updatedAt));
  }

  async createWebsiteProject(project: InsertWebsiteProject): Promise<WebsiteProject> {
    const [newProject] = await db.insert(websiteProjects).values(project).returning();
    return newProject;
  }

  async updateWebsiteProject(id: string, updates: Partial<WebsiteProject>): Promise<WebsiteProject> {
    const [updated] = await db.update(websiteProjects)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(websiteProjects.id, id))
      .returning();
    return updated;
  }

  async deleteWebsiteProject(id: string): Promise<void> {
    await db.delete(websiteProjects).where(eq(websiteProjects.id, id));
  }

  // Website Versions
  async getWebsiteVersions(projectId: string): Promise<WebsiteVersion[]> {
    return await db.select().from(websiteVersions)
      .where(eq(websiteVersions.projectId, projectId))
      .orderBy(desc(websiteVersions.versionNumber));
  }

  async createWebsiteVersion(version: InsertWebsiteVersion): Promise<WebsiteVersion> {
    const [newVersion] = await db.insert(websiteVersions).values(version).returning();
    return newVersion;
  }

  // Chatbot Configs
  async getChatbotConfigByProjectId(projectId: string): Promise<ChatbotConfig | undefined> {
    const [config] = await db.select().from(chatbotConfigs).where(eq(chatbotConfigs.projectId, projectId));
    return config;
  }

  async getChatbotConfig(id: string): Promise<ChatbotConfig | undefined> {
    const [config] = await db.select().from(chatbotConfigs).where(eq(chatbotConfigs.id, id));
    return config;
  }

  async createChatbotConfig(config: InsertChatbotConfig): Promise<ChatbotConfig> {
    const [newConfig] = await db.insert(chatbotConfigs).values(config).returning();
    return newConfig;
  }

  async updateChatbotConfig(id: string, updates: Partial<ChatbotConfig>): Promise<ChatbotConfig> {
    const [updated] = await db.update(chatbotConfigs)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(chatbotConfigs.id, id))
      .returning();
    return updated;
  }

  async deleteChatbotConfig(id: string): Promise<void> {
    await db.delete(chatbotConfigs).where(eq(chatbotConfigs.id, id));
  }

  // Chatbot Training Data
  async getChatbotTrainingData(chatbotId: string): Promise<ChatbotTrainingDataType[]> {
    return await db.select().from(chatbotTrainingData)
      .where(eq(chatbotTrainingData.chatbotId, chatbotId))
      .orderBy(desc(chatbotTrainingData.createdAt));
  }

  async getChatbotTrainingDataById(id: string): Promise<ChatbotTrainingDataType | undefined> {
    const [entry] = await db.select().from(chatbotTrainingData).where(eq(chatbotTrainingData.id, id));
    return entry;
  }

  async createChatbotTrainingData(data: InsertChatbotTrainingData): Promise<ChatbotTrainingDataType> {
    const [newData] = await db.insert(chatbotTrainingData).values(data).returning();
    return newData;
  }

  async updateChatbotTrainingData(id: string, updates: Partial<ChatbotTrainingDataType>): Promise<ChatbotTrainingDataType> {
    const [updated] = await db.update(chatbotTrainingData)
      .set(updates)
      .where(eq(chatbotTrainingData.id, id))
      .returning();
    return updated;
  }

  async deleteChatbotTrainingData(id: string): Promise<void> {
    await db.delete(chatbotTrainingData).where(eq(chatbotTrainingData.id, id));
  }

  // Chatbot Conversations
  async getChatbotConversations(chatbotId: string): Promise<ChatbotConversation[]> {
    return await db.select().from(chatbotConversations)
      .where(eq(chatbotConversations.chatbotId, chatbotId))
      .orderBy(desc(chatbotConversations.updatedAt));
  }

  async getChatbotConversation(id: string): Promise<ChatbotConversation | undefined> {
    const [conv] = await db.select().from(chatbotConversations).where(eq(chatbotConversations.id, id));
    return conv;
  }

  async createChatbotConversation(conversation: InsertChatbotConversation): Promise<ChatbotConversation> {
    const [newConv] = await db.insert(chatbotConversations).values(conversation).returning();
    return newConv;
  }

  async updateChatbotConversation(id: string, updates: Partial<ChatbotConversation>): Promise<ChatbotConversation> {
    const [updated] = await db.update(chatbotConversations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(chatbotConversations.id, id))
      .returning();
    return updated;
  }

  // Chatbot Messages
  async getChatbotMessages(conversationId: string): Promise<ChatbotMessageType[]> {
    return await db.select().from(chatbotMessages)
      .where(eq(chatbotMessages.conversationId, conversationId))
      .orderBy(chatbotMessages.createdAt);
  }

  async createChatbotMessage(message: InsertChatbotMessage): Promise<ChatbotMessageType> {
    const [newMsg] = await db.insert(chatbotMessages).values(message).returning();
    return newMsg;
  }

  // Leads
  async getLeadsByUserId(userId: string): Promise<Lead[]> {
    return await db.select().from(leads)
      .where(eq(leads.userId, userId))
      .orderBy(desc(leads.createdAt));
  }

  async getLeadsByProjectId(projectId: string): Promise<Lead[]> {
    return await db.select().from(leads)
      .where(eq(leads.projectId, projectId))
      .orderBy(desc(leads.createdAt));
  }

  async getLead(id: string): Promise<Lead | undefined> {
    const [lead] = await db.select().from(leads).where(eq(leads.id, id));
    return lead;
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    const [newLead] = await db.insert(leads).values(lead).returning();
    return newLead;
  }

  async updateLead(id: string, updates: Partial<Lead>): Promise<Lead> {
    const [updated] = await db.update(leads)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(leads.id, id))
      .returning();
    return updated;
  }

  async deleteLead(id: string): Promise<void> {
    await db.delete(leads).where(eq(leads.id, id));
  }

  // Analytics Events
  async createAnalyticsEvent(event: InsertAnalyticsEvent): Promise<AnalyticsEvent> {
    const [newEvent] = await db.insert(analyticsEvents).values(event).returning();
    return newEvent;
  }

  async getAnalyticsEvents(projectId: string, startDate?: Date, endDate?: Date): Promise<AnalyticsEvent[]> {
    const conditions = [eq(analyticsEvents.projectId, projectId)];
    if (startDate) conditions.push(gte(analyticsEvents.createdAt, startDate));
    if (endDate) conditions.push(lte(analyticsEvents.createdAt, endDate));
    return await db.select().from(analyticsEvents)
      .where(and(...conditions))
      .orderBy(desc(analyticsEvents.createdAt));
  }

  async getAnalyticsSummary(projectId: string, startDate?: Date, endDate?: Date): Promise<{ eventType: string; count: number }[]> {
    const conditions = [eq(analyticsEvents.projectId, projectId)];
    if (startDate) conditions.push(gte(analyticsEvents.createdAt, startDate));
    if (endDate) conditions.push(lte(analyticsEvents.createdAt, endDate));
    const results = await db.select({
      eventType: analyticsEvents.eventType,
      count: count(),
    }).from(analyticsEvents)
      .where(and(...conditions))
      .groupBy(analyticsEvents.eventType);
    return results.map(r => ({ eventType: r.eventType, count: Number(r.count) }));
  }

  // Booking Availability
  async getBookingAvailability(projectId: string): Promise<BookingAvailability[]> {
    return await db.select().from(bookingAvailability)
      .where(eq(bookingAvailability.projectId, projectId))
      .orderBy(bookingAvailability.dayOfWeek);
  }

  async getBookingAvailabilityById(id: string): Promise<BookingAvailability | undefined> {
    const [avail] = await db.select().from(bookingAvailability).where(eq(bookingAvailability.id, id));
    return avail;
  }

  async createBookingAvailability(availability: InsertBookingAvailability): Promise<BookingAvailability> {
    const [newAvail] = await db.insert(bookingAvailability).values(availability).returning();
    return newAvail;
  }

  async updateBookingAvailability(id: string, updates: Partial<BookingAvailability>): Promise<BookingAvailability> {
    const [updated] = await db.update(bookingAvailability)
      .set(updates)
      .where(eq(bookingAvailability.id, id))
      .returning();
    return updated;
  }

  async deleteBookingAvailability(id: string): Promise<void> {
    await db.delete(bookingAvailability).where(eq(bookingAvailability.id, id));
  }

  // Appointments
  async getAppointmentsByUserId(userId: string): Promise<Appointment[]> {
    return await db.select().from(appointments)
      .where(eq(appointments.userId, userId))
      .orderBy(desc(appointments.appointmentDate));
  }

  async getAppointmentsByProjectId(projectId: string): Promise<Appointment[]> {
    return await db.select().from(appointments)
      .where(eq(appointments.projectId, projectId))
      .orderBy(desc(appointments.appointmentDate));
  }

  async getAppointment(id: string): Promise<Appointment | undefined> {
    const [appt] = await db.select().from(appointments).where(eq(appointments.id, id));
    return appt;
  }

  async createAppointment(appointment: InsertAppointment): Promise<Appointment> {
    const [newAppt] = await db.insert(appointments).values(appointment).returning();
    return newAppt;
  }

  async updateAppointment(id: string, updates: Partial<Appointment>): Promise<Appointment> {
    const [updated] = await db.update(appointments)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(appointments.id, id))
      .returning();
    return updated;
  }

  async deleteAppointment(id: string): Promise<void> {
    await db.delete(appointments).where(eq(appointments.id, id));
  }

  // Email Sequences
  async getEmailSequencesByUserId(userId: string): Promise<EmailSequence[]> {
    return await db.select().from(emailSequences)
      .where(eq(emailSequences.userId, userId))
      .orderBy(desc(emailSequences.createdAt));
  }

  async getEmailSequencesByProjectId(projectId: string): Promise<EmailSequence[]> {
    return await db.select().from(emailSequences)
      .where(eq(emailSequences.projectId, projectId))
      .orderBy(desc(emailSequences.createdAt));
  }

  async getEmailSequence(id: string): Promise<EmailSequence | undefined> {
    const [seq] = await db.select().from(emailSequences).where(eq(emailSequences.id, id));
    return seq;
  }

  async createEmailSequence(sequence: InsertEmailSequence): Promise<EmailSequence> {
    const [newSeq] = await db.insert(emailSequences).values(sequence).returning();
    return newSeq;
  }

  async updateEmailSequence(id: string, updates: Partial<EmailSequence>): Promise<EmailSequence> {
    const [updated] = await db.update(emailSequences)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(emailSequences.id, id))
      .returning();
    return updated;
  }

  async deleteEmailSequence(id: string): Promise<void> {
    await db.delete(emailSequences).where(eq(emailSequences.id, id));
  }

  // Email Steps
  async getEmailSteps(sequenceId: string): Promise<EmailStep[]> {
    return await db.select().from(emailSteps)
      .where(eq(emailSteps.sequenceId, sequenceId))
      .orderBy(emailSteps.stepOrder);
  }

  async getEmailStep(id: string): Promise<EmailStep | undefined> {
    const [step] = await db.select().from(emailSteps).where(eq(emailSteps.id, id));
    return step;
  }

  async createEmailStep(step: InsertEmailStep): Promise<EmailStep> {
    const [newStep] = await db.insert(emailSteps).values(step).returning();
    return newStep;
  }

  async updateEmailStep(id: string, updates: Partial<EmailStep>): Promise<EmailStep> {
    const [updated] = await db.update(emailSteps)
      .set(updates)
      .where(eq(emailSteps.id, id))
      .returning();
    return updated;
  }

  async deleteEmailStep(id: string): Promise<void> {
    await db.delete(emailSteps).where(eq(emailSteps.id, id));
  }

  // Email Sends
  async getEmailSends(stepId: string): Promise<EmailSend[]> {
    return await db.select().from(emailSends)
      .where(eq(emailSends.stepId, stepId))
      .orderBy(desc(emailSends.createdAt));
  }

  async getEmailSendsBySequence(sequenceId: string): Promise<EmailSend[]> {
    const steps = await this.getEmailSteps(sequenceId);
    const stepIds = steps.map(s => s.id);
    if (stepIds.length === 0) return [];
    const allSends: EmailSend[] = [];
    for (const stepId of stepIds) {
      const sends = await db.select().from(emailSends)
        .where(eq(emailSends.stepId, stepId))
        .orderBy(desc(emailSends.createdAt));
      allSends.push(...sends);
    }
    return allSends;
  }

  async createEmailSend(send: InsertEmailSend): Promise<EmailSend> {
    const [newSend] = await db.insert(emailSends).values(send).returning();
    return newSend;
  }

  async updateEmailSend(id: string, updates: Partial<EmailSend>): Promise<EmailSend> {
    const [updated] = await db.update(emailSends)
      .set(updates)
      .where(eq(emailSends.id, id))
      .returning();
    return updated;
  }

  // Review Templates
  async getReviewTemplatesByUserId(userId: string): Promise<ReviewTemplate[]> {
    return await db.select().from(reviewTemplates)
      .where(eq(reviewTemplates.userId, userId))
      .orderBy(desc(reviewTemplates.createdAt));
  }

  async getReviewTemplatesByProjectId(projectId: string): Promise<ReviewTemplate[]> {
    return await db.select().from(reviewTemplates)
      .where(eq(reviewTemplates.projectId, projectId))
      .orderBy(desc(reviewTemplates.createdAt));
  }

  async getReviewTemplate(id: string): Promise<ReviewTemplate | undefined> {
    const [template] = await db.select().from(reviewTemplates).where(eq(reviewTemplates.id, id));
    return template;
  }

  async createReviewTemplate(template: InsertReviewTemplate): Promise<ReviewTemplate> {
    const [newTemplate] = await db.insert(reviewTemplates).values(template).returning();
    return newTemplate;
  }

  async updateReviewTemplate(id: string, updates: Partial<ReviewTemplate>): Promise<ReviewTemplate> {
    const [updated] = await db.update(reviewTemplates)
      .set(updates)
      .where(eq(reviewTemplates.id, id))
      .returning();
    return updated;
  }

  async deleteReviewTemplate(id: string): Promise<void> {
    await db.delete(reviewTemplates).where(eq(reviewTemplates.id, id));
  }

  // Review Requests
  async getReviewRequests(templateId: string): Promise<ReviewRequest[]> {
    return await db.select().from(reviewRequests)
      .where(eq(reviewRequests.templateId, templateId))
      .orderBy(desc(reviewRequests.createdAt));
  }

  async getReviewRequestsByUserId(userId: string): Promise<ReviewRequest[]> {
    return await db.select().from(reviewRequests)
      .where(eq(reviewRequests.userId, userId))
      .orderBy(desc(reviewRequests.createdAt));
  }

  async getReviewRequest(id: string): Promise<ReviewRequest | undefined> {
    const [request] = await db.select().from(reviewRequests).where(eq(reviewRequests.id, id));
    return request;
  }

  async createReviewRequest(request: InsertReviewRequest): Promise<ReviewRequest> {
    const [newRequest] = await db.insert(reviewRequests).values(request).returning();
    return newRequest;
  }

  async updateReviewRequest(id: string, updates: Partial<ReviewRequest>): Promise<ReviewRequest> {
    const [updated] = await db.update(reviewRequests)
      .set(updates)
      .where(eq(reviewRequests.id, id))
      .returning();
    return updated;
  }

  async deleteReviewRequest(id: string): Promise<void> {
    await db.delete(reviewRequests).where(eq(reviewRequests.id, id));
  }

  // Organizations
  async createOrganization(org: InsertOrganization): Promise<Organization> {
    const [newOrg] = await db.insert(organizations).values(org).returning();
    return newOrg;
  }

  async getOrganization(id: string): Promise<Organization | undefined> {
    const [org] = await db.select().from(organizations).where(eq(organizations.id, id));
    return org;
  }

  async getOrganizationBySlug(slug: string): Promise<Organization | undefined> {
    const [org] = await db.select().from(organizations).where(eq(organizations.slug, slug));
    return org;
  }

  async updateOrganization(id: string, updates: Partial<Organization>): Promise<Organization> {
    const [updated] = await db.update(organizations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(organizations.id, id))
      .returning();
    return updated;
  }

  async deleteOrganization(id: string): Promise<void> {
    await db.delete(organizations).where(eq(organizations.id, id));
  }

  async getAllOrganizations(): Promise<Organization[]> {
    return await db.select().from(organizations).orderBy(desc(organizations.createdAt));
  }

  // Org Members
  async getOrgMembers(orgId: string): Promise<OrgMember[]> {
    return await db.select().from(orgMembers).where(eq(orgMembers.orgId, orgId));
  }

  async getOrgMember(orgId: string, userId: string): Promise<OrgMember | undefined> {
    const [member] = await db.select().from(orgMembers).where(
      and(eq(orgMembers.orgId, orgId), eq(orgMembers.userId, userId))
    );
    return member;
  }

  async getUserOrgs(userId: string): Promise<OrgMember[]> {
    return await db.select().from(orgMembers).where(eq(orgMembers.userId, userId));
  }

  async createOrgMember(member: InsertOrgMember): Promise<OrgMember> {
    const [newMember] = await db.insert(orgMembers).values(member).returning();
    return newMember;
  }

  async updateOrgMember(id: string, updates: Partial<OrgMember>): Promise<OrgMember> {
    const [updated] = await db.update(orgMembers)
      .set(updates)
      .where(eq(orgMembers.id, id))
      .returning();
    return updated;
  }

  async deleteOrgMember(id: string): Promise<void> {
    await db.delete(orgMembers).where(eq(orgMembers.id, id));
  }

  // Org Invites
  async getOrgInvites(orgId: string): Promise<OrgInvite[]> {
    return await db.select().from(orgInvites)
      .where(eq(orgInvites.orgId, orgId))
      .orderBy(desc(orgInvites.createdAt));
  }

  async getOrgInviteByEmail(orgId: string, email: string): Promise<OrgInvite | undefined> {
    const [invite] = await db.select().from(orgInvites).where(
      and(eq(orgInvites.orgId, orgId), eq(orgInvites.email, email))
    );
    return invite;
  }

  async createOrgInvite(invite: InsertOrgInvite): Promise<OrgInvite> {
    const [newInvite] = await db.insert(orgInvites).values(invite).returning();
    return newInvite;
  }

  async updateOrgInvite(id: string, updates: Partial<OrgInvite>): Promise<OrgInvite> {
    const [updated] = await db.update(orgInvites)
      .set(updates)
      .where(eq(orgInvites.id, id))
      .returning();
    return updated;
  }

  async deleteOrgInvite(id: string): Promise<void> {
    await db.delete(orgInvites).where(eq(orgInvites.id, id));
  }

  async getPendingInvitesForEmail(email: string): Promise<OrgInvite[]> {
    return await db.select().from(orgInvites)
      .where(and(eq(orgInvites.email, email), eq(orgInvites.status, "pending")))
      .orderBy(desc(orgInvites.createdAt));
  }

  // Org-scoped data queries
  async getWebsiteProjectsByOrgId(orgId: string): Promise<WebsiteProject[]> {
    return await db.select().from(websiteProjects)
      .where(eq(websiteProjects.orgId, orgId))
      .orderBy(desc(websiteProjects.updatedAt));
  }

  async getSubscriptionsByOrgId(orgId: string): Promise<Subscription[]> {
    return await db.select().from(subscriptions)
      .where(eq(subscriptions.orgId, orgId))
      .orderBy(desc(subscriptions.createdAt));
  }

  async getLeadsByOrgId(orgId: string): Promise<Lead[]> {
    return await db.select().from(leads)
      .where(eq(leads.orgId, orgId))
      .orderBy(desc(leads.createdAt));
  }

  async getSupportCasesByOrgId(orgId: string): Promise<SupportCase[]> {
    return await db.select().from(supportCases)
      .where(eq(supportCases.orgId, orgId))
      .orderBy(desc(supportCases.createdAt));
  }

  async getAutomationResultsByOrgId(orgId: string, productId?: string): Promise<AutomationResult[]> {
    if (productId) {
      return await db.select().from(automationResults)
        .where(and(eq(automationResults.orgId, orgId), eq(automationResults.productId, productId)))
        .orderBy(desc(automationResults.createdAt));
    }
    return await db.select().from(automationResults)
      .where(eq(automationResults.orgId, orgId))
      .orderBy(desc(automationResults.createdAt));
  }

  async getChatbotConfigsByOrgId(orgId: string): Promise<ChatbotConfig[]> {
    return await db.select().from(chatbotConfigs)
      .where(eq(chatbotConfigs.orgId, orgId));
  }

  async getEmailSequencesByOrgId(orgId: string): Promise<EmailSequence[]> {
    return await db.select().from(emailSequences)
      .where(eq(emailSequences.orgId, orgId))
      .orderBy(desc(emailSequences.createdAt));
  }

  async getReviewTemplatesByOrgId(orgId: string): Promise<ReviewTemplate[]> {
    return await db.select().from(reviewTemplates)
      .where(eq(reviewTemplates.orgId, orgId));
  }

  async getReviewRequestsByOrgId(orgId: string): Promise<ReviewRequest[]> {
    return await db.select().from(reviewRequests)
      .where(eq(reviewRequests.orgId, orgId))
      .orderBy(desc(reviewRequests.createdAt));
  }

  async getAppointmentsByOrgId(orgId: string): Promise<Appointment[]> {
    return await db.select().from(appointments)
      .where(eq(appointments.orgId, orgId))
      .orderBy(desc(appointments.createdAt));
  }

  // Notifications
  async getNotification(id: string): Promise<Notification | undefined> {
    const [notification] = await db.select().from(notifications).where(eq(notifications.id, id));
    return notification;
  }

  async getNotificationsByUserId(userId: string, orgId?: string): Promise<Notification[]> {
    const conditions = [eq(notifications.userId, userId)];
    if (orgId) conditions.push(eq(notifications.orgId, orgId));
    return await db.select().from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
  }

  async getUnreadNotificationCount(userId: string, orgId?: string): Promise<number> {
    const conditions = [eq(notifications.userId, userId), eq(notifications.read, false)];
    if (orgId) conditions.push(eq(notifications.orgId, orgId));
    const [result] = await db.select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(and(...conditions));
    return Number(result.count);
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db.insert(notifications).values(notification).returning();
    return newNotification;
  }

  async markNotificationRead(id: string): Promise<Notification> {
    const [updated] = await db.update(notifications)
      .set({ read: true })
      .where(eq(notifications.id, id))
      .returning();
    return updated;
  }

  async markAllNotificationsRead(userId: string, orgId?: string): Promise<void> {
    const conditions = [eq(notifications.userId, userId)];
    if (orgId) conditions.push(eq(notifications.orgId, orgId));
    await db.update(notifications)
      .set({ read: true })
      .where(and(...conditions));
  }

  async deleteNotification(id: string): Promise<void> {
    await db.delete(notifications).where(eq(notifications.id, id));
  }

  // Usage Records
  async createUsageRecord(record: InsertUsageRecord): Promise<UsageRecord> {
    const [newRecord] = await db.insert(usageRecords).values(record).returning();
    return newRecord;
  }

  async getUsageByOrgId(orgId: string, startDate?: Date, endDate?: Date): Promise<UsageRecord[]> {
    const conditions = [eq(usageRecords.orgId, orgId)];
    if (startDate) conditions.push(gte(usageRecords.createdAt, startDate));
    if (endDate) conditions.push(lte(usageRecords.createdAt, endDate));
    return await db.select().from(usageRecords)
      .where(and(...conditions))
      .orderBy(desc(usageRecords.createdAt));
  }

  async getUsageSummary(orgId: string, startDate?: Date, endDate?: Date): Promise<{ actionType: string; total: number }[]> {
    const conditions = [eq(usageRecords.orgId, orgId)];
    if (startDate) conditions.push(gte(usageRecords.createdAt, startDate));
    if (endDate) conditions.push(lte(usageRecords.createdAt, endDate));
    const results = await db.select({
      actionType: usageRecords.actionType,
      total: sum(usageRecords.quantity),
    }).from(usageRecords)
      .where(and(...conditions))
      .groupBy(usageRecords.actionType);
    return results.map(r => ({ actionType: r.actionType, total: Number(r.total) || 0 }));
  }

  // Content Calendar
  async getContentCalendarItems(orgId: string, startDate?: string, endDate?: string): Promise<ContentCalendarItem[]> {
    const conditions = [eq(contentCalendarItems.orgId, orgId)];
    if (startDate) conditions.push(gte(contentCalendarItems.scheduledDate, startDate));
    if (endDate) conditions.push(lte(contentCalendarItems.scheduledDate, endDate));
    return await db.select().from(contentCalendarItems)
      .where(and(...conditions))
      .orderBy(contentCalendarItems.scheduledDate);
  }

  async getContentCalendarItem(id: string): Promise<ContentCalendarItem | undefined> {
    const [item] = await db.select().from(contentCalendarItems).where(eq(contentCalendarItems.id, id));
    return item;
  }

  async createContentCalendarItem(item: InsertContentCalendarItem): Promise<ContentCalendarItem> {
    const [newItem] = await db.insert(contentCalendarItems).values(item).returning();
    return newItem;
  }

  async updateContentCalendarItem(id: string, updates: Partial<ContentCalendarItem>): Promise<ContentCalendarItem> {
    const [updated] = await db.update(contentCalendarItems)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(contentCalendarItems.id, id))
      .returning();
    return updated;
  }

  async deleteContentCalendarItem(id: string): Promise<void> {
    await db.delete(contentCalendarItems).where(eq(contentCalendarItems.id, id));
  }

  // Custom Domains
  async getCustomDomainsByOrgId(orgId: string): Promise<CustomDomain[]> {
    return await db.select().from(customDomains)
      .where(eq(customDomains.orgId, orgId));
  }

  async getCustomDomainsByProjectId(projectId: string): Promise<CustomDomain[]> {
    return await db.select().from(customDomains)
      .where(eq(customDomains.projectId, projectId));
  }

  async getCustomDomain(id: string): Promise<CustomDomain | undefined> {
    const [domain] = await db.select().from(customDomains).where(eq(customDomains.id, id));
    return domain;
  }

  async getCustomDomainByDomain(domainName: string): Promise<CustomDomain | undefined> {
    const [domain] = await db.select().from(customDomains).where(eq(customDomains.domain, domainName));
    return domain;
  }

  async createCustomDomain(domain: InsertCustomDomain): Promise<CustomDomain> {
    const [newDomain] = await db.insert(customDomains).values(domain).returning();
    return newDomain;
  }

  async updateCustomDomain(id: string, updates: Partial<CustomDomain>): Promise<CustomDomain> {
    const [updated] = await db.update(customDomains)
      .set(updates)
      .where(eq(customDomains.id, id))
      .returning();
    return updated;
  }

  async deleteCustomDomain(id: string): Promise<void> {
    await db.delete(customDomains).where(eq(customDomains.id, id));
  }

  // Website Forms
  async getWebsiteFormsByProjectId(projectId: string): Promise<WebsiteForm[]> {
    return await db.select().from(websiteForms).where(eq(websiteForms.projectId, projectId)).orderBy(desc(websiteForms.createdAt));
  }

  async getWebsiteForm(id: string): Promise<WebsiteForm | undefined> {
    const [form] = await db.select().from(websiteForms).where(eq(websiteForms.id, id));
    return form;
  }

  async createWebsiteForm(form: InsertWebsiteForm): Promise<WebsiteForm> {
    const [newForm] = await db.insert(websiteForms).values(form).returning();
    return newForm;
  }

  async updateWebsiteForm(id: string, updates: Partial<WebsiteForm>): Promise<WebsiteForm> {
    const [updated] = await db.update(websiteForms).set(updates).where(eq(websiteForms.id, id)).returning();
    return updated;
  }

  async deleteWebsiteForm(id: string): Promise<void> {
    await db.delete(websiteForms).where(eq(websiteForms.id, id));
  }

  // Website Form Submissions
  async getFormSubmissions(formId: string): Promise<WebsiteFormSubmission[]> {
    return await db.select().from(websiteFormSubmissions).where(eq(websiteFormSubmissions.formId, formId)).orderBy(desc(websiteFormSubmissions.createdAt));
  }

  async getFormSubmissionsByProjectId(projectId: string): Promise<WebsiteFormSubmission[]> {
    return await db.select().from(websiteFormSubmissions).where(eq(websiteFormSubmissions.projectId, projectId)).orderBy(desc(websiteFormSubmissions.createdAt));
  }

  async createFormSubmission(submission: InsertWebsiteFormSubmission): Promise<WebsiteFormSubmission> {
    const [newSubmission] = await db.insert(websiteFormSubmissions).values(submission).returning();
    return newSubmission;
  }

  async deleteFormSubmission(id: string): Promise<void> {
    await db.delete(websiteFormSubmissions).where(eq(websiteFormSubmissions.id, id));
  }

  // Media Assets
  async getMediaAssetsByProjectId(projectId: string): Promise<MediaAsset[]> {
    return await db.select().from(mediaAssets).where(eq(mediaAssets.projectId, projectId)).orderBy(desc(mediaAssets.createdAt));
  }

  async getMediaAsset(id: string): Promise<MediaAsset | undefined> {
    const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id));
    return asset;
  }

  async createMediaAsset(asset: InsertMediaAsset): Promise<MediaAsset> {
    const [newAsset] = await db.insert(mediaAssets).values(asset).returning();
    return newAsset;
  }

  async updateMediaAsset(id: string, updates: Partial<MediaAsset>): Promise<MediaAsset> {
    const [updated] = await db.update(mediaAssets).set(updates).where(eq(mediaAssets.id, id)).returning();
    return updated;
  }

  async deleteMediaAsset(id: string): Promise<void> {
    await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
  }
}

export const storage = new DatabaseStorage();
