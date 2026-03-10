import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, jsonb, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Re-export auth models
export * from "./models/auth";
import type { User } from "./models/auth";

// Re-export chat models (for OpenAI integration)
export * from "./models/chat";

// ========== Multi-Tenant Organization Tables ==========

export const orgRoles = ["owner", "admin", "member"] as const;
export type OrgRole = typeof orgRoles[number];

export const organizations = pgTable("organizations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: text("plan").notNull().default("basic"),
  logoUrl: text("logo_url"),
  settings: jsonb("settings").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orgMembers = pgTable("org_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  role: text("role").notNull().default("member"),
  invitedBy: varchar("invited_by"),
  invitedAt: timestamp("invited_at").defaultNow(),
  joinedAt: timestamp("joined_at").defaultNow(),
});

export const orgInvites = pgTable("org_invites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: text("role").notNull().default("member"),
  invitedBy: varchar("invited_by").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at"),
});

export const organizationsRelations = relations(organizations, ({ many }) => ({
  members: many(orgMembers),
  invites: many(orgInvites),
}));

export const orgMembersRelations = relations(orgMembers, ({ one }) => ({
  organization: one(organizations, { fields: [orgMembers.orgId], references: [organizations.id] }),
}));

export const orgInvitesRelations = relations(orgInvites, ({ one }) => ({
  organization: one(organizations, { fields: [orgInvites.orgId], references: [organizations.id] }),
}));

// Product Types Enum
export const productTypes = [
  "content-creation",
  "social-media", 
  "ecommerce-marketplace",
  "lead-generator",
  "review-automation",
  "support-chatbot"
] as const;

export type ProductType = typeof productTypes[number];

// Subscription Tiers
export const subscriptionTiers = ["basic", "growth", "enterprise"] as const;
export type SubscriptionTier = typeof subscriptionTiers[number];

// Products table - stores the 6 automation products
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  type: text("type").notNull(),
  features: jsonb("features").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

// Product Pricing - stores pricing tiers for each product
export const productPricing = pgTable("product_pricing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  tier: text("tier").notNull(),
  setupFee: decimal("setup_fee", { precision: 10, scale: 2 }).notNull().default("0"),
  monthlyFee: decimal("monthly_fee", { precision: 10, scale: 2 }).notNull(),
  deliverables: jsonb("deliverables").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

// User Subscriptions - tracks what products/tiers a user has subscribed to
export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  productId: varchar("product_id").notNull().references(() => products.id),
  pricingId: varchar("pricing_id").notNull().references(() => productPricing.id),
  tier: text("tier").notNull(),
  status: text("status").notNull().default("active"),
  setupFeePaid: boolean("setup_fee_paid").default(false),
  stripeSubscriptionId: text("stripe_subscription_id"),
  stripeCustomerId: text("stripe_customer_id"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Support Cases - for chatbot case management
export const supportCases = pgTable("support_cases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  subject: text("subject").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull().default("open"),
  priority: text("priority").notNull().default("normal"),
  category: text("category"),
  resolution: text("resolution"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

// Chat Messages - stores chatbot conversation history
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  caseId: varchar("case_id").references(() => supportCases.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Automation Results - stores results from the agentic API calls
export const automationResults = pgTable("automation_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  productId: varchar("product_id").notNull().references(() => products.id),
  subscriptionId: varchar("subscription_id").references(() => subscriptions.id),
  input: jsonb("input").$type<Record<string, unknown>>(),
  output: jsonb("output").$type<Record<string, unknown>>(),
  suggestions: jsonb("suggestions").$type<string[]>(),
  status: text("status").notNull().default("pending"),
  error: text("error"),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Website Projects - stores user website builder projects
export const websiteProjects = pgTable("website_projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  businessName: text("business_name").notNull(),
  industry: text("industry").notNull(),
  audience: text("audience").notNull(),
  brandColors: jsonb("brand_colors").$type<string[]>().default([]),
  tone: text("tone").notNull(),
  goal: text("goal").notNull(),
  selectedStyle: text("selected_style").notNull().default("modern"),
  websiteType: text("website_type").notNull().default("single"),
  businessDescription: text("business_description").default(""),
  ctaText: text("cta_text").default(""),
  fontPairing: text("font_pairing").default("modern-sans"),
  layoutDensity: text("layout_density").default("balanced"),
  heroStyle: text("hero_style").default("fullscreen"),
  contactInfo: jsonb("contact_info").$type<{
    phone: string;
    email: string;
    address: string;
    hours: string;
  }>().default({ phone: "", email: "", address: "", hours: "" }),
  socialLinks: jsonb("social_links").$type<{
    instagram: string;
    facebook: string;
    linkedin: string;
    x: string;
    tiktok: string;
  }>().default({ instagram: "", facebook: "", linkedin: "", x: "", tiktok: "" }),
  competitors: jsonb("competitors").$type<{ url: string; notes: string }[]>().default([]),
  pageCustomizationMode: text("page_customization_mode").default("ai"),
  pageCustomizations: jsonb("page_customizations").$type<Record<string, { heroStyle: string; layoutDensity: string; layoutTemplate: string }>>().default({}),
  sections: jsonb("sections").$type<string[]>().default([]),
  inspiration: jsonb("inspiration").$type<{
    urls: { url: string; notes: string }[];
    images: { name: string; description: string }[];
    notes: string;
  }>().default({ urls: [], images: [], notes: "" }),
  seoSettings: jsonb("seo_settings").$type<{
    metaTitle: string;
    metaDescription: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    canonicalUrl: string;
  }>().default({ metaTitle: "", metaDescription: "", ogTitle: "", ogDescription: "", ogImage: "", canonicalUrl: "" }),
  pages: jsonb("pages").$type<{
    activePageId: string;
    items: { id: string; title: string; slug: string; html: string; navOrder: number }[];
  }>().default({ activePageId: "home", items: [{ id: "home", title: "Home", slug: "/", html: "", navOrder: 0 }] }),
  customCode: jsonb("custom_code").$type<{
    head: string;
    body: string;
  }>().default({ head: "", body: "" }),
  performanceReport: jsonb("performance_report").$type<{
    score: number;
    grade: string;
    suggestions: { category: string; issue: string; fix: string; impact: string }[];
    lastRunAt: string;
  }>(),
  accessibilityReport: jsonb("accessibility_report").$type<{
    score: number;
    grade: string;
    issues: { severity: string; element: string; issue: string; fix: string }[];
    lastRunAt: string;
  }>(),
  currentHtml: text("current_html"),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Website Versions - tracks iteration history for each project
export const websiteVersions = pgTable("website_versions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  html: text("html").notNull(),
  prompt: text("prompt"),
  versionNumber: integer("version_number").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const websiteProjectsRelations = relations(websiteProjects, ({ many }) => ({
  versions: many(websiteVersions),
}));

export const websiteVersionsRelations = relations(websiteVersions, ({ one }) => ({
  project: one(websiteProjects, {
    fields: [websiteVersions.projectId],
    references: [websiteProjects.id],
  }),
}));

// Relations
export const productsRelations = relations(products, ({ many }) => ({
  pricing: many(productPricing),
  subscriptions: many(subscriptions),
  automationResults: many(automationResults),
}));

export const productPricingRelations = relations(productPricing, ({ one }) => ({
  product: one(products, {
    fields: [productPricing.productId],
    references: [products.id],
  }),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  product: one(products, {
    fields: [subscriptions.productId],
    references: [products.id],
  }),
  pricing: one(productPricing, {
    fields: [subscriptions.pricingId],
    references: [productPricing.id],
  }),
}));

export const supportCasesRelations = relations(supportCases, ({ many }) => ({
  messages: many(chatMessages),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  case: one(supportCases, {
    fields: [chatMessages.caseId],
    references: [supportCases.id],
  }),
}));

export const automationResultsRelations = relations(automationResults, ({ one }) => ({
  product: one(products, {
    fields: [automationResults.productId],
    references: [products.id],
  }),
  subscription: one(subscriptions, {
    fields: [automationResults.subscriptionId],
    references: [subscriptions.id],
  }),
}));

// ========== Embeddable Chatbot Tables ==========

// Chatbot Configs - one per website project
export const chatbotConfigs = pgTable("chatbot_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  botName: text("bot_name").notNull().default("AI Assistant"),
  welcomeMessage: text("welcome_message").notNull().default("Hi! How can I help you today?"),
  personality: text("personality").notNull().default("friendly"),
  primaryColor: text("primary_color").notNull().default("#6366F1"),
  position: text("position").notNull().default("bottom-right"),
  collectLeads: boolean("collect_leads").notNull().default(true),
  leadPrompt: text("lead_prompt").notNull().default("I'd love to help you further! Could you share your name and email?"),
  enabled: boolean("enabled").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chatbot Training Data - FAQs and business info
export const chatbotTrainingData = pgTable("chatbot_training_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chatbotId: varchar("chatbot_id").notNull().references(() => chatbotConfigs.id, { onDelete: "cascade" }),
  type: text("type").notNull().default("faq"),
  question: text("question"),
  answer: text("answer").notNull(),
  category: text("category"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Chatbot Conversations - tracks visitor chat sessions
export const chatbotConversations = pgTable("chatbot_conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chatbotId: varchar("chatbot_id").notNull().references(() => chatbotConfigs.id, { onDelete: "cascade" }),
  visitorId: text("visitor_id"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chatbot Messages - individual messages in conversations
export const chatbotMessages = pgTable("chatbot_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").notNull().references(() => chatbotConversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// ========== Lead Capture Tables ==========

// Leads - captured from chatbot interactions
export const leads = pgTable("leads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  chatbotId: varchar("chatbot_id").references(() => chatbotConfigs.id, { onDelete: "set null" }),
  conversationId: varchar("conversation_id").references(() => chatbotConversations.id, { onDelete: "set null" }),
  name: text("name"),
  email: text("email").notNull(),
  phone: text("phone"),
  source: text("source").notNull().default("chatbot"),
  status: text("status").notNull().default("new"),
  notes: text("notes"),
  score: integer("score"),
  scoreFactors: jsonb("score_factors").$type<Record<string, number>>(),
  lastScoredAt: timestamp("last_scored_at"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chatbot Relations
export const chatbotConfigsRelations = relations(chatbotConfigs, ({ one, many }) => ({
  project: one(websiteProjects, { fields: [chatbotConfigs.projectId], references: [websiteProjects.id] }),
  trainingData: many(chatbotTrainingData),
  conversations: many(chatbotConversations),
}));

export const chatbotTrainingDataRelations = relations(chatbotTrainingData, ({ one }) => ({
  chatbot: one(chatbotConfigs, { fields: [chatbotTrainingData.chatbotId], references: [chatbotConfigs.id] }),
}));

export const chatbotConversationsRelations = relations(chatbotConversations, ({ one, many }) => ({
  chatbot: one(chatbotConfigs, { fields: [chatbotConversations.chatbotId], references: [chatbotConfigs.id] }),
  messages: many(chatbotMessages),
}));

export const chatbotMessagesRelations = relations(chatbotMessages, ({ one }) => ({
  conversation: one(chatbotConversations, { fields: [chatbotMessages.conversationId], references: [chatbotConversations.id] }),
}));

export const leadsRelations = relations(leads, ({ one }) => ({
  project: one(websiteProjects, { fields: [leads.projectId], references: [websiteProjects.id] }),
  chatbot: one(chatbotConfigs, { fields: [leads.chatbotId], references: [chatbotConfigs.id] }),
  conversation: one(chatbotConversations, { fields: [leads.conversationId], references: [chatbotConversations.id] }),
}));

// ========== Phase 3: Analytics Tables ==========

export const analyticsEvents = pgTable("analytics_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull(),
  visitorId: text("visitor_id"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").defaultNow(),
});

// ========== Phase 3: Appointment Booking Tables ==========

export const bookingAvailability = pgTable("booking_availability", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  dayOfWeek: integer("day_of_week").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  slotDuration: integer("slot_duration").notNull().default(30),
  bufferTime: integer("buffer_time").notNull().default(15),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const appointments = pgTable("appointments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  visitorName: text("visitor_name").notNull(),
  visitorEmail: text("visitor_email").notNull(),
  visitorPhone: text("visitor_phone"),
  appointmentDate: text("appointment_date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  notes: text("notes"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ========== Phase 3: Email Marketing Tables ==========

export const emailSequences = pgTable("email_sequences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  trigger: text("trigger").notNull().default("lead_capture"),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const emailSteps = pgTable("email_steps", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  sequenceId: varchar("sequence_id").notNull().references(() => emailSequences.id, { onDelete: "cascade" }),
  stepOrder: integer("step_order").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  delayDays: integer("delay_days").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const emailSends = pgTable("email_sends", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stepId: varchar("step_id").notNull().references(() => emailSteps.id, { onDelete: "cascade" }),
  leadId: varchar("lead_id").notNull().references(() => leads.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"),
  sentAt: timestamp("sent_at"),
  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ========== Phase 3: Review Management Tables ==========

export const reviewTemplates = pgTable("review_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  reviewUrl: text("review_url"),
  platform: text("platform").notNull().default("google"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const reviewRequests = pgTable("review_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  templateId: varchar("template_id").notNull().references(() => reviewTemplates.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  recipientName: text("recipient_name"),
  recipientEmail: text("recipient_email").notNull(),
  status: text("status").notNull().default("pending"),
  sentAt: timestamp("sent_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Phase 3 Relations
export const analyticsEventsRelations = relations(analyticsEvents, ({ one }) => ({
  project: one(websiteProjects, { fields: [analyticsEvents.projectId], references: [websiteProjects.id] }),
}));

export const bookingAvailabilityRelations = relations(bookingAvailability, ({ one }) => ({
  project: one(websiteProjects, { fields: [bookingAvailability.projectId], references: [websiteProjects.id] }),
}));

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  project: one(websiteProjects, { fields: [appointments.projectId], references: [websiteProjects.id] }),
}));

export const emailSequencesRelations = relations(emailSequences, ({ one, many }) => ({
  project: one(websiteProjects, { fields: [emailSequences.projectId], references: [websiteProjects.id] }),
  steps: many(emailSteps),
}));

export const emailStepsRelations = relations(emailSteps, ({ one, many }) => ({
  sequence: one(emailSequences, { fields: [emailSteps.sequenceId], references: [emailSequences.id] }),
  sends: many(emailSends),
}));

export const emailSendsRelations = relations(emailSends, ({ one }) => ({
  step: one(emailSteps, { fields: [emailSends.stepId], references: [emailSteps.id] }),
  lead: one(leads, { fields: [emailSends.leadId], references: [leads.id] }),
}));

export const reviewTemplatesRelations = relations(reviewTemplates, ({ one, many }) => ({
  project: one(websiteProjects, { fields: [reviewTemplates.projectId], references: [websiteProjects.id] }),
  requests: many(reviewRequests),
}));

export const reviewRequestsRelations = relations(reviewRequests, ({ one }) => ({
  template: one(reviewTemplates, { fields: [reviewRequests.templateId], references: [reviewTemplates.id] }),
  project: one(websiteProjects, { fields: [reviewRequests.projectId], references: [websiteProjects.id] }),
}));

// Organization Insert schemas
export const insertOrganizationSchema = createInsertSchema(organizations).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOrgMemberSchema = createInsertSchema(orgMembers).omit({ id: true, invitedAt: true, joinedAt: true });
export const insertOrgInviteSchema = createInsertSchema(orgInvites).omit({ id: true, createdAt: true });

// Insert schemas
export const insertProductSchema = createInsertSchema(products).omit({ id: true, createdAt: true });
export const insertProductPricingSchema = createInsertSchema(productPricing).omit({ id: true, createdAt: true });
export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSupportCaseSchema = createInsertSchema(supportCases).omit({ id: true, createdAt: true, updatedAt: true, resolvedAt: true });
export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({ id: true, createdAt: true });
export const insertAutomationResultSchema = createInsertSchema(automationResults).omit({ id: true, createdAt: true, completedAt: true });
export const insertWebsiteProjectSchema = createInsertSchema(websiteProjects).omit({ id: true, createdAt: true, updatedAt: true });
export const insertWebsiteVersionSchema = createInsertSchema(websiteVersions).omit({ id: true, createdAt: true });
export const insertChatbotConfigSchema = createInsertSchema(chatbotConfigs).omit({ id: true, createdAt: true, updatedAt: true });
export const insertChatbotTrainingDataSchema = createInsertSchema(chatbotTrainingData).omit({ id: true, createdAt: true });
export const insertChatbotConversationSchema = createInsertSchema(chatbotConversations).omit({ id: true, createdAt: true, updatedAt: true });
export const insertChatbotMessageSchema = createInsertSchema(chatbotMessages).omit({ id: true, createdAt: true });
export const insertLeadSchema = createInsertSchema(leads).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAnalyticsEventSchema = createInsertSchema(analyticsEvents).omit({ id: true, createdAt: true });
export const insertBookingAvailabilitySchema = createInsertSchema(bookingAvailability).omit({ id: true, createdAt: true });
export const insertAppointmentSchema = createInsertSchema(appointments).omit({ id: true, createdAt: true, updatedAt: true });
export const insertEmailSequenceSchema = createInsertSchema(emailSequences).omit({ id: true, createdAt: true, updatedAt: true });
export const insertEmailStepSchema = createInsertSchema(emailSteps).omit({ id: true, createdAt: true });
export const insertEmailSendSchema = createInsertSchema(emailSends).omit({ id: true, createdAt: true, sentAt: true, openedAt: true, clickedAt: true });
export const insertReviewTemplateSchema = createInsertSchema(reviewTemplates).omit({ id: true, createdAt: true });
export const insertReviewRequestSchema = createInsertSchema(reviewRequests).omit({ id: true, createdAt: true, sentAt: true, completedAt: true });

// Types
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type ProductPricing = typeof productPricing.$inferSelect;
export type InsertProductPricing = z.infer<typeof insertProductPricingSchema>;
export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type SupportCase = typeof supportCases.$inferSelect;
export type InsertSupportCase = z.infer<typeof insertSupportCaseSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type AutomationResult = typeof automationResults.$inferSelect;
export type InsertAutomationResult = z.infer<typeof insertAutomationResultSchema>;
export type WebsiteProject = typeof websiteProjects.$inferSelect;
export type InsertWebsiteProject = z.infer<typeof insertWebsiteProjectSchema>;
export type WebsiteVersion = typeof websiteVersions.$inferSelect;
export type InsertWebsiteVersion = z.infer<typeof insertWebsiteVersionSchema>;

// Organization Types
export type Organization = typeof organizations.$inferSelect;
export type InsertOrganization = z.infer<typeof insertOrganizationSchema>;
export type OrgMember = typeof orgMembers.$inferSelect;
export type InsertOrgMember = z.infer<typeof insertOrgMemberSchema>;
export type OrgInvite = typeof orgInvites.$inferSelect;
export type InsertOrgInvite = z.infer<typeof insertOrgInviteSchema>;

export type OrgMemberWithUser = OrgMember & {
  user?: User;
};

export type OrganizationWithMembers = Organization & {
  members: OrgMemberWithUser[];
};

// Extended types with relations
export type ProductWithPricing = Product & {
  pricing: ProductPricing[];
};

export type SubscriptionWithProduct = Subscription & {
  product: Product;
  pricing: ProductPricing;
};

export type ChatbotConfig = typeof chatbotConfigs.$inferSelect;
export type InsertChatbotConfig = z.infer<typeof insertChatbotConfigSchema>;
export type ChatbotTrainingData = typeof chatbotTrainingData.$inferSelect;
export type InsertChatbotTrainingData = z.infer<typeof insertChatbotTrainingDataSchema>;
export type ChatbotConversation = typeof chatbotConversations.$inferSelect;
export type InsertChatbotConversation = z.infer<typeof insertChatbotConversationSchema>;
export type ChatbotMessage = typeof chatbotMessages.$inferSelect;
export type InsertChatbotMessage = z.infer<typeof insertChatbotMessageSchema>;
export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;

export type WebsiteProjectWithVersions = WebsiteProject & {
  versions: WebsiteVersion[];
};

export type ChatbotConfigWithTraining = ChatbotConfig & {
  trainingData: ChatbotTrainingData[];
};

export type LeadWithConversation = Lead & {
  conversation?: ChatbotConversation & { messages: ChatbotMessage[] };
};

// Phase 3 Types
export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
export type InsertAnalyticsEvent = z.infer<typeof insertAnalyticsEventSchema>;
export type BookingAvailability = typeof bookingAvailability.$inferSelect;
export type InsertBookingAvailability = z.infer<typeof insertBookingAvailabilitySchema>;
export type Appointment = typeof appointments.$inferSelect;
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type EmailSequence = typeof emailSequences.$inferSelect;
export type InsertEmailSequence = z.infer<typeof insertEmailSequenceSchema>;
export type EmailStep = typeof emailSteps.$inferSelect;
export type InsertEmailStep = z.infer<typeof insertEmailStepSchema>;
export type EmailSend = typeof emailSends.$inferSelect;
export type InsertEmailSend = z.infer<typeof insertEmailSendSchema>;
export type ReviewTemplate = typeof reviewTemplates.$inferSelect;
export type InsertReviewTemplate = z.infer<typeof insertReviewTemplateSchema>;
export type ReviewRequest = typeof reviewRequests.$inferSelect;
export type InsertReviewRequest = z.infer<typeof insertReviewRequestSchema>;

export type EmailSequenceWithSteps = EmailSequence & {
  steps: EmailStep[];
};

export type ReviewTemplateWithRequests = ReviewTemplate & {
  requests: ReviewRequest[];
};

// ========== Feature: In-App Notifications ==========

export const notificationTypes = [
  "new_lead", "new_booking", "invite_received", "invite_accepted",
  "usage_warning", "usage_limit", "review_completed", "support_case_update",
  "lead_score_hot", "content_scheduled", "domain_verified", "general"
] as const;
export type NotificationType = typeof notificationTypes[number];

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  type: text("type").notNull().default("general"),
  title: text("title").notNull(),
  message: text("message").notNull(),
  link: text("link"),
  read: boolean("read").notNull().default(false),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notificationsRelations = relations(notifications, ({ one }) => ({
  organization: one(organizations, { fields: [notifications.orgId], references: [organizations.id] }),
}));

export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, createdAt: true });
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

// ========== Feature: Usage-Based Metering ==========

export const usageActionTypes = [
  "ai_generation", "website_build", "chatbot_conversation", "email_send",
  "lead_capture", "review_request", "social_media_post", "content_creation",
  "api_call"
] as const;
export type UsageActionType = typeof usageActionTypes[number];

export const usageRecords = pgTable("usage_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  actionType: text("action_type").notNull(),
  productSlug: text("product_slug"),
  quantity: integer("quantity").notNull().default(1),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const usageRecordsRelations = relations(usageRecords, ({ one }) => ({
  organization: one(organizations, { fields: [usageRecords.orgId], references: [organizations.id] }),
}));

export const insertUsageRecordSchema = createInsertSchema(usageRecords).omit({ id: true, createdAt: true });
export type UsageRecord = typeof usageRecords.$inferSelect;
export type InsertUsageRecord = z.infer<typeof insertUsageRecordSchema>;

export type PlanLimits = {
  ai_generation: number;
  website_build: number;
  chatbot_conversation: number;
  email_send: number;
  lead_capture: number;
  review_request: number;
  social_media_post: number;
  content_creation: number;
  api_call: number;
};

// ========== Feature: Smart Lead Scoring ==========
// (scoring fields added via leads table extension - no new table needed,
//  but we add columns to leads)

// ========== Feature: Custom Domain Mapping ==========

export const customDomains = pgTable("custom_domains", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  domain: text("domain").notNull().unique(),
  verificationToken: text("verification_token").notNull(),
  verificationStatus: text("verification_status").notNull().default("pending"),
  sslStatus: text("ssl_status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
  verifiedAt: timestamp("verified_at"),
});

export const customDomainsRelations = relations(customDomains, ({ one }) => ({
  organization: one(organizations, { fields: [customDomains.orgId], references: [organizations.id] }),
  project: one(websiteProjects, { fields: [customDomains.projectId], references: [websiteProjects.id] }),
}));

export const insertCustomDomainSchema = createInsertSchema(customDomains).omit({ id: true, createdAt: true, verifiedAt: true });
export type CustomDomain = typeof customDomains.$inferSelect;
export type InsertCustomDomain = z.infer<typeof insertCustomDomainSchema>;

// ========== Feature: AI Content Calendar ==========

export const contentCalendarItems = pgTable("content_calendar_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  title: text("title").notNull(),
  content: text("content"),
  channel: text("channel").notNull().default("social_media"),
  contentType: text("content_type").notNull().default("post"),
  scheduledDate: text("scheduled_date").notNull(),
  scheduledTime: text("scheduled_time"),
  status: text("status").notNull().default("idea"),
  aiGenerated: boolean("ai_generated").notNull().default(false),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const contentCalendarItemsRelations = relations(contentCalendarItems, ({ one }) => ({
  organization: one(organizations, { fields: [contentCalendarItems.orgId], references: [organizations.id] }),
}));

export const insertContentCalendarItemSchema = createInsertSchema(contentCalendarItems).omit({ id: true, createdAt: true, updatedAt: true });
export type ContentCalendarItem = typeof contentCalendarItems.$inferSelect;
export type InsertContentCalendarItem = z.infer<typeof insertContentCalendarItemSchema>;

// ========== Feature: Website Forms ==========

export const websiteForms = pgTable("website_forms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  fields: jsonb("fields").$type<{ id: string; label: string; type: string; required: boolean; placeholder: string }[]>().default([]),
  settings: jsonb("settings").$type<{ successMessage: string; emailNotify: boolean; notifyEmail: string }>().default({ successMessage: "Thank you for your submission!", emailNotify: false, notifyEmail: "" }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const websiteFormSubmissions = pgTable("website_form_submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  formId: varchar("form_id").notNull().references(() => websiteForms.id, { onDelete: "cascade" }),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  data: jsonb("data").$type<Record<string, string>>().default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

export const websiteFormsRelations = relations(websiteForms, ({ one, many }) => ({
  project: one(websiteProjects, { fields: [websiteForms.projectId], references: [websiteProjects.id] }),
  submissions: many(websiteFormSubmissions),
}));

export const websiteFormSubmissionsRelations = relations(websiteFormSubmissions, ({ one }) => ({
  form: one(websiteForms, { fields: [websiteFormSubmissions.formId], references: [websiteForms.id] }),
  project: one(websiteProjects, { fields: [websiteFormSubmissions.projectId], references: [websiteProjects.id] }),
}));

export const insertWebsiteFormSchema = createInsertSchema(websiteForms).omit({ id: true, createdAt: true });
export const insertWebsiteFormSubmissionSchema = createInsertSchema(websiteFormSubmissions).omit({ id: true, createdAt: true });
export type WebsiteForm = typeof websiteForms.$inferSelect;
export type InsertWebsiteForm = z.infer<typeof insertWebsiteFormSchema>;
export type WebsiteFormSubmission = typeof websiteFormSubmissions.$inferSelect;
export type InsertWebsiteFormSubmission = z.infer<typeof insertWebsiteFormSubmissionSchema>;

export type WebsiteFormWithSubmissions = WebsiteForm & {
  submissions: WebsiteFormSubmission[];
};

// ========== Feature: Media Library ==========

export const mediaAssets = pgTable("media_assets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull().references(() => websiteProjects.id, { onDelete: "cascade" }),
  orgId: varchar("org_id").references(() => organizations.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  name: text("name").notNull(),
  alt: text("alt").default(""),
  tags: jsonb("tags").$type<string[]>().default([]),
  fileType: text("file_type").default("image"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const mediaAssetsRelations = relations(mediaAssets, ({ one }) => ({
  project: one(websiteProjects, { fields: [mediaAssets.projectId], references: [websiteProjects.id] }),
}));

export const insertMediaAssetSchema = createInsertSchema(mediaAssets).omit({ id: true, createdAt: true });
export type MediaAsset = typeof mediaAssets.$inferSelect;
export type InsertMediaAsset = z.infer<typeof insertMediaAssetSchema>;
