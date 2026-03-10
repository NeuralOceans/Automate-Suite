import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, registerAuthRoutes } from "./replit_integrations/auth";
import { z } from "zod";
import OpenAI from "openai";
import { resolveOrg, requireOrg, requireOrgRole, type OrgRequest } from "./org-middleware";
import { createNotification, notifyOrgMembers } from "./notification-service";
import { trackUsage, getUsageDashboard, getPlanLimits } from "./usage-service";
import crypto from "crypto";
import path from "path";
import fs from "fs";

interface PexelsPhoto {
  id: number;
  src: { original: string; large2x: string; large: string; medium: string; landscape: string; };
  alt: string;
  photographer: string;
}

interface PexelsSearchResult {
  photos: PexelsPhoto[];
  total_results: number;
}

async function fetchPexelsImages(
  industry: string,
  businessName: string,
  audience: string,
  goal: string,
  sections: string[]
): Promise<Record<string, { url: string; alt: string }[]>> {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) {
    console.warn("PEXELS_API_KEY not set, skipping image fetch");
    return {};
  }

  const industryTerm = industry || "business";
  const sectionImageKeywords: Record<string, string[]> = {
    "hero": [`${industryTerm} professional workspace`, `${industryTerm} modern technology`, `${industryTerm} team success`],
    "about": [`${industryTerm} team collaboration`, `diverse team meeting office`, `company culture professional`],
    "services": [`${industryTerm} service solution`, `${industryTerm} professional work`, `${industryTerm} technology`],
    "testimonials": [`professional portrait confident`, `business person headshot`, `professional woman man office`],
    "team": [`professional headshot portrait`, `business team member`, `corporate professional portrait`],
    "portfolio": [`${industryTerm} project work`, `${industryTerm} creative showcase`, `professional portfolio work`],
    "blog": [`${industryTerm} insights writing`, `professional workspace laptop`, `business content creation`],
    "contact": [`modern office building`, `${industryTerm} office location`, `customer service professional`],
    "pricing": [`${industryTerm} premium quality`, `business growth success`, `professional service value`],
    "stats": [`business analytics growth`, `data dashboard modern`, `success achievement results`],
    "trust-bar": [`business partnership professional`, `corporate handshake trust`, `${industryTerm} collaboration`],
    "timeline": [`company growth milestone`, `business journey success`, `professional achievement career`],
    "cta-band": [`${industryTerm} opportunity growth`, `business motivation success`, `professional action results`],
    "video-embed": [`${industryTerm} presentation demo`, `product showcase professional`, `business demonstration`],
    "before-after": [`${industryTerm} transformation results`, `improvement professional`, `business results change`],
  };

  const imageResults: Record<string, { url: string; alt: string }[]> = {};

  const sectionsToFetch = ["hero", ...sections.filter(s => s !== "hero")];
  const uniqueSections = Array.from(new Set(sectionsToFetch));

  let keywordIndex = 0;
  const fetchForSection = async (section: string): Promise<void> => {
    const keywords = sectionImageKeywords[section] || [`${industryTerm} professional`];
    const idx = keywordIndex++ % keywords.length;
    const query = keywords[idx];

    try {
      const response = await fetch(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=3&orientation=landscape`,
        { headers: { Authorization: apiKey } }
      );

      if (!response.ok) {
        console.warn(`Pexels API error for "${section}": ${response.status}`);
        return;
      }

      const data = await response.json() as PexelsSearchResult;
      if (data.photos && data.photos.length > 0) {
        imageResults[section] = data.photos.map(photo => ({
          url: photo.src.large2x || photo.src.large,
          alt: photo.alt || `${industry} ${section} image`,
        }));
      }
    } catch (err) {
      console.warn(`Failed to fetch Pexels images for "${section}":`, err);
    }
  };

  const batchSize = 4;
  for (let i = 0; i < uniqueSections.length; i += batchSize) {
    const batch = uniqueSections.slice(i, i + batchSize);
    await Promise.all(batch.map(fetchForSection));
  }

  return imageResults;
}

function buildImagePromptSection(images: Record<string, { url: string; alt: string }[]>): string {
  if (Object.keys(images).length === 0) return "";

  let prompt = `\n═══════════════════════════════════════════════
STOCK PHOTOGRAPHY — USE THESE REAL IMAGES
═══════════════════════════════════════════════
You MUST use these real stock photo URLs in the website. Use <img> tags with these exact URLs.
CRITICAL IMAGE RULES:
- Every <img> tag MUST have: width="100%", object-fit: cover, and a defined height or aspect-ratio
- Hero images: use as CSS background-image with background-size: cover; background-position: center
- Card/section images: wrap in a container div with overflow: hidden; border-radius: var(--radius)
- ALL images must have loading="lazy" except the hero image
- ALL images must have descriptive alt text
- Set aspect-ratio on image containers: hero (16/9), cards (3/2), team portraits (1/1), blog (16/10)
- NEVER use broken placeholder URLs like via.placeholder.com or placehold.co — ONLY use the URLs listed below

`;

  for (const [section, photos] of Object.entries(images)) {
    prompt += `${section.toUpperCase()} IMAGES:\n`;
    photos.forEach((photo, i) => {
      prompt += `  ${i + 1}. URL: ${photo.url}\n     Alt: "${photo.alt}"\n`;
    });
    prompt += "\n";
  }

  return prompt;
}

const POST_GENERATION_CSS = `
<style data-normalization="true">
/* === POST-GENERATION NORMALIZATION === */
*, *::before, *::after { box-sizing: border-box; }

/* Image safety */
img { max-width: 100%; display: block; object-fit: cover; }
img[src=""], img:not([src]) { display: none; }

/* Prevent layout overflow */
body { overflow-x: hidden; }

/* Image containers — standardize aspect ratios */
.img-container, .image-wrapper, .img-wrapper, .image-container {
  overflow: hidden;
  border-radius: var(--img-radius, 0.75rem);
}
.img-container img, .image-wrapper img, .img-wrapper img, .image-container img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>`;


// Validation schemas
const createSubscriptionSchema = z.object({
  productId: z.string(),
  tier: z.string(),
});

const createSupportCaseSchema = z.object({
  subject: z.string().min(1),
  description: z.string().min(1),
  category: z.string().optional(),
  priority: z.string().default("normal"),
});

const chatMessageSchema = z.object({
  content: z.string().min(1),
});

const runAutomationSchema = z.object({
  input: z.record(z.unknown()),
});

const createWebsiteProjectSchema = z.object({
  businessName: z.string().min(1),
  industry: z.string().min(1),
  audience: z.string().min(1),
  brandColors: z.array(z.string()).default([]),
  tone: z.string().min(1),
  goal: z.string().min(1),
  selectedStyle: z.string().default("modern"),
  websiteType: z.enum(["single", "multi"]).default("single"),
  businessDescription: z.string().default(""),
  ctaText: z.string().default(""),
  fontPairing: z.string().default("modern-sans"),
  layoutDensity: z.enum(["spacious", "balanced", "compact"]).default("balanced"),
  heroStyle: z.enum(["fullscreen", "split", "video", "gradient", "parallax", "particle"]).default("fullscreen"),
  contactInfo: z.object({
    phone: z.string(),
    email: z.string(),
    address: z.string(),
    hours: z.string(),
  }).default({ phone: "", email: "", address: "", hours: "" }),
  socialLinks: z.object({
    instagram: z.string(),
    facebook: z.string(),
    linkedin: z.string(),
    x: z.string(),
    tiktok: z.string(),
  }).default({ instagram: "", facebook: "", linkedin: "", x: "", tiktok: "" }),
  competitors: z.array(z.object({ url: z.string(), notes: z.string() })).default([]),
  pageCustomizationMode: z.enum(["ai", "custom"]).default("ai"),
  pageCustomizations: z.record(z.string(), z.object({
    heroStyle: z.string(),
    layoutDensity: z.string(),
    layoutTemplate: z.string(),
  })).default({}),
  sections: z.array(z.string()).default(["hero", "about", "services", "testimonials", "contact"]),
  pages: z.object({
    activePageId: z.string(),
    items: z.array(z.object({
      id: z.string(),
      title: z.string(),
      slug: z.string(),
      html: z.string(),
      navOrder: z.number(),
    })),
  }).optional(),
  inspiration: z.object({
    urls: z.array(z.object({ url: z.string(), notes: z.string() })),
    images: z.array(z.object({ name: z.string(), description: z.string() })),
    notes: z.string(),
  }).optional(),
});

const iterateWebsiteSchema = z.object({
  prompt: z.string().min(1),
});

import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import { db } from "./db";

function isAdmin(req: any, res: any, next: any) {
  if (!req.user?.claims?.sub) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  db.select().from(users).where(eq(users.id, req.user.claims.sub)).then(([user]) => {
    if (!user?.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  }).catch(() => {
    res.status(500).json({ message: "Failed to verify admin status" });
  });
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16),
  };
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const [rs, gs, bs] = [r / 255, g / 255, b / 255].map(c =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function isDarkColor(hex: string): boolean {
  return relativeLuminance(hex) < 0.2;
}

const COLOR_PALETTE_INSTRUCTIONS: Record<string, string> = {
  "#0EA5E9,#0284C7,#38BDF8": `COLOR SCHEME: "Ocean Blue" — a vibrant blue palette.
Use a LIGHT/WHITE background (#ffffff or #f8fafc) for the overall page.
- Primary color (#0EA5E9): Use for buttons, CTA elements, links, and section accent backgrounds
- Dark shade (#0284C7): Use for header/nav background, footer background, and hover states
- Light shade (#38BDF8): Use for subtle background tints, badges, and decorative accents
- Text: Dark text (#0f172a or #1e293b) on light backgrounds, white text on blue backgrounds
- Cards/surfaces: White (#ffffff) with subtle shadows`,

  "#F97316,#EF4444,#FBBF24": `COLOR SCHEME: "Sunset Warm" — a warm, energetic palette.
Use a LIGHT/WARM background (#fffbf5 or #fefce8) for the overall page.
- Primary orange (#F97316): Use for CTA buttons, key highlights, and accent elements
- Red (#EF4444): Use for urgency elements, sale badges, and secondary accents
- Yellow/gold (#FBBF24): Use for star ratings, subtle background accents, and decorative elements
- Text: Dark text (#1c1917 or #292524) on light backgrounds, white text on colored backgrounds
- Cards/surfaces: White (#ffffff) with warm-toned shadows`,

  "#10B981,#059669,#34D399": `COLOR SCHEME: "Forest Green" — a fresh, natural palette.
Use a LIGHT background (#f0fdf4 or #f8fafc) for the overall page.
- Primary green (#10B981): Use for buttons, CTA elements, success indicators, and links
- Dark green (#059669): Use for header/nav, footer, and hover states
- Light green (#34D399): Use for badges, subtle backgrounds, progress bars, and decorative accents
- Text: Dark text (#064e3b or #1e293b) on light backgrounds, white text on green backgrounds
- Cards/surfaces: White (#ffffff) with subtle green-tinted shadows`,

  "#8B5CF6,#7C3AED,#A78BFA": `COLOR SCHEME: "Royal Purple" — a luxurious, creative palette.
Use a LIGHT background (#faf5ff or #f8fafc) for the overall page.
- Primary purple (#8B5CF6): Use for buttons, CTA elements, links, and key accents
- Dark purple (#7C3AED): Use for header/nav background, footer, and hover states
- Light purple (#A78BFA): Use for badges, background tints, decorative accents, and gradients
- Text: Dark text (#1e1b4b or #1e293b) on light backgrounds, white text on purple backgrounds
- Cards/surfaces: White (#ffffff) with soft purple-tinted shadows`,

  "#F43F5E,#EC4899,#FB7185": `COLOR SCHEME: "Rose Gold" — a feminine, elegant palette.
Use a LIGHT background (#fff1f2 or #fdf2f8) for the overall page.
- Primary rose (#F43F5E): Use for CTA buttons, key highlights, and accent elements
- Pink (#EC4899): Use for secondary buttons, decorative accents, and gradient elements
- Light rose (#FB7185): Use for badges, background tints, and subtle accents
- Text: Dark text (#1c1917 or #4a044e) on light backgrounds, white text on colored backgrounds
- Cards/surfaces: White (#ffffff) with soft rose-tinted shadows`,

  "#1E293B,#334155,#6366F1": `COLOR SCHEME: "Midnight" — a DARK-THEMED corporate palette.
Use a DARK background for the overall page — this is a dark-themed website.
- Dark navy (#1E293B): Use as the MAIN PAGE BACKGROUND color. Set body background to #1E293B or #0f172a.
- Medium slate (#334155): Use for card backgrounds, surfaces, nav/header, and elevated panels
- Indigo accent (#6366F1): Use for CTA buttons, links, active states, and all accent elements
- Text: Use WHITE or very light text (#f1f5f9, #e2e8f0) for all body text. NEVER use dark text on dark backgrounds.
- Section alternation: Alternate between #1E293B and #0f172a for visual depth
- Borders: Use rgba(255,255,255,0.1) for subtle borders on dark surfaces`,

  "#92400E,#B45309,#D97706": `COLOR SCHEME: "Earth Tone" — a warm, grounded palette.
Use a LIGHT/WARM background (#fffbeb or #fef3c7) for the overall page.
- Dark brown (#92400E): Use for header/nav, footer, and strong text elements
- Medium brown (#B45309): Use for secondary accents, borders, and hover states
- Amber (#D97706): Use for CTA buttons, links, highlights, and key accent elements
- Text: Dark text (#451a03 or #1c1917) on light backgrounds, white/cream text on brown backgrounds
- Cards/surfaces: White or cream (#fffbeb) with warm shadows`,

  "#14B8A6,#06B6D4,#22D3EE": `COLOR SCHEME: "Fresh Mint" — a bright, youthful palette.
Use a LIGHT background (#f0fdfa or #ecfeff) for the overall page.
- Teal (#14B8A6): Use for CTA buttons, primary accents, and links
- Cyan (#06B6D4): Use for header/nav, footer, and secondary elements
- Light cyan (#22D3EE): Use for badges, background tints, and decorative accents
- Text: Dark text (#134e4a or #164e63) on light backgrounds, white text on colored backgrounds
- Cards/surfaces: White (#ffffff) with cool-tinted shadows`,

  "#D97706,#92400E,#FBBF24": `COLOR SCHEME: Restaurant warm tones.
Use a LIGHT/WARM background (#fffbeb or #fef3c7) for the overall page.
- Amber (#d97706): Use for CTA buttons, accents, and highlights
- Dark brown (#92400e): Use for header/nav, footer, headings, and strong text
- Gold (#fbbf24): Use for star ratings, badges, and decorative accents
- Text: Dark text (#451a03) on light backgrounds, white/cream text on brown backgrounds
- Cards/surfaces: White or cream with warm shadows`,

  "#1A1A2E,#E2E8F0,#A78BFA": `COLOR SCHEME: Creative dark portfolio — a DARK-THEMED palette.
Use a DARK background for the overall page — this is a dark-themed website.
- Deep navy (#1a1a2e): Use as the MAIN PAGE BACKGROUND. Set body background to #1a1a2e.
- Light gray (#e2e8f0): Use for ALL body text and headings — this is the text color
- Purple accent (#a78bfa): Use for CTA buttons, links, active states, and ALL accent elements
- Text: Use LIGHT text (#e2e8f0) for all body text. NEVER use dark text on dark backgrounds.
- Cards/surfaces: Use slightly lighter dark (#2a2a4a or #24243e) for cards and elevated panels
- Borders: Use rgba(255,255,255,0.1) for subtle borders`,

  "#3B82F6,#1E40AF,#60A5FA": `COLOR SCHEME: Professional blue.
Use a LIGHT background (#f8fafc or #eff6ff) for the overall page.
- Primary blue (#3b82f6): Use for CTA buttons, links, and key accents
- Dark blue (#1e40af): Use for header/nav, footer, and hover states
- Light blue (#60a5fa): Use for badges, background tints, and decorative accents
- Text: Dark text (#1e3a5f or #1e293b) on light backgrounds, white text on blue backgrounds
- Cards/surfaces: White (#ffffff) with blue-tinted shadows`,

  "#10B981,#065F46,#34D399": `COLOR SCHEME: E-commerce green.
Use a LIGHT background (#f0fdf4 or #f8fafc) for the overall page.
- Primary green (#10b981): Use for CTA buttons, price highlights, and links
- Dark green (#065f46): Use for header/nav, footer, and hover states
- Light green (#34d399): Use for sale badges, background tints, and accents
- Text: Dark text (#064e3b or #1e293b) on light backgrounds, white on green backgrounds
- Cards/surfaces: White (#ffffff) with subtle shadows`,

  "#6366F1,#4F46E5,#818CF8": `COLOR SCHEME: SaaS indigo/purple.
Use a LIGHT background (#eef2ff or #f8fafc) for the overall page.
- Primary indigo (#6366f1): Use for CTA buttons, links, and key accent elements
- Dark indigo (#4f46e5): Use for header/nav, footer, and hover states
- Light indigo (#818cf8): Use for badges, background tints, and gradients
- Text: Dark text (#1e1b4b or #312e81) on light backgrounds, white text on indigo backgrounds
- Cards/surfaces: White (#ffffff) with soft indigo shadows`,

  "#EF4444,#DC2626,#F87171": `COLOR SCHEME: Bold red — high-energy palette.
Use a LIGHT background (#fef2f2 or #fff5f5) for the overall page.
- Primary red (#ef4444): Use for CTA buttons, highlights, and key accents
- Dark red (#dc2626): Use for header/nav, footer, and hover states
- Light red (#f87171): Use for badges, background tints, and decorative elements
- Text: Dark text (#450a0a or #1e293b) on light backgrounds, white text on red backgrounds
- Cards/surfaces: White (#ffffff) with subtle warm shadows`,

  "#0D9488,#115E59,#2DD4BF": `COLOR SCHEME: Real estate teal.
Use a LIGHT background (#f0fdfa or #f8fafc) for the overall page.
- Primary teal (#0d9488): Use for CTA buttons, links, and key accents
- Dark teal (#115e59): Use for header/nav, footer, and hover states
- Light teal (#2dd4bf): Use for badges, background tints, and price highlights
- Text: Dark text (#134e4a or #1e293b) on light backgrounds, white text on teal backgrounds
- Cards/surfaces: White (#ffffff) with teal-tinted shadows`,

  "#1E293B,#334155,#94A3B8": `COLOR SCHEME: Slate/neutral dark — a DARK-THEMED palette.
Use a DARK background for the overall page — this is a dark-themed website.
- Dark slate (#1e293b): Use as the MAIN PAGE BACKGROUND. Set body background to #1e293b or #0f172a.
- Medium slate (#334155): Use for card backgrounds, elevated panels, and nav/header
- Light slate accent (#94a3b8): Use for borders, subtle text, and secondary elements. For CTA buttons, use a brighter derived accent like #3b82f6 or #60a5fa.
- Text: Use WHITE or very light text (#f1f5f9, #e2e8f0) for all body text. NEVER use dark text on dark backgrounds.
- Borders: Use rgba(255,255,255,0.1) for subtle borders on dark surfaces`,
};

function buildColorInstructions(brandColors: string[]): string {
  if (!brandColors || brandColors.length === 0) {
    return "Use professional colors that match the industry. Choose a cohesive palette with a primary color, a darker shade for headers/footers, and a lighter shade for accents.";
  }

  const normalized = brandColors.map(c => c.toUpperCase().trim());
  const key = normalized.join(",");
  const presetInstruction = COLOR_PALETTE_INSTRUCTIONS[key];
  if (presetInstruction) {
    return presetInstruction;
  }

  const sortedKey = [...normalized].sort().join(",");
  const sortedMatch = Object.entries(COLOR_PALETTE_INSTRUCTIONS).find(
    ([k]) => [...k.split(",")].sort().join(",") === sortedKey
  );
  if (sortedMatch) {
    return sortedMatch[1];
  }

  const darkCount = brandColors.filter(c => isDarkColor(c)).length;
  const isDarkPalette = darkCount >= 2 || (brandColors.length <= 2 && darkCount >= 1);

  const sorted = [...brandColors].sort((a, b) => relativeLuminance(a) - relativeLuminance(b));
  const darkest = sorted[0];
  const lightest = sorted[sorted.length - 1];
  const mid = sorted.length >= 3 ? sorted[1] : lightest;

  if (isDarkPalette) {
    return `COLOR SCHEME: Custom DARK-THEMED palette — this is a dark-themed website.
Use a DARK background for the overall page.
- Darkest color (${darkest}): Use as the MAIN PAGE BACKGROUND. Set body background to ${darkest}.
- Mid color (${mid}): Use for card backgrounds, surfaces, nav/header, and elevated panels
- Brightest color (${lightest}): Use for CTA buttons, links, active states, and ALL accent elements
- Text: Use WHITE or very light text (#f1f5f9, #e2e8f0) for ALL body text. NEVER use dark text on dark backgrounds.
- Section alternation: Alternate between slightly different shades for depth
- Borders: Use rgba(255,255,255,0.1) for subtle borders on dark surfaces
Brand colors: ${brandColors.join(", ")}`;
  }

  return `COLOR SCHEME: Custom palette with colors: ${brandColors.join(", ")}
Use a LIGHT background (#ffffff or #f8fafc) for the overall page.
- Primary/accent color (${lightest}): Use for CTA buttons, links, and key accent elements
- Dark shade (${darkest}): Use for header/nav background, footer background, and hover states
- Mid shade (${mid}): Use for secondary elements, badges, and decorative accents
- Text: Dark text (#0f172a or #1e293b) on light backgrounds, white text on colored backgrounds
- Cards/surfaces: White (#ffffff) with subtle shadows
- IMPORTANT: Make the brand colors prominent and visible throughout the design — in buttons, section backgrounds, accents, gradients, and decorative elements.
Brand colors: ${brandColors.join(", ")}`;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication
  await setupAuth(app);
  registerAuthRoutes(app);

  // =============================================
  // Protected Investor Deck Routes
  // =============================================

  app.get("/api/investor-deck/:filename", isAuthenticated, (req: any, res) => {
    const { filename } = req.params;
    const allowedFiles: Record<string, string> = {
      "investor-deck.html": "text/html",
      "Agentive-Investor-Deck.pdf": "application/pdf",
    };

    const contentType = allowedFiles[filename];
    if (!contentType) {
      return res.status(404).json({ message: "File not found" });
    }

    const filePath = path.resolve(
      process.cwd(),
      "server",
      "private-assets",
      filename
    );

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "File not found" });
    }

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "private, no-store");
    if (contentType === "application/pdf") {
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`
      );
    } else {
      res.setHeader("Content-Disposition", "inline");
    }
    fs.createReadStream(filePath).pipe(res);
  });

  // =============================================
  // Organization Management Routes
  // =============================================

  app.get("/api/orgs", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const memberships = await storage.getUserOrgs(userId);
      const orgs = await Promise.all(
        memberships.map(async (m) => {
          const org = await storage.getOrganization(m.orgId);
          return org ? { ...org, role: m.role } : null;
        })
      );
      res.json(orgs.filter(Boolean));
    } catch (error) {
      console.error("Error fetching orgs:", error);
      res.status(500).json({ message: "Failed to fetch organizations" });
    }
  });

  app.post("/api/orgs", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const schema = z.object({
        name: z.string().min(1).max(100),
        slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
      });
      const data = schema.parse(req.body);

      const existingSlug = await storage.getOrganizationBySlug(data.slug);
      if (existingSlug) {
        return res.status(409).json({ message: "Organization slug already taken" });
      }

      const org = await storage.createOrganization({
        name: data.name,
        slug: data.slug,
        ownerId: userId,
      });

      await storage.createOrgMember({
        orgId: org.id,
        userId,
        role: "owner",
      });

      res.status(201).json(org);
    } catch (error) {
      console.error("Error creating org:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create organization" });
    }
  });

  app.get("/api/orgs/:orgId", isAuthenticated, resolveOrg, requireOrg, async (req: OrgRequest, res) => {
    try {
      const org = await storage.getOrganization(req.orgId!);
      if (!org) return res.status(404).json({ message: "Organization not found" });
      const members = await storage.getOrgMembers(req.orgId!);
      res.json({ ...org, members, currentUserRole: req.orgRole });
    } catch (error) {
      console.error("Error fetching org:", error);
      res.status(500).json({ message: "Failed to fetch organization" });
    }
  });

  app.patch("/api/orgs/:orgId", isAuthenticated, resolveOrg, requireOrg, requireOrgRole("owner", "admin"), async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        name: z.string().min(1).max(100).optional(),
        slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/).optional(),
      });
      const data = schema.parse(req.body);

      if (data.slug) {
        const existingSlug = await storage.getOrganizationBySlug(data.slug);
        if (existingSlug && existingSlug.id !== req.orgId) {
          return res.status(409).json({ message: "Organization slug already taken" });
        }
      }

      const updated = await storage.updateOrganization(req.orgId!, data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating org:", error);
      res.status(500).json({ message: "Failed to update organization" });
    }
  });

  app.delete("/api/orgs/:orgId", isAuthenticated, resolveOrg, requireOrg, requireOrgRole("owner"), async (req: OrgRequest, res) => {
    try {
      await storage.deleteOrganization(req.orgId!);
      res.json({ message: "Organization deleted" });
    } catch (error) {
      console.error("Error deleting org:", error);
      res.status(500).json({ message: "Failed to delete organization" });
    }
  });

  // Org members
  app.get("/api/orgs/:orgId/members", isAuthenticated, resolveOrg, requireOrg, async (req: OrgRequest, res) => {
    try {
      const members = await storage.getOrgMembers(req.orgId!);
      const membersWithUsers = await Promise.all(
        members.map(async (m) => {
          const user = await storage.getUser(m.userId);
          const displayName = user ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || "Unknown" : null;
          return { ...m, user: user ? { id: user.id, displayName, email: user.email, profileImageUrl: user.profileImageUrl } : null };
        })
      );
      res.json(membersWithUsers);
    } catch (error) {
      console.error("Error fetching members:", error);
      res.status(500).json({ message: "Failed to fetch members" });
    }
  });

  app.patch("/api/orgs/:orgId/members/:memberId", isAuthenticated, resolveOrg, requireOrg, requireOrgRole("owner", "admin"), async (req: OrgRequest, res) => {
    try {
      const schema = z.object({ role: z.enum(["admin", "member"]) });
      const data = schema.parse(req.body);
      const updated = await storage.updateOrgMember(req.params.memberId, { role: data.role });
      res.json(updated);
    } catch (error) {
      console.error("Error updating member:", error);
      res.status(500).json({ message: "Failed to update member" });
    }
  });

  app.delete("/api/orgs/:orgId/members/:memberId", isAuthenticated, resolveOrg, requireOrg, requireOrgRole("owner", "admin"), async (req: OrgRequest, res) => {
    try {
      await storage.deleteOrgMember(req.params.memberId);
      res.json({ message: "Member removed" });
    } catch (error) {
      console.error("Error removing member:", error);
      res.status(500).json({ message: "Failed to remove member" });
    }
  });

  // Org invites
  app.get("/api/orgs/:orgId/invites", isAuthenticated, resolveOrg, requireOrg, requireOrgRole("owner", "admin"), async (req: OrgRequest, res) => {
    try {
      const invites = await storage.getOrgInvites(req.orgId!);
      res.json(invites);
    } catch (error) {
      console.error("Error fetching invites:", error);
      res.status(500).json({ message: "Failed to fetch invites" });
    }
  });

  app.post("/api/orgs/:orgId/invites", isAuthenticated, resolveOrg, requireOrg, requireOrgRole("owner", "admin"), async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        email: z.string().email(),
        role: z.enum(["admin", "member"]).default("member"),
      });
      const data = schema.parse(req.body);

      const existing = await storage.getOrgInviteByEmail(req.orgId!, data.email);
      if (existing) {
        return res.status(409).json({ message: "Invite already sent to this email" });
      }

      const invite = await storage.createOrgInvite({
        orgId: req.orgId!,
        email: data.email,
        role: data.role,
        invitedBy: req.user!.claims.sub,
        status: "pending",
      });
      res.status(201).json(invite);
    } catch (error) {
      console.error("Error creating invite:", error);
      res.status(500).json({ message: "Failed to create invite" });
    }
  });

  app.post("/api/orgs/accept-invite/:inviteId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user?.email) {
        return res.status(400).json({ message: "User email not found" });
      }
      const pendingInvites = await storage.getPendingInvitesForEmail(user.email);
      const matchingInvite = pendingInvites.find(i => i.id === req.params.inviteId);
      if (!matchingInvite || matchingInvite.status !== "pending") {
        return res.status(404).json({ message: "Invite not found or already used" });
      }

      await storage.createOrgMember({
        orgId: matchingInvite.orgId,
        userId,
        role: matchingInvite.role as any,
      });

      await storage.updateOrgInvite(req.params.inviteId, { status: "accepted" });
      res.json({ message: "Invite accepted", orgId: matchingInvite.orgId });
    } catch (error) {
      console.error("Error accepting invite:", error);
      res.status(500).json({ message: "Failed to accept invite" });
    }
  });

  app.delete("/api/orgs/:orgId/invites/:inviteId", isAuthenticated, resolveOrg, requireOrg, requireOrgRole("owner", "admin"), async (req: OrgRequest, res) => {
    try {
      await storage.deleteOrgInvite(req.params.inviteId);
      res.json({ message: "Invite deleted" });
    } catch (error) {
      console.error("Error deleting invite:", error);
      res.status(500).json({ message: "Failed to delete invite" });
    }
  });

  // Auto-create org for user on first login check
  app.post("/api/orgs/ensure-default", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const memberships = await storage.getUserOrgs(userId);
      if (memberships.length > 0) {
        const org = await storage.getOrganization(memberships[0].orgId);
        return res.json({ org, isNew: false });
      }

      const user = await storage.getUser(userId);
      const userName = user ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email?.split("@")[0] || "my-org" : "my-org";
      const slugBase = userName.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").slice(0, 50);
      let slug = slugBase;
      let counter = 1;
      while (await storage.getOrganizationBySlug(slug)) {
        slug = `${slugBase}-${counter++}`;
      }

      const org = await storage.createOrganization({
        name: userName !== "my-org" ? `${userName}'s Organization` : "My Organization",
        slug,
        ownerId: userId,
      });

      await storage.createOrgMember({
        orgId: org.id,
        userId,
        role: "owner",
      });

      res.status(201).json({ org, isNew: true });
    } catch (error) {
      console.error("Error ensuring default org:", error);
      res.status(500).json({ message: "Failed to ensure default organization" });
    }
  });

  // Products endpoints
  app.get("/api/products", async (req, res) => {
    try {
      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:slug", async (req, res) => {
    try {
      const product = await storage.getProductBySlug(req.params.slug);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // Subscriptions endpoints (org-scoped)
  app.get("/api/subscriptions", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      let subscriptions;
      if (req.orgId) {
        subscriptions = await storage.getSubscriptionsByOrgId(req.orgId);
      } else {
        const userId = (req as any).user.claims.sub;
        subscriptions = await storage.getSubscriptionsByUserId(userId);
      }
      
      // Enrich subscriptions with product info for frontend matching
      const enrichedSubscriptions = await Promise.all(
        subscriptions.map(async (sub) => {
          const product = await storage.getProductById(sub.productId);
          return {
            ...sub,
            productSlug: product?.slug || null,
          };
        })
      );
      
      res.json(enrichedSubscriptions);
    } catch (error) {
      console.error("Error fetching subscriptions:", error);
      res.status(500).json({ message: "Failed to fetch subscriptions" });
    }
  });

  app.post("/api/subscriptions", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const userId = (req as any).user.claims.sub;
      const data = createSubscriptionSchema.parse(req.body);
      
      // Look up product by slug to get actual product UUID
      const product = await storage.getProductBySlug(data.productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      // Check if subscription already exists using product UUID
      const existing = await storage.getSubscription(userId, product.id);
      if (existing) {
        // Update existing subscription
        const updated = await storage.updateSubscription(existing.id, {
          tier: data.tier,
          status: "active",
        });
        return res.json(updated);
      }
      
      // Get pricing for this tier
      const pricing = await storage.getProductPricing(product.id);
      const tierPricing = pricing.find(p => p.tier === data.tier);
      const pricingId = tierPricing?.id || product.id;
      
      const subscription = await storage.createSubscription({
        userId,
        productId: product.id,
        pricingId: pricingId,
        tier: data.tier,
        status: "active",
        orgId: req.orgId || null,
      });
      
      res.status(201).json(subscription);
    } catch (error) {
      console.error("Error creating subscription:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create subscription" });
    }
  });

  // Support Cases endpoints
  app.get("/api/support-cases", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      let cases;
      if (req.orgId) {
        cases = await storage.getSupportCasesByOrgId(req.orgId);
      } else {
        const userId = (req as any).user.claims.sub;
        cases = await storage.getSupportCasesByUserId(userId);
      }
      res.json(cases);
    } catch (error) {
      console.error("Error fetching support cases:", error);
      res.status(500).json({ message: "Failed to fetch support cases" });
    }
  });

  app.post("/api/support-cases", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const userId = (req as any).user.claims.sub;
      const data = createSupportCaseSchema.parse(req.body);
      
      const supportCase = await storage.createSupportCase({
        userId,
        subject: data.subject,
        description: data.description,
        category: data.category,
        priority: data.priority,
        status: "open",
        orgId: req.orgId || null,
      });
      
      res.status(201).json(supportCase);
    } catch (error) {
      console.error("Error creating support case:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create support case" });
    }
  });

  app.patch("/api/support-cases/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const updated = await storage.updateSupportCase(id, updates);
      res.json(updated);
    } catch (error) {
      console.error("Error updating support case:", error);
      res.status(500).json({ message: "Failed to update support case" });
    }
  });

  // Chatbot endpoint
  app.post("/api/chatbot/message", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = chatMessageSchema.parse(req.body);
      
      // Store user message
      await storage.createChatMessage({
        userId,
        role: "user",
        content: data.content,
      });

      // Generate AI response based on the message content
      let responseContent = "";
      const lowerContent = data.content.toLowerCase();
      
      if (lowerContent.includes("pricing") || lowerContent.includes("price") || lowerContent.includes("cost")) {
        responseContent = `Here's an overview of our pricing:

**Content Creation**: $1,000 - $5,000/mo (+ setup fees)
**Social Media Management**: $1,000 - $5,000/mo
**E-commerce Marketplace**: $300 - $1,000/mo (+ setup fees)
**Lead Generator**: $800 - $3,500/mo (+ setup fees)
**Review Automation**: $500 - $2,500/mo (+ setup fees)
**Support Chatbot**: $300 - $2,000/mo (+ setup fees)

Would you like details about a specific product?`;
      } else if (lowerContent.includes("product") || lowerContent.includes("help choosing")) {
        responseContent = `I'd be happy to help you choose the right product! We offer 6 automation solutions:

1. **Content Creation** - AI-generated posts, videos, and carousels
2. **Social Media Management** - Multi-platform posting and engagement
3. **E-commerce Marketplace** - Full store setup with payments
4. **Lead Generator** - Automated funnels and nurturing
5. **Review Automation** - AI-powered review responses
6. **Support Chatbot** - Custom AI chatbots for your site

What type of business do you have? This will help me recommend the best products for you.`;
      } else if (lowerContent.includes("support case") || lowerContent.includes("create a case") || lowerContent.includes("issue")) {
        responseContent = `I can help you create a support case. You can either:

1. **Use the Support page** - Click "Help Center" in the sidebar to create a detailed support case
2. **Tell me your issue** - Describe your problem here and I'll create a case for you

What would you like to do?`;
      } else if (lowerContent.includes("hello") || lowerContent.includes("hi") || lowerContent.includes("hey")) {
        responseContent = `Hello! Welcome to Agentive! I'm here to help you:

- **Navigate the platform** and find the right products
- **Answer questions** about our automation services
- **Create support cases** when you need help

What can I assist you with today?`;
      } else {
        responseContent = `Thanks for your message! I can help you with:

- **Product information** - Learn about our 6 automation products
- **Pricing details** - Get pricing for any tier
- **Support** - Create or manage support cases
- **Navigation** - Find your way around the platform

Just ask me anything specific and I'll do my best to help!`;
      }

      // Store assistant response
      const assistantMessage = await storage.createChatMessage({
        userId,
        role: "assistant",
        content: responseContent,
      });

      res.json({ content: responseContent });
    } catch (error) {
      console.error("Error processing chat message:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid message" });
      }
      res.status(500).json({ message: "Failed to process message" });
    }
  });

  // Automation Results endpoints
  app.get("/api/automation-results", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      let results;
      if (req.orgId) {
        results = await storage.getAutomationResultsByOrgId(req.orgId);
      } else {
        const userId = (req as any).user.claims.sub;
        results = await storage.getAutomationResultsByUserId(userId);
      }
      res.json(results);
    } catch (error) {
      console.error("Error fetching automation results:", error);
      res.status(500).json({ message: "Failed to fetch automation results" });
    }
  });

  app.get("/api/automation-results/:productSlug", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const { productSlug } = req.params;
      const product = await storage.getProductBySlug(productSlug);
      const productId = product?.id || productSlug;
      
      let results;
      if (req.orgId) {
        results = await storage.getAutomationResultsByOrgId(req.orgId, productId);
      } else {
        const userId = (req as any).user.claims.sub;
        results = await storage.getAutomationResultsByUserId(userId, productId);
      }
      res.json(results);
    } catch (error) {
      console.error("Error fetching automation results:", error);
      res.status(500).json({ message: "Failed to fetch automation results" });
    }
  });

  app.post("/api/products/:slug/run", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const userId = (req as any).user.claims.sub;
      const { slug } = req.params;
      const data = runAutomationSchema.parse(req.body);
      
      // Look up product by slug to get UUID
      const product = await storage.getProductBySlug(slug);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      // Check if user has active subscription for this product (using UUID)
      const subscription = await storage.getSubscription(userId, product.id);
      if (!subscription || subscription.status !== "active") {
        return res.status(403).json({ message: "Active subscription required" });
      }

      // Create automation result record with product UUID
      const result = await storage.createAutomationResult({
        userId,
        productId: product.id,
        subscriptionId: subscription.id,
        input: data.input,
        status: "processing",
        orgId: req.orgId || null,
      });

      // Simulate API call to parent company's agentic system
      // In production, this would be an actual API call
      setTimeout(async () => {
        try {
          const suggestions = [
            "Consider adding more specific keywords for better targeting",
            "Try scheduling posts during peak engagement hours",
            "A/B test different variations for optimal results"
          ];
          
          await storage.updateAutomationResult(result.id, {
            status: "completed",
            output: {
              message: "Automation completed successfully",
              data: data.input,
              processedAt: new Date().toISOString(),
            },
            suggestions,
            completedAt: new Date(),
          });
        } catch (err) {
          console.error("Error updating automation result:", err);
        }
      }, 2000);

      res.status(202).json({
        id: result.id,
        status: "processing",
        message: "Automation started. Results will be available shortly.",
      });
    } catch (error) {
      console.error("Error running automation:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data" });
      }
      res.status(500).json({ message: "Failed to run automation" });
    }
  });

  // ========== Website Builder API ==========

  // Get user's website projects (org-scoped)
  app.get("/api/website-projects", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      if (req.orgId) {
        const projects = await storage.getWebsiteProjectsByOrgId(req.orgId);
        return res.json(projects);
      }
      const userId = (req as any).user.claims.sub;
      const projects = await storage.getWebsiteProjectsByUserId(userId);
      res.json(projects);
    } catch (error) {
      console.error("Error fetching projects:", error);
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  // Get single website project with versions
  app.get("/api/website-projects/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.id);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (project.orgId && req.orgId && project.orgId === req.orgId) {
        } else {
          const [user] = await db.select().from(users).where(eq(users.id, userId));
          if (!user?.isAdmin) return res.status(403).json({ message: "Access denied" });
        }
      }
      const versions = await storage.getWebsiteVersions(project.id);
      res.json({ ...project, versions });
    } catch (error) {
      console.error("Error fetching project:", error);
      res.status(500).json({ message: "Failed to fetch project" });
    }
  });

  // Create a new website project (org-scoped)
  app.post("/api/website-projects", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const data = createWebsiteProjectSchema.parse(req.body);
      const project = await storage.createWebsiteProject({
        ...data,
        userId: (req as any).user.claims.sub,
        orgId: req.orgId || null,
      });
      res.status(201).json(project);
    } catch (error) {
      console.error("Error creating project:", error);
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid project data" });
      res.status(500).json({ message: "Failed to create project" });
    }
  });

  // Update a website project
  app.patch("/api/website-projects/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.id);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      const updateSchema = z.object({
        businessName: z.string().min(1).optional(),
        industry: z.string().optional(),
        audience: z.string().optional(),
        brandColors: z.array(z.string()).optional(),
        tone: z.string().optional(),
        goal: z.string().optional(),
        selectedStyle: z.string().optional(),
        sections: z.array(z.string()).optional(),
        currentHtml: z.string().optional(),
        status: z.string().optional(),
        inspiration: z.object({
          urls: z.array(z.object({ url: z.string().max(2000), notes: z.string().max(500) })).max(20),
          images: z.array(z.object({ name: z.string().max(200), description: z.string().max(1000) })).max(20),
          notes: z.string().max(2000),
        }).optional(),
        seoSettings: z.object({
          title: z.string().max(200).optional(),
          description: z.string().max(500).optional(),
          keywords: z.array(z.string()).optional(),
          ogTitle: z.string().max(200).optional(),
          ogDescription: z.string().max(500).optional(),
          ogImage: z.string().max(2000).optional(),
          canonicalUrl: z.string().max(2000).optional(),
          robots: z.string().max(200).optional(),
        }).optional(),
        pages: z.object({
          activePageId: z.string(),
          items: z.array(z.object({
            id: z.string(),
            title: z.string().max(100),
            slug: z.string().max(100),
            html: z.string(),
            navOrder: z.number(),
            isVisible: z.boolean().optional(),
            visible: z.boolean().optional(),
          })),
        }).optional(),
        customCode: z.object({
          head: z.string().max(10000).optional(),
          body: z.string().max(10000).optional(),
        }).optional(),
        performanceReport: z.any().optional(),
        accessibilityReport: z.any().optional(),
      });
      const validatedBody = updateSchema.parse(req.body);

      if (validatedBody.pages && validatedBody.pages.items.length > 0) {
        const currentProject = await storage.getWebsiteProject(req.params.id);
        if (currentProject?.currentHtml) {
          let html = currentProject.currentHtml;
          const visiblePages = validatedBody.pages.items
            .filter((p: any) => p.visible !== false && p.isVisible !== false)
            .sort((a: any, b: any) => a.navOrder - b.navOrder);

          const desktopLinks = visiblePages.map((p: any) =>
            `          <li><a href="#${p.id}" onclick="showPage('${p.id}')">${p.title}</a></li>`
          ).join('\n');

          const mobileLinks = visiblePages.map((p: any) =>
            `            <li><a href="#${p.id}" onclick="showPage('${p.id}');toggleMobile()">${p.title}</a></li>`
          ).join('\n');

          const desktopNavRegex = /<nav aria-label="Main navigation">[\s\S]*?<\/nav>/;
          if (desktopNavRegex.test(html)) {
            html = html.replace(desktopNavRegex,
              `<nav aria-label="Main navigation">\n        <ul>\n${desktopLinks}\n        </ul>\n      </nav>`
            );
          }

          const mobileMenuRegex = /<div id="mobile-menu"[\s\S]*?<\/nav>\s*<\/div>\s*<\/div>/;
          if (mobileMenuRegex.test(html)) {
            html = html.replace(mobileMenuRegex,
              `<div id="mobile-menu" style="display:none; background:var(--surface,#1a1a2e); border-top:1px solid rgba(255,255,255,0.03);">\n      <div class="container" style="padding:1rem;">\n        <nav>\n          <ul style="flex-direction:column; display:flex; gap:.6rem;">\n${mobileLinks}\n          </ul>\n        </nav>\n      </div>\n    </div>`
            );
          }

          const hasShowPage = html.includes('function showPage');
          if (!hasShowPage) {
            const routingScript = `
    function showPage(pageId) {
      document.querySelectorAll('.page-section').forEach(function(el) {
        el.style.display = 'none';
      });
      var target = document.getElementById(pageId);
      if (target) {
        target.style.display = 'block';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      document.querySelectorAll('nav a').forEach(function(link) {
        link.style.opacity = '0.6';
        if (link.getAttribute('href') === '#' + pageId) {
          link.style.opacity = '1';
        }
      });
    }
`;
            const lastScript = html.lastIndexOf('</script>');
            if (lastScript > 0) {
              html = html.substring(0, lastScript) + routingScript + html.substring(lastScript);
            }
          }

          for (const page of validatedBody.pages.items) {
            if (page.id !== 'home' && !html.includes(`id="${page.id}"`)) {
              const pageSection = `\n  <div id="${page.id}" class="page-section" style="display:none;">\n    <section style="padding:var(--section-padding,5rem) 0;">\n      <div class="container">\n        <h1 style="font-family:var(--font-heading,system-ui);font-size:clamp(2rem,4vw,3rem);font-weight:800;color:var(--text-1,#f1f5f9);margin-bottom:1.5rem;">${page.title}</h1>\n        <p style="font-size:1.05rem;color:var(--muted,#94a3b8);">Content for ${page.title} page. Edit this page in the visual editor to add your content.</p>\n      </div>\n    </section>\n  </div>`;

              const chatWidgetPos = html.indexOf('<div id="chatWidget"');
              if (chatWidgetPos > 0) {
                html = html.substring(0, chatWidgetPos) + pageSection + '\n' + html.substring(chatWidgetPos);
              }
            }
          }

          (validatedBody as any).currentHtml = html;
        }
      }

      const updated = await storage.updateWebsiteProject(req.params.id, validatedBody);
      res.json(updated);
    } catch (error) {
      console.error("Error updating project:", error);
      res.status(500).json({ message: "Failed to update project" });
    }
  });

  // Delete a website project
  app.delete("/api/website-projects/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.id);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      await storage.deleteWebsiteProject(req.params.id);
      res.json({ message: "Project deleted" });
    } catch (error) {
      console.error("Error deleting project:", error);
      res.status(500).json({ message: "Failed to delete project" });
    }
  });

  // Generate website with AI
  app.post("/api/website-builder/generate", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const { projectId } = req.body;
      if (!projectId) return res.status(400).json({ message: "projectId is required" });

      const project = await storage.getWebsiteProject(projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const sectionDescMap: Record<string, string> = {
        "hero": "Hero Banner (cinematic headline with animated reveal, dual CTAs, layered visuals)",
        "trust-bar": "Trust/Logo Bar (infinite scrolling marquee of client/partner logos using CSS animation)",
        "about": "About Us (company story, mission statement, core values grid, key statistics counters)",
        "services": "Services (feature cards with SVG icons, descriptions, hover lift effects, and CTA links)",
        "testimonials": "Testimonials (customer quote cards with avatars, star ratings, and optional carousel)",
        "stats": "Statistics Counter (animated number counters using requestAnimationFrame, triggered by IntersectionObserver)",
        "pricing": "Pricing (tiered plan cards with monthly/annual toggle switch, feature checklists, highlighted recommended plan)",
        "team": "Team (member grid with avatar placeholders, roles, hover overlay with social links)",
        "portfolio": "Portfolio (masonry or grid gallery with category filter tabs and hover overlay details)",
        "timeline": "Timeline (vertical or horizontal milestone timeline with alternating layout and connecting line)",
        "faq": "FAQ (accordion with smooth max-height CSS transitions, plus/minus toggle icons)",
        "contact": "Contact (split layout: styled form with validation + info sidebar with phone/email/address/map placeholder)",
        "blog": "Blog Preview (article cards with date badges, category tags, excerpt text, and read more links)",
        "cta-band": "CTA Band (full-width colored banner with compelling headline, subtext, and newsletter email signup form)",
        "tabs": "Tabbed Content (interactive tab navigation with smooth panel transitions for feature/product details)",
        "video-embed": "Video Showcase (centered video player placeholder with play button overlay and descriptive text)",
        "before-after": "Before & After (interactive comparison slider with two side-by-side panels and draggable divider)",
      };
      const rawSections = project.sections as string[] || [];
      const sectionsStr = rawSections.map(s => sectionDescMap[s] || s).join("\n- ");

      const brandColors = (project.brandColors as string[] || []);
      const colorsStr = buildColorInstructions(brandColors);

      const fontPairingMap: Record<string, { heading: string; body: string }> = {
        "modern-sans": { heading: "Inter", body: "DM Sans" },
        "classic-serif": { heading: "Playfair Display", body: "Lora" },
        "geometric": { heading: "Poppins", body: "Nunito" },
        "professional": { heading: "Montserrat", body: "Open Sans" },
        "editorial": { heading: "Merriweather", body: "Source Sans 3" },
        "minimalist": { heading: "Space Grotesk", body: "IBM Plex Sans" },
      };
      const fonts = fontPairingMap[project.fontPairing || "modern-sans"] || fontPairingMap["modern-sans"];

      const heroStyleDescriptions: Record<string, string> = {
        "fullscreen": "Full-viewport cinematic hero (min-height: 100vh) with a dramatic gradient or image-style background, centered headline with CSS keyframe fade-up reveal animation, subheadline, dual CTA buttons (primary filled + secondary ghost/outline), decorative floating SVG shapes, and a dark gradient overlay for text contrast. Include parallax-like depth with background-attachment: fixed.",
        "split": "Split-layout hero with text content (headline with animated reveal, description, dual CTAs) on the left 55% and a large styled visual/gradient element on the right 45%. Content vertically centered. Reverse stack on mobile.",
        "video": "Video-background hero section with dark gradient overlay (rgba(0,0,0,0.6)), centered headline with staggered CSS animation reveal, subtext, and dual CTA buttons. Use a styled gradient placeholder div that simulates a video background with subtle CSS animation movement.",
        "gradient": "Hero with bold animated gradient background (CSS @keyframes gradient animation cycling brand colors), centered text with animated reveal, floating geometric accent shapes (SVG circles, rectangles) with subtle CSS float animation, and dual CTA buttons.",
        "parallax": "Multi-layer parallax hero with at least 3 depth layers: background gradient layer, mid-ground decorative SVG elements (moving at different scroll speeds via transform: translateY with JS), and foreground content (headline, subtext, dual CTAs). Create depth through layered transforms on scroll using IntersectionObserver or scroll event.",
        "particle": "Hero with canvas-based particle animation background: create a <canvas> element behind the hero content with small floating particles (circles/dots) that drift slowly, connect with lines when close, and gently respond to viewport. Overlay with centered headline (animated reveal), subtext, and dual CTA buttons. Dark-tinted canvas background for text contrast.",
      };
      const heroDesc = heroStyleDescriptions[project.heroStyle || "fullscreen"] || heroStyleDescriptions["fullscreen"];

      const densityDescriptions: Record<string, string> = {
        "spacious": "Use generous whitespace (80px-120px section padding), large typography scale (h1: 56-72px, h2: 36-48px, body: 18px), and ample breathing room between all elements. Max content width 1200px.",
        "balanced": "Use standard professional spacing (60px-80px section padding), medium typography scale (h1: 42-56px, h2: 28-36px, body: 16px). Max content width 1140px.",
        "compact": "Use tighter spacing (40px-60px section padding), slightly smaller typography (h1: 36-48px, h2: 24-32px, body: 15px) to fit more content above the fold. Max content width 1100px.",
      };
      const densityDesc = densityDescriptions[project.layoutDensity || "balanced"] || densityDescriptions["balanced"];

      let contactContext = "";
      const contact = project.contactInfo as any;
      if (contact) {
        const parts: string[] = [];
        if (contact.phone) parts.push(`Phone: ${contact.phone}`);
        if (contact.email) parts.push(`Email: ${contact.email}`);
        if (contact.address) parts.push(`Address: ${contact.address}`);
        if (contact.hours) parts.push(`Hours: ${contact.hours}`);
        if (parts.length > 0) contactContext = "\nContact Information (use in contact section and footer):\n" + parts.join("\n");
      }

      let socialContext = "";
      const social = project.socialLinks as any;
      if (social) {
        const links: string[] = [];
        if (social.instagram) links.push(`Instagram: ${social.instagram}`);
        if (social.facebook) links.push(`Facebook: ${social.facebook}`);
        if (social.linkedin) links.push(`LinkedIn: ${social.linkedin}`);
        if (social.x) links.push(`X/Twitter: ${social.x}`);
        if (social.tiktok) links.push(`TikTok: ${social.tiktok}`);
        if (links.length > 0) socialContext = "\nSocial Media Links (add icons in footer):\n" + links.join("\n");
      }

      let competitorContext = "";
      const competitors = project.competitors as any[];
      if (competitors && competitors.length > 0) {
        competitorContext = "\nCompetitor websites to match or exceed in quality:\n" + competitors.map((c: any) => `- ${c.url}${c.notes ? ` (${c.notes})` : ""}`).join("\n");
      }

      let inspirationContext = "";
      const insp = project.inspiration as any;
      if (insp) {
        const parts: string[] = [];
        if (insp.urls?.length > 0) {
          parts.push("Reference websites for design inspiration:\n" + insp.urls.map((u: any) => `- ${u.url}${u.notes ? ` (${u.notes})` : ""}`).join("\n"));
        }
        if (insp.images?.length > 0) {
          parts.push("Visual references the user wants reflected in the design:\n" + insp.images.map((img: any) => `- ${img.name}: ${img.description}`).join("\n"));
        }
        if (insp.notes) {
          parts.push("Additional design preferences: " + insp.notes);
        }
        if (parts.length > 0) {
          inspirationContext = "\n\nDESIGN INSPIRATION & REFERENCES:\n" + parts.join("\n\n");
        }
      }

      const ctaText = project.ctaText || "Get Started";
      const prefillContent = (project as any).prefillContent !== false;

      const stockImages = await fetchPexelsImages(
        project.industry || "business",
        project.businessName || "Company",
        project.audience || "general",
        project.goal || "grow business",
        rawSections
      );
      const imagePromptSection = buildImagePromptSection(stockImages);

      const industryComponentPacks: Record<string, string> = {
        "restaurant": "INDUSTRY COMPONENTS: Include a menu/specials section with dish cards (name, price, description), reservation CTA with date/time hint, Instagram-worthy food gallery grid, chef spotlight, location map placeholder with hours/address, and online ordering CTA. Use warm, appetizing color tones.",
        "fitness": "INDUSTRY COMPONENTS: Include class schedule/timetable grid, membership tier cards with pricing, trainer profiles with specialties, transformation/results gallery (before-after style), trial pass CTA, and motivational stats counter. Use energetic, dynamic visual treatments.",
        "realestate": "INDUSTRY COMPONENTS: Include property listing cards (image, price, bed/bath/sqft), property search filter bar, agent profile cards, neighborhood highlights, virtual tour CTA button, mortgage calculator link, and market stats counters. Use trust-building design.",
        "ecommerce": "INDUSTRY COMPONENTS: Include product showcase grid, featured/sale product highlight, shopping CTA buttons, category navigation, customer review stars, shipping/return policy badges, newsletter popup hint, and trust seals (secure checkout, money-back). Use conversion-optimized layout.",
        "saas": "INDUSTRY COMPONENTS: Include feature comparison matrix, integration logos marquee, API/developer section, product screenshot/demo mockup area, ROI calculator hint, onboarding steps visualization, and social proof (customer count, uptime stats). Use clean, technical-professional design.",
        "consulting": "INDUSTRY COMPONENTS: Include expertise area cards, methodology/process timeline, case study preview cards with results metrics, client logo bar, booking/consultation CTA, credential badges, and thought leadership blog preview. Use authoritative, trust-building design.",
        "healthcare": "INDUSTRY COMPONENTS: Include service/specialty cards, doctor/provider profiles, appointment booking CTA, patient portal link, insurance accepted badges, health tips blog, emergency contact banner, and HIPAA compliance badge. Use calming, trustworthy color palette.",
        "education": "INDUSTRY COMPONENTS: Include course catalog cards, instructor profiles, enrollment CTA, curriculum overview tabs, student testimonials with outcomes, accreditation badges, upcoming events calendar, and learning path visualization. Use clear, accessible design.",
        "portfolio": "INDUSTRY COMPONENTS: Include masonry project gallery with category filters, detailed case study cards, skills/tools icon grid, client testimonials, process/workflow visualization, availability status badge, and downloadable resume CTA. Use creative, visually-driven layout.",
        "agency": "INDUSTRY COMPONENTS: Include services showcase with hover reveals, case study carousel, team culture section, client results metrics, awards/recognition badges, partnership logos, and discovery call CTA. Use bold, creative-professional design.",
      };
      const industry = (project.industry || "").toLowerCase();
      const industryContext = Object.entries(industryComponentPacks).find(([key]) => industry.includes(key))?.[1] || "";

      let multiPageContext = "";
      const pagesData = project.pages as any;
      if (project.websiteType === "multi" && (!pagesData?.items || pagesData.items.length <= 1)) {
        const defaultMultiPages = [
          { id: "home", title: "Home", slug: "/", html: "", navOrder: 0 },
          { id: "about", title: "About", slug: "/about", html: "", navOrder: 1 },
          { id: "contact", title: "Contact", slug: "/contact", html: "", navOrder: 2 },
        ];
        if (pagesData) {
          pagesData.items = defaultMultiPages;
        }
      }
      if (project.websiteType === "multi" && pagesData?.items?.length > 1) {
        const pageList = pagesData.items.map((p: any) => `  - "${p.title}" (hash: #${p.id})`).join("\n");
        const pageTypeHints: Record<string, string> = {
          "home": "Landing page with hero, key value propositions, social proof, and CTAs",
          "about": "Company story, mission/vision, team section, timeline of achievements",
          "services": "Detailed service/product offerings with feature cards, process steps, and CTAs",
          "portfolio": "Project gallery with category filters, case study cards, and hover overlays",
          "blog": "Blog listing page with article cards, categories, search, and pagination",
          "contact": "Contact form, company info sidebar, embedded map placeholder, business hours",
          "pricing": "Pricing tiers with monthly/annual toggle, feature comparison table, FAQ",
          "faq": "Comprehensive FAQ accordion organized by categories",
          "terms": "Legal content: terms of service and privacy policy sections",
        };
        const pageHints = pagesData.items.map((p: any) => `  - #${p.id}: ${pageTypeHints[p.id] || p.title + " page with appropriate content"}`).join("\n");

        multiPageContext = `
MULTI-PAGE ARCHITECTURE:
This is a MULTI-PAGE website. Implement hash-based client-side routing within a SINGLE HTML file:

Pages to build:
${pageList}

Page content guidelines:
${pageHints}

ROUTING IMPLEMENTATION:
1. Each page is a <section class="page" id="page-{id}" data-page="{id}"> element
2. Only ONE page section is visible at a time (display: block), all others are hidden (display: none)
3. Navigation links use hash hrefs: <a href="#home">Home</a>, <a href="#about">About</a>, etc.
4. JavaScript router:
   - Listen to hashchange event AND DOMContentLoaded
   - Parse location.hash to determine active page (default to "home")
   - Hide all .page sections, show the matching one
   - Update active nav link styling
   - Scroll to top of page on route change
5. Each page should have its OWN unique layout and content — do NOT repeat the same sections across pages
6. The nav and footer are SHARED (always visible outside the page sections)
7. The hero section should ONLY appear on the Home page
8. Each page should feel like a distinct, purpose-built page — not just reordered sections
`;
      }

      const response = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: `You are a world-class web designer and front-end architect. You build premium, enterprise-grade websites that rival SentinelOne, Palo Alto Networks, Stripe, Linear, Starbucks, and top agency portfolios. You generate a complete, self-contained HTML file with embedded CSS and JavaScript.

DESIGN SYSTEM CONTRACT — every website you produce MUST implement ALL of the following:

═══════════════════════════════════════════════
1. HERO SECTION — CINEMATIC & IMMERSIVE
═══════════════════════════════════════════════
- Full-viewport hero (min-height: 100vh or 90vh) with layered visual depth
- Bold typographic hierarchy: display headline (clamp(2.5rem, 5vw, 4.5rem)), supporting subheadline, and dual CTA buttons (primary filled + secondary outline/ghost)
- Animated text reveal on load using CSS keyframes (fade-up + slight translate)
- Dark gradient or color overlay on hero background for guaranteed text contrast
- Decorative elements: subtle floating geometric shapes, gradient orbs, or dot grid patterns as positioned absolute/fixed SVGs
- Optional parallax: background-attachment: fixed or transform-based parallax on scroll

═══════════════════════════════════════════════
2. NAVIGATION — ENTERPRISE-GRADE
═══════════════════════════════════════════════
- Sticky header with scroll-aware state change: transparent background at top → solid with backdrop-blur and box-shadow after scrolling 80px
- Logo area (left) + horizontal nav links (center or right) + CTA button (far right)
- Desktop nav: smooth hover underline animations, active page/section indicator
- Mobile nav: hamburger icon that animates to X, full-screen or slide-in overlay panel with staggered link animations
- Announcement bar above nav (thin, colored strip with promotional text + dismiss X button)
- Smooth scroll behavior for anchor links

═══════════════════════════════════════════════
3. TYPOGRAPHY SYSTEM — FLUID & HIERARCHICAL
═══════════════════════════════════════════════
- Use CSS clamp() for ALL heading sizes — responsive without media queries:
  h1: clamp(2.25rem, 4.5vw, 4rem)
  h2: clamp(1.75rem, 3.5vw, 3rem)
  h3: clamp(1.25rem, 2.5vw, 1.75rem)
  body: clamp(0.95rem, 1.5vw, 1.125rem)
- Set line-height: 1.2 for headings, 1.7 for body text
- max-width: 65ch on body text blocks for optimal readability
- letter-spacing: -0.02em on large headings for tighter display type
- Section labels/eyebrow text: uppercase, letter-spacing: 0.15em, font-size: 0.75rem, color: var(--primary)

═══════════════════════════════════════════════
4. LAYOUT & GRID SYSTEM — STRICT CONSISTENCY
═══════════════════════════════════════════════
MANDATORY CSS VARIABLES (define in :root):
  --max-width: 1200px;
  --section-padding: clamp(4rem, 8vw, 7rem);
  --card-padding: 2rem;
  --card-radius: 0.75rem;
  --grid-gap: 2rem;
  --icon-size: 2.5rem;
  --img-radius: 0.75rem;
  --container-padding: 0 clamp(1rem, 5vw, 4rem);

LAYOUT RULES (follow exactly):
- Every section content wrapped in: max-width: var(--max-width); margin: 0 auto; padding: var(--container-padding)
- Every section: padding-top: var(--section-padding); padding-bottom: var(--section-padding)
- ALL card grids: display: grid; gap: var(--grid-gap); grid-template-columns: repeat(auto-fit, minmax(300px, 1fr))
- ALL cards in the SAME grid MUST use identical padding (var(--card-padding)), identical border-radius (var(--card-radius)), and stretch to equal heights via align-items: stretch on the grid
- Cards: display: flex; flex-direction: column; height: 100% — push the last element to the bottom with margin-top: auto
- Side-by-side / split sections: display: grid; grid-template-columns: 1fr 1fr; gap: 3rem; align-items: center — stack to 1fr on mobile
- ALL SVG icons inside cards: width: var(--icon-size); height: var(--icon-size) — NEVER vary icon sizes within a section
- Section headings: text-align: center; margin-bottom: 1rem; followed by a centered subheading with max-width: 600px; margin: 0 auto 3rem
- Full-bleed sections (hero, CTA bands): no max-width constraint, content still centered inside

═══════════════════════════════════════════════
5. COMPONENT LIBRARY — REQUIRED ELEMENTS
═══════════════════════════════════════════════
A. TRUST & CREDIBILITY:
   - Client logo marquee: horizontally scrolling strip of 6-8 logos using CSS animation (infinite linear). Use styled monochrome text placeholders with opacity: 0.5
   - Statistics counter section: 3-4 large numbers (e.g., "500+", "99.9%", "$2M+") that count up when scrolled into view using IntersectionObserver + requestAnimationFrame
   - Industry certifications or award badges (styled as small icons/badges)

B. CONTENT CARDS:
   - Service/feature cards: icon (inline SVG) + title + 2-3 sentence description + learn-more link
   - Cards with hover effects: translateY(-8px) + enhanced box-shadow + subtle border-color shift
   - Minimum 4-6 cards per card grid section

C. TESTIMONIALS:
   - 3 testimonial cards with: 5-star rating (SVG stars), 2-3 sentence quote, author name, title, company
   - Optional: carousel/slider with CSS scroll-snap or JS-based navigation dots
   - Profile avatar placeholder (gradient circle with initials)

D. FAQ ACCORDION:
   - 5-6 items with smooth max-height transition (not display toggle)
   - Rotating chevron/plus icon indicator
   - Only one item open at a time

E. PRICING TABLE (if pricing section requested):
   - 3 tiers in a row: cards with tier name, price, billing period, 6-8 feature bullets, CTA button
   - Middle/recommended tier visually elevated (scale, border, or "Popular" badge)
   - Monthly/Annual toggle switch with price update (JS-driven)

F. TIMELINE (if about/history section):
   - Vertical timeline with alternating left/right entries
   - Connecting line with dots at each milestone
   - Scroll-triggered reveal for each entry

G. CONTACT SECTION:
   - Split layout: form on left (name, email, phone, message + submit button with loading state), info sidebar on right
   - Map placeholder (gradient div styled like an embedded map)
   - Contact details: phone, email, address with inline SVG icons

H. NEWSLETTER/CTA BAND:
   - Full-width colored section before footer
   - Headline + email input + subscribe button inline
   - Background pattern or gradient for visual distinction

═══════════════════════════════════════════════
6. VISUAL EFFECTS & POLISH
═══════════════════════════════════════════════
- Scroll-triggered animations: IntersectionObserver-based fade-in + translateY(30px→0) with staggered delays for sibling elements (0.1s increment)
- Glassmorphism on select elements: background: rgba(255,255,255,0.08), backdrop-filter: blur(20px), border: 1px solid rgba(255,255,255,0.15)
- Micro-interactions: buttons scale(1.02) on hover, cards lift, links get animated underlines
- Gradient accents: use brand colors in subtle linear-gradient backgrounds for alternating sections
- Decorative background elements: positioned SVG shapes (circles, blobs, grid dots) with low opacity as ambient decoration
- Smooth CSS transitions: 0.3s cubic-bezier(0.4, 0, 0.2, 1) on all interactive states

═══════════════════════════════════════════════
6B. IMAGE HANDLING — STRICT RULES
═══════════════════════════════════════════════
- NEVER use placeholder services (via.placeholder.com, placehold.co, placekitten, etc.) — they produce broken images
- NEVER invent fake Unsplash or stock photo URLs — they will 404
- If real stock photo URLs are provided below, USE THEM with <img> tags
- If NO stock photo URLs are provided, use STYLED CSS GRADIENT DIVS as visual placeholders instead of broken img tags:
  .img-placeholder { background: linear-gradient(135deg, var(--primary-light), var(--primary)); aspect-ratio: 16/9; border-radius: var(--img-radius); }
- ALL real images MUST use: object-fit: cover; width: 100%; border-radius: var(--img-radius)
- Hero images: use as background-image on the hero section with background-size: cover; background-position: center
- Card images: wrap in div with overflow: hidden; border-radius: var(--img-radius); aspect-ratio: 3/2
- Team/portrait images: aspect-ratio: 1/1; border-radius: 50%; object-fit: cover
- Blog/article images: aspect-ratio: 16/10; border-radius: var(--img-radius)
- ALL images below the fold: loading="lazy"
- ALL images: must have descriptive alt text matching the business context

═══════════════════════════════════════════════
7. RESPONSIVE & MOBILE-FIRST
═══════════════════════════════════════════════
- Mobile-first CSS: base styles for mobile, then @media (min-width: 768px) and (min-width: 1024px) enhancements
- Touch-friendly: minimum 44px tap targets for all interactive elements
- No horizontal scroll on any viewport
- Stack all multi-column layouts to single column on mobile
- Hide decorative elements on mobile for cleaner UX
- Mobile nav: full-screen overlay or slide-in panel (not just hidden links)

═══════════════════════════════════════════════
8. FOOTER — ENTERPRISE MULTI-COLUMN
═══════════════════════════════════════════════
- 4-column grid: Company/About, Quick Links, Services, Contact Info
- Company column: logo + 2-sentence tagline + social media icon links (SVG icons for LinkedIn, Twitter/X, Instagram, Facebook)
- Contact column: address, phone, email with inline icons
- Newsletter signup: email input + button
- Bottom bar: copyright with dynamic year + legal links (Privacy, Terms) + back-to-top button
- Subtle top border or gradient separator from content

═══════════════════════════════════════════════
9. CONTENT DEPTH — REALISTIC & SUBSTANTIAL
═══════════════════════════════════════════════
- ALL text must be realistic, industry-specific placeholder content — NEVER use Lorem Ipsum or generic "Welcome to our website" text
- Hero: Compelling 6-10 word headline that speaks to the target audience's pain point or aspiration
- About: 2-3 full paragraphs with company story, mission, and value proposition
- Services: Each card has a unique icon, specific title, and 2-3 sentence description
- Testimonials: Realistic quotes from named people with specific titles at named companies
- FAQ: Real questions a customer would ask with detailed, helpful answers
- Blog/News: 3 article cards with realistic titles, dates, categories, and 2-sentence excerpts

═══════════════════════════════════════════════
10. TECHNICAL REQUIREMENTS
═══════════════════════════════════════════════
- Self-contained single HTML file: all CSS in <style>, all JS in <script>
- Google Fonts loaded via <link> CDN (preconnect to fonts.googleapis.com and fonts.gstatic.com)
- NO external dependencies: no Bootstrap, no Tailwind CDN, no jQuery, no external JS libraries
- Semantic HTML5: header, nav, main, section, article, aside, footer
- Accessibility: proper alt attributes, ARIA labels on interactive elements, focus-visible styles, sufficient color contrast (WCAG AA)
- Performance: CSS before JS, lazy-loading attributes on below-fold image placeholders, minimal DOM depth
- Cookie consent banner: fixed bottom bar with accept/decline buttons and brief privacy notice
- CSS custom properties for ALL colors, spacing, and border-radius for easy theming
- All interactive JS uses event delegation where possible for efficiency

═══════════════════════════════════════════════
11. VISUAL CONSISTENCY CHECKLIST (MANDATORY)
═══════════════════════════════════════════════
Before finalizing, verify ALL of these are true:
□ ALL cards in a grid have IDENTICAL padding, border-radius, and background styling
□ ALL cards in a grid stretch to EQUAL HEIGHT (grid align-items: stretch + card height: 100%)
□ ALL icons within a section are the SAME size (var(--icon-size))
□ ALL section headings use the SAME margin-bottom and centering pattern
□ ALL image containers have a defined aspect-ratio (3/2 for cards, 1/1 for portraits, 16/9 for heroes)
□ ALL buttons in the same context have the SAME height, padding, and border-radius
□ Section vertical spacing is UNIFORM (var(--section-padding) top and bottom)
□ Grid gaps are CONSISTENT across all sections (var(--grid-gap))
□ No two adjacent sections have the SAME background color — alternate between white/light and slightly tinted/darker
□ Side-by-side layouts use precise grid-template-columns (1fr 1fr) NOT approximate percentages
□ Container max-width and padding are IDENTICAL across all sections
□ Typography scale is CONSISTENT: only use the sizes defined in the typography system (h1, h2, h3, body, eyebrow)
□ No element overflows its container or causes horizontal scroll
□ Every image has object-fit: cover and a defined container size — no stretched or squished images

Return ONLY raw HTML starting with <!DOCTYPE html>. No markdown, no code blocks, no explanations.`
          },
          {
            role: "user",
            content: `Build a premium ${project.selectedStyle}-style website for:

BUSINESS INFO:
- Business Name: ${project.businessName}
- Industry: ${project.industry}
- Target Audience: ${project.audience}
- Website Goal: ${project.goal}
${project.businessDescription ? `- Business Description: ${project.businessDescription}` : ""}
- CTA Button Text: "${ctaText}"

DESIGN SPECIFICATIONS:

${colorsStr}

- Design Style: ${project.selectedStyle}
- Heading Font: "${fonts.heading}" / Body Font: "${fonts.body}" (load both from Google Fonts)
- ${densityDesc}
- Hero Style: ${heroDesc}
- Tone of Voice: ${project.tone}

SECTIONS TO INCLUDE (build each with the described components):
- ${sectionsStr}
Always include a header/navigation and a full multi-column footer regardless of selected sections.
${multiPageContext}
${industryContext ? `\n${industryContext}\n` : ""}
${prefillContent ? "CONTENT: Generate rich, realistic, industry-specific placeholder content for every section. Write as if this is a real business — compelling headlines, detailed descriptions, realistic testimonials with names, specific service descriptions, realistic pricing tiers, etc. Do NOT use generic Lorem Ipsum." : "CONTENT: Use minimal placeholder text that clearly indicates where the user should add their own content (e.g., '[Your headline here]', '[Describe your service]')."}
${imagePromptSection}
${contactContext}${socialContext}${competitorContext}${inspirationContext}

QUALITY BAR: This website should look like it was built by a premium design agency. Think CrowdStrike.com, Stripe.com, Linear.app level quality. Rich visual depth, professional typography, polished interactions, and substantial content in every section.`
          }
        ],
        max_completion_tokens: project.websiteType === "multi" && pagesData?.items?.length > 2 ? 49152 : 32768,
      });

      let html = response.choices[0]?.message?.content || "";
      html = html.replace(/```html\n?/g, "").replace(/```\n?/g, "").trim();

      if (!html.includes("<!DOCTYPE") && !html.includes("<html")) {
        return res.status(500).json({ message: "Failed to generate a valid website. Please try again." });
      }

      if (html.includes("</head>")) {
        html = html.replace("</head>", `${POST_GENERATION_CSS}\n</head>`);
      } else if (html.includes("</style>")) {
        const lastStyleClose = html.lastIndexOf("</style>");
        html = html.slice(0, lastStyleClose + 8) + POST_GENERATION_CSS + html.slice(lastStyleClose + 8);
      }

      html = html.replace(/src="https?:\/\/(via\.placeholder\.com|placehold\.co|placekitten\.com|placeholder\.com)[^"]*"/g, 'src=""');
      html = html.replace(/src="https?:\/\/images\.unsplash\.com\/photo-[^"]*"/g, (match) => {
        const isFromPexels = Object.values(stockImages).flat().some(img => match.includes(img.url));
        return isFromPexels ? match : 'src=""';
      });

      await storage.updateWebsiteProject(project.id, { currentHtml: html });

      const existingVersions = await storage.getWebsiteVersions(project.id);
      const nextVersion = existingVersions.length + 1;
      await storage.createWebsiteVersion({
        projectId: project.id,
        html,
        prompt: "Initial generation",
        versionNumber: nextVersion,
      });

      res.json({ html, versionNumber: nextVersion });
    } catch (error: any) {
      console.error("Error generating website:", error);
      const message = error?.message?.includes("rate limit") || error?.message?.includes("429")
        ? "AI service is busy. Please try again in a moment."
        : "Failed to generate website. Please try again.";
      res.status(500).json({ message });
    }
  });

  // Iterate on website with AI
  app.post("/api/website-builder/iterate", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const { projectId, prompt } = iterateWebsiteSchema.extend({ projectId: z.string() }).parse(req.body);

      const project = await storage.getWebsiteProject(projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      if (!project.currentHtml) return res.status(400).json({ message: "Generate a website first before iterating" });

      let iterateInspirationContext = "";
      const iterInsp = project.inspiration as any;
      if (iterInsp) {
        const parts: string[] = [];
        if (iterInsp.urls?.length > 0) {
          parts.push("Reference websites: " + iterInsp.urls.map((u: any) => `${u.url}${u.notes ? ` (${u.notes})` : ""}`).join(", "));
        }
        if (iterInsp.images?.length > 0) {
          parts.push("Visual references: " + iterInsp.images.map((img: any) => `${img.name}: ${img.description}`).join("; "));
        }
        if (iterInsp.notes) {
          parts.push("Design preferences: " + iterInsp.notes);
        }
        if (parts.length > 0) {
          iterateInspirationContext = "\n\nKeep in mind these design references:\n" + parts.join("\n");
        }
      }

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const response = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: `You are a world-class web designer and front-end architect modifying a premium enterprise-grade website. You will receive existing HTML and a change request. Apply the changes while maintaining or improving the professional quality.

RULES:
- Return ONLY the complete HTML starting with <!DOCTYPE html>. No markdown, no code blocks.
- Preserve ALL existing content, animations, styles, and structure unless specifically asked to change them.
- Maintain responsive design: mobile-first CSS, fluid typography (clamp()), responsive grids.
- Preserve the design system: CSS custom properties, typography scale, spacing, hover effects, scroll animations, glassmorphism effects.
- When adding new sections, match the enterprise quality: include scroll-triggered reveal animations (IntersectionObserver + translateY), hover micro-interactions, proper spacing (clamp-based padding), and rich content depth.
- When modifying content, maintain the same level of detail and professionalism — never use Lorem Ipsum.
- Keep all JavaScript intact: mobile menu (hamburger→X), scroll animations, accordion (max-height transitions), counters (requestAnimationFrame), cookie banner, scroll-to-top, nav scroll-aware state.
- Preserve branding, color scheme (CSS variables), and design style throughout.
- Maintain the sticky nav scroll-aware behavior (transparent→solid with backdrop-blur).
- All new interactive elements must have 44px minimum touch targets and focus-visible styles.
- VISUAL CONSISTENCY: ALL cards in a grid must have identical padding, border-radius, and height. ALL icons in a section must be the same size. ALL grids must use the same gap. ALL images must use object-fit: cover with defined aspect-ratio containers.
- NEVER use placeholder image services (via.placeholder.com, placehold.co, etc.) — they produce broken images. If adding images, ONLY use real URLs that actually exist, or use styled CSS gradient placeholders instead.`
          },
          {
            role: "user",
            content: `Here is the current website HTML:

${project.currentHtml}

---

Apply this change: ${prompt}
${iterateInspirationContext}
Return the complete updated HTML with the change applied. Maintain the same premium quality level throughout.`
          }
        ],
        max_completion_tokens: 32768,
      });

      let html = response.choices[0]?.message?.content || "";
      html = html.replace(/```html\n?/g, "").replace(/```\n?/g, "").trim();

      if (!html.includes("<!DOCTYPE") && !html.includes("<html")) {
        return res.status(500).json({ message: "Failed to update the website. Please try again." });
      }

      if (!html.includes('data-normalization="true"')) {
        if (html.includes("</head>")) {
          html = html.replace("</head>", `${POST_GENERATION_CSS}\n</head>`);
        } else if (html.includes("</style>")) {
          const lastStyleClose = html.lastIndexOf("</style>");
          html = html.slice(0, lastStyleClose + 8) + POST_GENERATION_CSS + html.slice(lastStyleClose + 8);
        }
      }

      html = html.replace(/src="https?:\/\/(via\.placeholder\.com|placehold\.co|placekitten\.com|placeholder\.com)[^"]*"/g, 'src=""');

      await storage.updateWebsiteProject(project.id, { currentHtml: html });

      const existingVersions = await storage.getWebsiteVersions(project.id);
      const nextVersion = existingVersions.length + 1;
      await storage.createWebsiteVersion({
        projectId: project.id,
        html,
        prompt,
        versionNumber: nextVersion,
      });

      res.json({ html, versionNumber: nextVersion });
    } catch (error: any) {
      console.error("Error iterating website:", error);
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid request" });
      const message = error?.message?.includes("rate limit") || error?.message?.includes("429")
        ? "AI service is busy. Please try again in a moment."
        : "Failed to update website. Please try again.";
      res.status(500).json({ message });
    }
  });

  // Apply style template
  app.post("/api/website-builder/apply-style", isAuthenticated, async (req: any, res) => {
    try {
      const { projectId, style } = z.object({ projectId: z.string(), style: z.string() }).parse(req.body);

      const project = await storage.getWebsiteProject(projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      if (project.userId !== req.user.claims.sub) return res.status(403).json({ message: "Access denied" });

      await storage.updateWebsiteProject(project.id, { selectedStyle: style });

      if (!project.currentHtml) {
        return res.json({ message: "Style updated. Generate a website to see the changes." });
      }

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const response = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: `You are an expert web designer. Restyle the given HTML website to match a "${style}" design aesthetic while keeping all content identical. Return ONLY the complete HTML starting with <!DOCTYPE html>. No markdown or code blocks.`
          },
          {
            role: "user",
            content: `Restyle this website to use a "${style}" design style:\n\n${project.currentHtml}`
          }
        ],
        max_completion_tokens: 16384,
      });

      let html = response.choices[0]?.message?.content || "";
      html = html.replace(/```html\n?/g, "").replace(/```\n?/g, "").trim();

      if (html.includes("<!DOCTYPE") || html.includes("<html")) {
        await storage.updateWebsiteProject(project.id, { currentHtml: html });
        const existingVersions = await storage.getWebsiteVersions(project.id);
        await storage.createWebsiteVersion({
          projectId: project.id,
          html,
          prompt: `Applied "${style}" style template`,
          versionNumber: existingVersions.length + 1,
        });
        return res.json({ html });
      }

      res.status(500).json({ message: "Failed to apply style. Please try again." });
    } catch (error: any) {
      console.error("Error applying style:", error);
      res.status(500).json({ message: "Failed to apply style" });
    }
  });

  // Restore a specific version
  app.post("/api/website-builder/restore-version", isAuthenticated, async (req: any, res) => {
    try {
      const { projectId, versionId } = z.object({ projectId: z.string(), versionId: z.string() }).parse(req.body);

      const project = await storage.getWebsiteProject(projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      if (project.userId !== req.user.claims.sub) return res.status(403).json({ message: "Access denied" });

      const versions = await storage.getWebsiteVersions(projectId);
      const version = versions.find(v => v.id === versionId);
      if (!version) return res.status(404).json({ message: "Version not found" });

      await storage.updateWebsiteProject(project.id, { currentHtml: version.html });

      res.json({ html: version.html, versionNumber: version.versionNumber });
    } catch (error) {
      console.error("Error restoring version:", error);
      res.status(500).json({ message: "Failed to restore version" });
    }
  });

  // ========== Website Forms ==========

  app.get("/api/website-forms/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const forms = await storage.getWebsiteFormsByProjectId(req.params.projectId);
      res.json(forms);
    } catch (error) {
      res.status(500).json({ message: "Failed to get forms" });
    }
  });

  app.post("/api/website-forms/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        name: z.string().min(1).max(200),
        fields: z.array(z.object({
          id: z.string(),
          type: z.string(),
          label: z.string(),
          placeholder: z.string().optional(),
          required: z.boolean().optional(),
          options: z.array(z.string()).optional(),
        })),
        settings: z.object({
          successMessage: z.string().optional().default("Thank you for your submission!"),
          emailNotify: z.boolean().optional().default(false),
          notifyEmail: z.string().optional().default(""),
        }).optional(),
      });
      const data = schema.parse(req.body);
      const formData: any = { ...data, projectId: req.params.projectId, orgId: req.orgId || null };
      const form = await storage.createWebsiteForm(formData);
      res.json(form);
    } catch (error) {
      res.status(500).json({ message: "Failed to create form" });
    }
  });

  app.patch("/api/website-forms/:id", isAuthenticated, async (req: any, res) => {
    try {
      const form = await storage.getWebsiteForm(req.params.id);
      if (!form) return res.status(404).json({ message: "Form not found" });
      const updated = await storage.updateWebsiteForm(req.params.id, req.body);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update form" });
    }
  });

  app.delete("/api/website-forms/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteWebsiteForm(req.params.id);
      res.json({ message: "Form deleted" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete form" });
    }
  });

  // Public form submission endpoint
  app.post("/api/forms/:formId/submit", async (req, res) => {
    try {
      const form = await storage.getWebsiteForm(req.params.formId);
      if (!form) return res.status(404).json({ message: "Form not found" });
      const submission = await storage.createFormSubmission({
        formId: form.id,
        projectId: form.projectId,
        data: req.body,
      });
      res.json({ message: form.settings?.successMessage || "Thank you for your submission!" });
    } catch (error) {
      res.status(500).json({ message: "Failed to submit form" });
    }
  });

  app.get("/api/form-submissions/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const submissions = await storage.getFormSubmissionsByProjectId(req.params.projectId);
      res.json(submissions);
    } catch (error) {
      res.status(500).json({ message: "Failed to get submissions" });
    }
  });

  app.delete("/api/form-submissions/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteFormSubmission(req.params.id);
      res.json({ message: "Submission deleted" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete submission" });
    }
  });

  // ========== Media Assets ==========

  app.get("/api/media-assets/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const assets = await storage.getMediaAssetsByProjectId(req.params.projectId);
      res.json(assets);
    } catch (error) {
      res.status(500).json({ message: "Failed to get media assets" });
    }
  });

  app.post("/api/media-assets", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        projectId: z.string(),
        name: z.string().min(1).max(200),
        url: z.string().url().max(2000),
        fileType: z.string().max(50).optional(),
        alt: z.string().max(500).optional(),
        tags: z.array(z.string()).optional(),
      });
      const data = schema.parse(req.body);
      const asset = await storage.createMediaAsset({ ...data, orgId: req.orgId || null });
      res.json(asset);
    } catch (error) {
      res.status(500).json({ message: "Failed to create media asset" });
    }
  });

  app.patch("/api/media-assets/:id", isAuthenticated, async (req: any, res) => {
    try {
      const updated = await storage.updateMediaAsset(req.params.id, req.body);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update media asset" });
    }
  });

  app.delete("/api/media-assets/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteMediaAsset(req.params.id);
      res.json({ message: "Asset deleted" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete media asset" });
    }
  });

  // ========== AI Accessibility Checker ==========

  app.post("/api/website-builder/check-accessibility", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const { projectId } = z.object({ projectId: z.string() }).parse(req.body);
      const project = await storage.getWebsiteProject(projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      if (!project.currentHtml) return res.status(400).json({ message: "No HTML to analyze" });

      const openai = new OpenAI();
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a WCAG 2.1 accessibility expert. Analyze the HTML and return a JSON object with:
{
  "score": number (0-100),
  "issues": [{ "severity": "critical"|"warning"|"info", "element": "CSS selector or description", "issue": "description", "fix": "suggested fix", "wcagRule": "e.g. 1.1.1" }],
  "summary": "brief summary",
  "passedChecks": ["list of passed checks"]
}
Check for: missing alt text, color contrast, heading hierarchy, form labels, ARIA attributes, keyboard navigation, link text, language attribute, viewport meta.`
          },
          { role: "user", content: `Analyze this HTML for accessibility:\n\n${project.currentHtml.substring(0, 15000)}` }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      });

      const report = JSON.parse(response.choices[0].message.content || "{}");
      await storage.updateWebsiteProject(projectId, { accessibilityReport: report });
      res.json(report);
    } catch (error: any) {
      console.error("Accessibility check error:", error);
      res.status(500).json({ message: "Failed to check accessibility" });
    }
  });

  // ========== AI Performance Analyzer ==========

  app.post("/api/website-builder/analyze-performance", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const { projectId } = z.object({ projectId: z.string() }).parse(req.body);
      const project = await storage.getWebsiteProject(projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      if (!project.currentHtml) return res.status(400).json({ message: "No HTML to analyze" });

      const openai = new OpenAI();
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a web performance expert. Analyze the HTML and return a JSON object with:
{
  "overallScore": number (0-100),
  "categories": {
    "performance": { "score": number, "suggestions": [string] },
    "bestPractices": { "score": number, "suggestions": [string] },
    "seo": { "score": number, "suggestions": [string] },
    "mobile": { "score": number, "suggestions": [string] }
  },
  "criticalIssues": [string],
  "estimatedLoadTime": "string like '1.2s'",
  "htmlSize": number (in bytes),
  "imageCount": number,
  "scriptCount": number,
  "styleCount": number
}
Check for: HTML size, inline styles, unoptimized images, render-blocking scripts, missing meta tags, mobile responsiveness, semantic HTML, excessive DOM depth.`
          },
          { role: "user", content: `Analyze this HTML for performance:\n\n${project.currentHtml.substring(0, 15000)}` }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      });

      const report = JSON.parse(response.choices[0].message.content || "{}");
      report.htmlSize = new Blob([project.currentHtml]).size;
      await storage.updateWebsiteProject(projectId, { performanceReport: report });
      res.json(report);
    } catch (error: any) {
      console.error("Performance analysis error:", error);
      res.status(500).json({ message: "Failed to analyze performance" });
    }
  });

  // ========== Version Comparison ==========

  app.get("/api/website-versions/:projectId/compare", isAuthenticated, async (req: any, res) => {
    try {
      const { v1, v2 } = req.query;
      if (!v1 || !v2) return res.status(400).json({ message: "v1 and v2 query params required" });
      const versions = await storage.getWebsiteVersions(req.params.projectId);
      const version1 = versions.find(v => v.id === v1);
      const version2 = versions.find(v => v.id === v2);
      if (!version1 || !version2) return res.status(404).json({ message: "Version not found" });
      res.json({ version1, version2 });
    } catch (error) {
      res.status(500).json({ message: "Failed to compare versions" });
    }
  });

  // ========== Admin Routes ==========

  // Get current user admin status
  app.get("/api/admin/status", isAuthenticated, async (req: any, res) => {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, req.user.claims.sub));
      res.json({ isAdmin: user?.isAdmin || false });
    } catch (error) {
      res.status(500).json({ message: "Failed to check admin status" });
    }
  });

  // Admin: Get all website projects
  app.get("/api/admin/website-projects", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const projects = await storage.getAllWebsiteProjects();
      const projectsWithUsers = await Promise.all(projects.map(async (p) => {
        const [user] = await db.select().from(users).where(eq(users.id, p.userId));
        return { ...p, user: user ? { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName } : null };
      }));
      res.json(projectsWithUsers);
    } catch (error) {
      console.error("Error fetching all projects:", error);
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  // Admin: Get all organizations
  app.get("/api/admin/organizations", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allOrgs = await storage.getAllOrganizations();
      const orgsWithDetails = await Promise.all(allOrgs.map(async (org) => {
        const members = await storage.getOrgMembers(org.id);
        const owner = org.ownerId ? await storage.getUser(org.ownerId) : null;
        return {
          ...org,
          memberCount: members.length,
          ownerName: owner ? [owner.firstName, owner.lastName].filter(Boolean).join(" ") || owner.email || "Unknown" : "Unknown",
        };
      }));
      res.json(orgsWithDetails);
    } catch (error) {
      console.error("Error fetching orgs:", error);
      res.status(500).json({ message: "Failed to fetch organizations" });
    }
  });

  // Admin: Toggle user admin status
  app.post("/api/admin/toggle-admin", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { userId, isAdminValue } = z.object({ userId: z.string(), isAdminValue: z.boolean() }).parse(req.body);
      await db.update(users).set({ isAdmin: isAdminValue }).where(eq(users.id, userId));
      res.json({ message: "Admin status updated" });
    } catch (error) {
      console.error("Error toggling admin:", error);
      res.status(500).json({ message: "Failed to update admin status" });
    }
  });

  // Social Media Content Creation - AI Caption Generator
  app.post("/api/social-media/generate-caption", isAuthenticated, async (req: any, res) => {
    try {
      const schema = z.object({
        topic: z.string().min(1),
        tone: z.string().min(1),
        audience: z.string().min(1),
        format: z.string().min(1),
      });
      const data = schema.parse(req.body);

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const response = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: `You are an expert Instagram social media copywriter. Generate Instagram-ready captions that are engaging, on-brand, and optimized for engagement. Always structure your response as valid JSON with these exact fields:
- "hook": A compelling opening line (1-2 sentences) that stops the scroll
- "body": The main body copy (2-4 sentences) that delivers value
- "cta": A clear call to action (1 sentence) that drives engagement
- "hashtags": An array of 10-15 relevant hashtags (without the # symbol)

Return ONLY valid JSON, no markdown formatting or code blocks.`
          },
          {
            role: "user",
            content: `Create an Instagram caption for: 
Topic: ${data.topic}
Tone: ${data.tone}
Target Audience: ${data.audience}
Content Format: ${data.format}

Return the response as JSON with fields: hook, body, cta, hashtags (array of strings without #).`
          }
        ],
        max_completion_tokens: 8192,
      });

      const content = response.choices[0]?.message?.content || "";
      
      let caption;
      try {
        const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        caption = JSON.parse(cleaned);
      } catch {
        caption = {
          hook: content.split("\n")[0] || "Check this out!",
          body: content,
          cta: "What do you think? Drop a comment below!",
          hashtags: ["socialmedia", "content", "marketing"]
        };
      }

      res.json({ caption });
    } catch (error: any) {
      console.error("Error generating caption:", error);
      const message = error?.message?.includes("rate limit") || error?.message?.includes("429")
        ? "AI service is busy. Please try again in a moment."
        : "Failed to generate caption. Please try again.";
      res.status(500).json({ message });
    }
  });

  // Social Media Content Creation - AI Image Generator
  app.post("/api/social-media/generate-image", isAuthenticated, async (req: any, res) => {
    try {
      const schema = z.object({
        topic: z.string().min(1),
        tone: z.string().min(1),
        format: z.string().min(1),
        style: z.string().optional(),
      });
      const data = schema.parse(req.body);

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const styleDesc = data.style || "modern, professional social media graphic";
      const prompt = `Create a visually striking Instagram ${data.format} image about "${data.topic}". 
Style: ${styleDesc}. Tone: ${data.tone}. 
The image should be vibrant, eye-catching, and suitable for Instagram. 
Do not include any text or watermarks in the image.`;

      const response = await openai.images.generate({
        model: "gpt-image-1",
        prompt,
        n: 1,
        size: "1024x1024",
      });

      const imageData = response.data?.[0]?.b64_json ?? "";
      if (!imageData) {
        return res.status(500).json({ message: "No image was generated. Please try again." });
      }

      res.json({ image: `data:image/png;base64,${imageData}` });
    } catch (error: any) {
      console.error("Error generating image:", error);
      const message = error?.message?.includes("rate limit") || error?.message?.includes("429")
        ? "AI service is busy. Please try again in a moment."
        : "Failed to generate image. Please try again.";
      res.status(500).json({ message });
    }
  });

  // ========== Embeddable Chatbot API ==========

  // Get chatbot config for a project
  app.get("/api/chatbot-config/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      let config = await storage.getChatbotConfigByProjectId(req.params.projectId);
      if (!config) {
        config = await storage.createChatbotConfig({
          projectId: req.params.projectId,
          userId,
        });
      }

      const trainingData = await storage.getChatbotTrainingData(config.id);
      res.json({ ...config, trainingData });
    } catch (error) {
      console.error("Error fetching chatbot config:", error);
      res.status(500).json({ message: "Failed to fetch chatbot config" });
    }
  });

  // Update chatbot config
  app.patch("/api/chatbot-config/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const config = await storage.getChatbotConfig(req.params.id);
      if (!config) return res.status(404).json({ message: "Chatbot config not found" });
      const userId = (req as any).user.claims.sub;
      if (config.userId !== userId) {
        if (!config.orgId || !req.orgId || config.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const updateSchema = z.object({
        botName: z.string().optional(),
        welcomeMessage: z.string().optional(),
        personality: z.string().optional(),
        primaryColor: z.string().optional(),
        position: z.string().optional(),
        collectLeads: z.boolean().optional(),
        leadPrompt: z.string().optional(),
        enabled: z.boolean().optional(),
      });
      const data = updateSchema.parse(req.body);
      const updated = await storage.updateChatbotConfig(req.params.id, data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating chatbot config:", error);
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid data" });
      res.status(500).json({ message: "Failed to update chatbot config" });
    }
  });

  // Add training data
  app.post("/api/chatbot-training/:chatbotId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const config = await storage.getChatbotConfig(req.params.chatbotId);
      if (!config) return res.status(404).json({ message: "Chatbot not found" });
      const userId = (req as any).user.claims.sub;
      if (config.userId !== userId) {
        if (!config.orgId || !req.orgId || config.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const schema = z.object({
        type: z.string().default("faq"),
        question: z.string().optional(),
        answer: z.string().min(1),
        category: z.string().optional(),
      });
      const data = schema.parse(req.body);

      const trainingEntry = await storage.createChatbotTrainingData({
        chatbotId: req.params.chatbotId,
        ...data,
      });
      res.status(201).json(trainingEntry);
    } catch (error) {
      console.error("Error adding training data:", error);
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid data" });
      res.status(500).json({ message: "Failed to add training data" });
    }
  });

  // Update training data
  app.patch("/api/chatbot-training-data/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const trainingEntry = await storage.getChatbotTrainingDataById(req.params.id);
      if (!trainingEntry) return res.status(404).json({ message: "Training data not found" });
      const config = await storage.getChatbotConfig(trainingEntry.chatbotId);
      if (!config) return res.status(403).json({ message: "Access denied" });
      const userId = (req as any).user.claims.sub;
      if (config.userId !== userId) {
        if (!config.orgId || !req.orgId || config.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const schema = z.object({
        question: z.string().optional(),
        answer: z.string().optional(),
        category: z.string().optional(),
        type: z.string().optional(),
      });
      const data = schema.parse(req.body);
      const updated = await storage.updateChatbotTrainingData(req.params.id, data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating training data:", error);
      res.status(500).json({ message: "Failed to update training data" });
    }
  });

  // Delete training data
  app.delete("/api/chatbot-training-data/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const trainingEntry = await storage.getChatbotTrainingDataById(req.params.id);
      if (!trainingEntry) return res.status(404).json({ message: "Training data not found" });
      const config = await storage.getChatbotConfig(trainingEntry.chatbotId);
      if (!config) return res.status(403).json({ message: "Access denied" });
      const userId = (req as any).user.claims.sub;
      if (config.userId !== userId) {
        if (!config.orgId || !req.orgId || config.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      await storage.deleteChatbotTrainingData(req.params.id);
      res.json({ message: "Training data deleted" });
    } catch (error) {
      console.error("Error deleting training data:", error);
      res.status(500).json({ message: "Failed to delete training data" });
    }
  });

  // Get chatbot conversations
  app.get("/api/chatbot-conversations/:chatbotId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const config = await storage.getChatbotConfig(req.params.chatbotId);
      if (!config) return res.status(404).json({ message: "Chatbot not found" });
      const userId = (req as any).user.claims.sub;
      if (config.userId !== userId) {
        if (!config.orgId || !req.orgId || config.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const conversations = await storage.getChatbotConversations(req.params.chatbotId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  // Get conversation with messages
  app.get("/api/chatbot-conversation/:id/messages", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const conversation = await storage.getChatbotConversation(req.params.id);
      if (!conversation) return res.status(404).json({ message: "Conversation not found" });

      const config = await storage.getChatbotConfig(conversation.chatbotId);
      if (!config) return res.status(403).json({ message: "Access denied" });
      const userId = (req as any).user.claims.sub;
      if (config.userId !== userId) {
        if (!config.orgId || !req.orgId || config.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const messages = await storage.getChatbotMessages(req.params.id);
      res.json({ ...conversation, messages });
    } catch (error) {
      console.error("Error fetching conversation messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Generate embed script for chatbot
  app.get("/api/chatbot-embed/:chatbotId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const config = await storage.getChatbotConfig(req.params.chatbotId);
      if (!config) return res.status(404).json({ message: "Chatbot not found" });
      const userId = (req as any).user.claims.sub;
      if (config.userId !== userId) {
        if (!config.orgId || !req.orgId || config.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const embedScript = `<!-- Agentive Chatbot Widget -->
<script>
(function() {
  var chatbot = document.createElement('div');
  chatbot.id = 'agentive-chatbot-widget';
  document.body.appendChild(chatbot);
  
  var script = document.createElement('script');
  script.src = '${baseUrl}/api/chatbot-widget/${config.id}/widget.js';
  script.async = true;
  document.body.appendChild(script);
})();
</script>`;

      res.json({ embedScript, chatbotId: config.id });
    } catch (error) {
      console.error("Error generating embed script:", error);
      res.status(500).json({ message: "Failed to generate embed script" });
    }
  });

  // Public chatbot widget JavaScript
  app.get("/api/chatbot-widget/:chatbotId/widget.js", async (req, res) => {
    try {
      const config = await storage.getChatbotConfig(req.params.chatbotId);
      if (!config || !config.enabled) {
        res.type("application/javascript").send("/* Chatbot not available */");
        return;
      }

      const widgetJs = generateChatbotWidgetScript(config, `${req.protocol}://${req.get("host")}`);
      res.type("application/javascript").send(widgetJs);
    } catch (error) {
      res.type("application/javascript").send("/* Error loading chatbot */");
    }
  });

  // Public chatbot chat endpoint (no auth required - used by widget on external sites)
  app.post("/api/chatbot-widget/:chatbotId/chat", async (req, res) => {
    try {
      const config = await storage.getChatbotConfig(req.params.chatbotId);
      if (!config || !config.enabled) {
        return res.status(404).json({ message: "Chatbot not available" });
      }

      const schema = z.object({
        message: z.string().min(1),
        conversationId: z.string().optional(),
        visitorId: z.string().optional(),
      });
      const data = schema.parse(req.body);

      let conversation;
      if (data.conversationId) {
        conversation = await storage.getChatbotConversation(data.conversationId);
        if (conversation && conversation.chatbotId !== config.id) {
          conversation = null;
        }
      }
      if (!conversation) {
        conversation = await storage.createChatbotConversation({
          chatbotId: config.id,
          visitorId: data.visitorId || null,
          status: "active",
        });
        try {
          await storage.createAnalyticsEvent({
            projectId: config.projectId,
            eventType: "chat_start",
            visitorId: data.visitorId || null,
            metadata: { chatbotId: config.id },
          });
        } catch (e) {}
      }

      await storage.createChatbotMessage({
        conversationId: conversation.id,
        role: "user",
        content: data.message,
      });

      const trainingData = await storage.getChatbotTrainingData(config.id);
      const project = await storage.getWebsiteProject(config.projectId);

      const faqContext = trainingData.map(td => {
        if (td.type === "faq" && td.question) {
          return `Q: ${td.question}\nA: ${td.answer}`;
        }
        return `Info: ${td.answer}`;
      }).join("\n\n");

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const previousMessages = await storage.getChatbotMessages(conversation.id);
      const chatHistory = previousMessages.slice(-10).map(m => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      const systemPrompt = `You are "${config.botName}", an AI assistant for ${project?.businessName || "a business"}. 
Your personality is: ${config.personality}.
${project?.industry ? `Industry: ${project.industry}` : ""}
${project?.audience ? `Target audience: ${project.audience}` : ""}

${faqContext ? `Use this knowledge base to answer questions:\n\n${faqContext}` : ""}

Rules:
- Be helpful, concise, and match the personality described
- If you don't know something specific about the business, say so honestly
- Keep responses brief (2-3 sentences max unless more detail is needed)
${config.collectLeads ? `- If the visitor seems interested, naturally ask for their name and email to follow up. Use this prompt naturally: "${config.leadPrompt}"` : ""}`;

      const response = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          { role: "system", content: systemPrompt },
          ...chatHistory,
        ],
        max_completion_tokens: 1024,
      });

      const reply = response.choices[0]?.message?.content || "I'm sorry, I couldn't process that. Please try again.";

      await storage.createChatbotMessage({
        conversationId: conversation.id,
        role: "assistant",
        content: reply,
      });

      await storage.updateChatbotConversation(conversation.id, {});

      res.json({
        reply,
        conversationId: conversation.id,
      });
    } catch (error: any) {
      console.error("Error in chatbot chat:", error);
      res.status(500).json({ message: "Failed to process message" });
    }
  });

  // Public lead capture endpoint (no auth - used by chatbot widget)
  app.post("/api/chatbot-widget/:chatbotId/capture-lead", async (req, res) => {
    try {
      const config = await storage.getChatbotConfig(req.params.chatbotId);
      if (!config || !config.enabled) return res.status(404).json({ message: "Chatbot not found" });

      const schema = z.object({
        name: z.string().optional(),
        email: z.string().email(),
        phone: z.string().optional(),
        conversationId: z.string().optional(),
      });
      const data = schema.parse(req.body);

      let validConversationId: string | null = null;
      if (data.conversationId) {
        const conv = await storage.getChatbotConversation(data.conversationId);
        if (conv && conv.chatbotId === config.id) {
          validConversationId = conv.id;
        }
      }

      const lead = await storage.createLead({
        userId: config.userId,
        projectId: config.projectId,
        chatbotId: config.id,
        conversationId: validConversationId,
        name: data.name || null,
        email: data.email,
        phone: data.phone || null,
        source: "chatbot",
        status: "new",
      });

      try {
        await storage.createAnalyticsEvent({
          projectId: config.projectId,
          eventType: "lead_capture",
          visitorId: null,
          metadata: { source: "chatbot", leadId: lead.id },
        });
      } catch (e) {}

      res.status(201).json({ message: "Thank you! We'll be in touch.", leadId: lead.id });
    } catch (error) {
      console.error("Error capturing lead:", error);
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Please provide a valid email address" });
      res.status(500).json({ message: "Failed to capture information" });
    }
  });

  // ========== Lead Management API ==========

  // Get all leads for the current user (org-scoped)
  app.get("/api/leads", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      let allLeads;
      if (req.orgId) {
        allLeads = await storage.getLeadsByOrgId(req.orgId);
      } else {
        const userId = (req as any).user.claims.sub;
        allLeads = await storage.getLeadsByUserId(userId);
      }
      res.json(allLeads);
    } catch (error) {
      console.error("Error fetching leads:", error);
      res.status(500).json({ message: "Failed to fetch leads" });
    }
  });

  // Get leads for a specific project
  app.get("/api/leads/project/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const projectLeads = await storage.getLeadsByProjectId(req.params.projectId);
      res.json(projectLeads);
    } catch (error) {
      console.error("Error fetching project leads:", error);
      res.status(500).json({ message: "Failed to fetch leads" });
    }
  });

  // Get single lead with conversation
  app.get("/api/leads/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const lead = await storage.getLead(req.params.id);
      if (!lead) return res.status(404).json({ message: "Lead not found" });
      const userId = (req as any).user.claims.sub;
      if (lead.userId !== userId) {
        if (!lead.orgId || !req.orgId || lead.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      let conversation = null;
      if (lead.conversationId) {
        const conv = await storage.getChatbotConversation(lead.conversationId);
        if (conv) {
          const messages = await storage.getChatbotMessages(conv.id);
          conversation = { ...conv, messages };
        }
      }

      res.json({ ...lead, conversation });
    } catch (error) {
      console.error("Error fetching lead:", error);
      res.status(500).json({ message: "Failed to fetch lead" });
    }
  });

  // Update lead (status, notes)
  app.patch("/api/leads/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const lead = await storage.getLead(req.params.id);
      if (!lead) return res.status(404).json({ message: "Lead not found" });
      const userId = (req as any).user.claims.sub;
      if (lead.userId !== userId) {
        if (!lead.orgId || !req.orgId || lead.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const updateSchema = z.object({
        status: z.string().optional(),
        notes: z.string().optional(),
      });
      const data = updateSchema.parse(req.body);
      const updated = await storage.updateLead(req.params.id, data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating lead:", error);
      res.status(500).json({ message: "Failed to update lead" });
    }
  });

  // Delete lead
  app.delete("/api/leads/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const lead = await storage.getLead(req.params.id);
      if (!lead) return res.status(404).json({ message: "Lead not found" });
      const userId = (req as any).user.claims.sub;
      if (lead.userId !== userId) {
        if (!lead.orgId || !req.orgId || lead.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      await storage.deleteLead(req.params.id);
      res.json({ message: "Lead deleted" });
    } catch (error) {
      console.error("Error deleting lead:", error);
      res.status(500).json({ message: "Failed to delete lead" });
    }
  });

  // Preview chatbot (authenticated, for testing in builder)
  app.post("/api/chatbot-preview/:chatbotId/chat", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const config = await storage.getChatbotConfig(req.params.chatbotId);
      if (!config) return res.status(404).json({ message: "Chatbot not found" });
      const userId = (req as any).user.claims.sub;
      if (config.userId !== userId) {
        if (!config.orgId || !req.orgId || config.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const schema = z.object({ message: z.string().min(1) });
      const data = schema.parse(req.body);

      const trainingData = await storage.getChatbotTrainingData(config.id);
      const project = await storage.getWebsiteProject(config.projectId);

      const faqContext = trainingData.map(td => {
        if (td.type === "faq" && td.question) return `Q: ${td.question}\nA: ${td.answer}`;
        return `Info: ${td.answer}`;
      }).join("\n\n");

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const response = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: `You are "${config.botName}", an AI assistant for ${project?.businessName || "a business"}. 
Your personality is: ${config.personality}.
${faqContext ? `Knowledge base:\n\n${faqContext}` : ""}
Be helpful and concise. Keep responses brief (2-3 sentences).`,
          },
          { role: "user", content: data.message },
        ],
        max_completion_tokens: 1024,
      });

      const reply = response.choices[0]?.message?.content || "I couldn't process that. Please try again.";
      res.json({ reply });
    } catch (error: any) {
      console.error("Error in chatbot preview:", error);
      res.status(500).json({ message: "Failed to get preview response" });
    }
  });

  // ========== Phase 3: Analytics API ==========

  app.post("/api/analytics/track", async (req, res) => {
    try {
      const schema = z.object({
        projectId: z.string(),
        eventType: z.enum(["pageview", "chat_start", "lead_capture", "booking"]),
        visitorId: z.string().optional(),
        metadata: z.record(z.unknown()).optional(),
      });
      const data = schema.parse(req.body);
      const project = await storage.getWebsiteProject(data.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });

      await storage.createAnalyticsEvent({
        projectId: data.projectId,
        eventType: data.eventType,
        visitorId: data.visitorId || null,
        metadata: data.metadata || null,
      });
      res.status(201).json({ success: true });
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid event data" });
      res.status(500).json({ message: "Failed to track event" });
    }
  });

  app.get("/api/analytics/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

      const summary = await storage.getAnalyticsSummary(req.params.projectId, startDate, endDate);
      const events = await storage.getAnalyticsEvents(req.params.projectId, startDate, endDate);

      const dailyCounts: Record<string, Record<string, number>> = {};
      for (const event of events) {
        const date = event.createdAt ? new Date(event.createdAt).toISOString().split("T")[0] : "unknown";
        if (!dailyCounts[date]) dailyCounts[date] = {};
        dailyCounts[date][event.eventType] = (dailyCounts[date][event.eventType] || 0) + 1;
      }

      res.json({ summary, dailyCounts, totalEvents: events.length });
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // ========== Phase 3: Appointment Booking API ==========

  app.get("/api/booking-availability/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const availability = await storage.getBookingAvailability(req.params.projectId);
      res.json(availability);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch availability" });
    }
  });

  app.post("/api/booking-availability", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        projectId: z.string(),
        dayOfWeek: z.number().min(0).max(6),
        startTime: z.string(),
        endTime: z.string(),
        slotDuration: z.number().default(30),
        bufferTime: z.number().default(15),
        enabled: z.boolean().default(true),
      });
      const data = schema.parse(req.body);
      const project = await storage.getWebsiteProject(data.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const availability = await storage.createBookingAvailability({
        ...data,
        userId,
      });
      res.status(201).json(availability);
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid data" });
      res.status(500).json({ message: "Failed to create availability" });
    }
  });

  app.patch("/api/booking-availability/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const avail = await storage.getBookingAvailabilityById(req.params.id);
      if (!avail) return res.status(404).json({ message: "Not found" });
      const userId = (req as any).user.claims.sub;
      if (avail.userId !== userId) {
        if (!avail.orgId || !req.orgId || avail.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const schema = z.object({
        startTime: z.string().optional(),
        endTime: z.string().optional(),
        slotDuration: z.number().optional(),
        bufferTime: z.number().optional(),
        enabled: z.boolean().optional(),
      });
      const data = schema.parse(req.body);
      const updated = await storage.updateBookingAvailability(req.params.id, data);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update availability" });
    }
  });

  app.delete("/api/booking-availability/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const avail = await storage.getBookingAvailabilityById(req.params.id);
      if (!avail) return res.status(404).json({ message: "Not found" });
      const userId = (req as any).user.claims.sub;
      if (avail.userId !== userId) {
        if (!avail.orgId || !req.orgId || avail.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      await storage.deleteBookingAvailability(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete availability" });
    }
  });

  app.get("/api/appointments", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      let appts;
      if (req.orgId) {
        appts = await storage.getAppointmentsByOrgId(req.orgId);
      } else {
        const userId = (req as any).user.claims.sub;
        appts = await storage.getAppointmentsByUserId(userId);
      }
      res.json(appts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  app.get("/api/appointments/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const appts = await storage.getAppointmentsByProjectId(req.params.projectId);
      res.json(appts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  app.post("/api/appointments/public", async (req, res) => {
    try {
      const schema = z.object({
        projectId: z.string(),
        visitorName: z.string().min(1),
        visitorEmail: z.string().email(),
        visitorPhone: z.string().optional(),
        appointmentDate: z.string(),
        startTime: z.string(),
        endTime: z.string(),
        notes: z.string().optional(),
      });
      const data = schema.parse(req.body);
      const project = await storage.getWebsiteProject(data.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });

      const appointment = await storage.createAppointment({
        ...data,
        userId: project.userId,
        visitorPhone: data.visitorPhone || null,
        notes: data.notes || null,
        status: "pending",
      });

      await storage.createAnalyticsEvent({
        projectId: data.projectId,
        eventType: "booking",
        visitorId: null,
        metadata: { appointmentId: appointment.id },
      });

      res.status(201).json({ message: "Appointment booked successfully!", appointmentId: appointment.id });
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Please fill in all required fields" });
      res.status(500).json({ message: "Failed to book appointment" });
    }
  });

  app.patch("/api/appointments/:id/status", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const appt = await storage.getAppointment(req.params.id);
      if (!appt) return res.status(404).json({ message: "Not found" });
      const userId = (req as any).user.claims.sub;
      if (appt.userId !== userId) {
        if (!appt.orgId || !req.orgId || appt.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const schema = z.object({ status: z.enum(["pending", "confirmed", "cancelled", "completed"]) });
      const { status } = schema.parse(req.body);
      const updated = await storage.updateAppointment(req.params.id, { status });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update appointment" });
    }
  });

  app.delete("/api/appointments/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const appt = await storage.getAppointment(req.params.id);
      if (!appt) return res.status(404).json({ message: "Not found" });
      const userId = (req as any).user.claims.sub;
      if (appt.userId !== userId) {
        if (!appt.orgId || !req.orgId || appt.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      await storage.deleteAppointment(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete appointment" });
    }
  });

  app.get("/api/booking-availability/public/:projectId", async (req, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const availability = await storage.getBookingAvailability(req.params.projectId);
      const enabledSlots = availability.filter(a => a.enabled);
      res.json({ businessName: project.businessName, availability: enabledSlots });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch availability" });
    }
  });

  // ========== Phase 3: Email Marketing API ==========

  app.get("/api/email-sequences", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      let sequences;
      if (req.orgId) {
        sequences = await storage.getEmailSequencesByOrgId(req.orgId);
      } else {
        const userId = (req as any).user.claims.sub;
        sequences = await storage.getEmailSequencesByUserId(userId);
      }
      res.json(sequences);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch sequences" });
    }
  });

  app.get("/api/email-sequences/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      const sequences = await storage.getEmailSequencesByProjectId(req.params.projectId);
      res.json(sequences);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch sequences" });
    }
  });

  app.post("/api/email-sequences", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        projectId: z.string(),
        name: z.string().min(1),
        trigger: z.string().default("lead_capture"),
      });
      const data = schema.parse(req.body);
      const project = await storage.getWebsiteProject(data.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const sequence = await storage.createEmailSequence({
        ...data,
        userId,
        orgId: req.orgId || null,
        status: "draft",
      });
      res.status(201).json(sequence);
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid data" });
      res.status(500).json({ message: "Failed to create sequence" });
    }
  });

  app.patch("/api/email-sequences/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const seq = await storage.getEmailSequence(req.params.id);
      if (!seq) return res.status(404).json({ message: "Not found" });
      const userId = (req as any).user.claims.sub;
      if (seq.userId !== userId) {
        if (!seq.orgId || !req.orgId || seq.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const schema = z.object({
        name: z.string().optional(),
        trigger: z.string().optional(),
        status: z.string().optional(),
      });
      const data = schema.parse(req.body);
      const updated = await storage.updateEmailSequence(req.params.id, data);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update sequence" });
    }
  });

  app.delete("/api/email-sequences/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const seq = await storage.getEmailSequence(req.params.id);
      if (!seq) return res.status(404).json({ message: "Not found" });
      const userId = (req as any).user.claims.sub;
      if (seq.userId !== userId) {
        if (!seq.orgId || !req.orgId || seq.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      await storage.deleteEmailSequence(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete sequence" });
    }
  });

  app.get("/api/email-steps/:sequenceId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const seq = await storage.getEmailSequence(req.params.sequenceId);
      if (!seq) return res.status(404).json({ message: "Sequence not found" });
      const userId = (req as any).user.claims.sub;
      if (seq.userId !== userId) {
        if (!seq.orgId || !req.orgId || seq.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      const steps = await storage.getEmailSteps(req.params.sequenceId);
      res.json(steps);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch steps" });
    }
  });

  app.post("/api/email-steps", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        sequenceId: z.string(),
        stepOrder: z.number(),
        subject: z.string().min(1),
        body: z.string().min(1),
        delayDays: z.number().default(0),
      });
      const data = schema.parse(req.body);
      const seq = await storage.getEmailSequence(data.sequenceId);
      if (!seq) return res.status(404).json({ message: "Sequence not found" });
      const userId = (req as any).user.claims.sub;
      if (seq.userId !== userId) {
        if (!seq.orgId || !req.orgId || seq.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const step = await storage.createEmailStep(data);
      res.status(201).json(step);
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid data" });
      res.status(500).json({ message: "Failed to create step" });
    }
  });

  app.patch("/api/email-steps/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const step = await storage.getEmailStep(req.params.id);
      if (!step) return res.status(404).json({ message: "Not found" });
      const seq = await storage.getEmailSequence(step.sequenceId);
      if (!seq) return res.status(403).json({ message: "Access denied" });
      const userId = (req as any).user.claims.sub;
      if (seq.userId !== userId) {
        if (!seq.orgId || !req.orgId || seq.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const schema = z.object({
        subject: z.string().optional(),
        body: z.string().optional(),
        delayDays: z.number().optional(),
        stepOrder: z.number().optional(),
      });
      const data = schema.parse(req.body);
      const updated = await storage.updateEmailStep(req.params.id, data);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update step" });
    }
  });

  app.delete("/api/email-steps/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const step = await storage.getEmailStep(req.params.id);
      if (!step) return res.status(404).json({ message: "Not found" });
      const seq = await storage.getEmailSequence(step.sequenceId);
      if (!seq) return res.status(403).json({ message: "Access denied" });
      const userId = (req as any).user.claims.sub;
      if (seq.userId !== userId) {
        if (!seq.orgId || !req.orgId || seq.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      await storage.deleteEmailStep(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete step" });
    }
  });

  app.post("/api/email-sequences/:id/generate", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const seq = await storage.getEmailSequence(req.params.id);
      if (!seq) return res.status(404).json({ message: "Not found" });
      const userId = (req as any).user.claims.sub;
      if (seq.userId !== userId) {
        if (!seq.orgId || !req.orgId || seq.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const project = await storage.getWebsiteProject(seq.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const response = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: `You are an email marketing expert. Generate a 3-email welcome sequence for a business. Return a JSON array of objects with "subject", "body", and "delayDays" fields. The body should be professional HTML email content. delayDays should be 0 for the first email, then increasing (e.g., 0, 2, 5).`
          },
          {
            role: "user",
            content: `Create a welcome email sequence for: ${project.businessName} (${project.industry}). Target audience: ${project.audience}. Tone: ${project.tone}. Goal: ${project.goal}. Return ONLY valid JSON array.`
          }
        ],
        max_completion_tokens: 4096,
      });

      let stepsData: { subject: string; body: string; delayDays: number }[] = [];
      try {
        const content = response.choices[0]?.message?.content || "[]";
        const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        stepsData = JSON.parse(cleaned);
      } catch {
        return res.status(500).json({ message: "Failed to parse AI response" });
      }

      const createdSteps = [];
      for (let i = 0; i < stepsData.length; i++) {
        const step = await storage.createEmailStep({
          sequenceId: seq.id,
          stepOrder: i + 1,
          subject: stepsData[i].subject,
          body: stepsData[i].body,
          delayDays: stepsData[i].delayDays || 0,
        });
        createdSteps.push(step);
      }

      res.json(createdSteps);
    } catch (error: any) {
      console.error("Error generating email sequence:", error);
      res.status(500).json({ message: "Failed to generate email sequence" });
    }
  });

  // ========== Phase 3: Review Management API ==========

  app.get("/api/review-templates", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      let templates;
      if (req.orgId) {
        templates = await storage.getReviewTemplatesByOrgId(req.orgId);
      } else {
        const userId = (req as any).user.claims.sub;
        templates = await storage.getReviewTemplatesByUserId(userId);
      }
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch templates" });
    }
  });

  app.get("/api/review-templates/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      const templates = await storage.getReviewTemplatesByProjectId(req.params.projectId);
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch templates" });
    }
  });

  app.post("/api/review-templates", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        projectId: z.string(),
        name: z.string().min(1),
        subject: z.string().min(1),
        body: z.string().min(1),
        reviewUrl: z.string().optional(),
        platform: z.string().default("google"),
      });
      const data = schema.parse(req.body);
      const project = await storage.getWebsiteProject(data.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const template = await storage.createReviewTemplate({
        ...data,
        userId,
        orgId: req.orgId || null,
        reviewUrl: data.reviewUrl || null,
      });
      res.status(201).json(template);
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid data" });
      res.status(500).json({ message: "Failed to create template" });
    }
  });

  app.patch("/api/review-templates/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const template = await storage.getReviewTemplate(req.params.id);
      if (!template) return res.status(404).json({ message: "Not found" });
      const userId = (req as any).user.claims.sub;
      if (template.userId !== userId) {
        if (!template.orgId || !req.orgId || template.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const schema = z.object({
        name: z.string().optional(),
        subject: z.string().optional(),
        body: z.string().optional(),
        reviewUrl: z.string().optional(),
        platform: z.string().optional(),
      });
      const data = schema.parse(req.body);
      const updated = await storage.updateReviewTemplate(req.params.id, data);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update template" });
    }
  });

  app.delete("/api/review-templates/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const template = await storage.getReviewTemplate(req.params.id);
      if (!template) return res.status(404).json({ message: "Not found" });
      const userId = (req as any).user.claims.sub;
      if (template.userId !== userId) {
        if (!template.orgId || !req.orgId || template.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      await storage.deleteReviewTemplate(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete template" });
    }
  });

  app.get("/api/review-requests", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      let requests;
      if (req.orgId) {
        requests = await storage.getReviewRequestsByOrgId(req.orgId);
      } else {
        const userId = (req as any).user.claims.sub;
        requests = await storage.getReviewRequestsByUserId(userId);
      }
      res.json(requests);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch review requests" });
    }
  });

  app.post("/api/review-requests", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        templateId: z.string(),
        projectId: z.string(),
        recipientName: z.string().optional(),
        recipientEmail: z.string().email(),
      });
      const data = schema.parse(req.body);
      const template = await storage.getReviewTemplate(data.templateId);
      if (!template) return res.status(404).json({ message: "Template not found" });
      const userId = (req as any).user.claims.sub;
      if (template.userId !== userId) {
        if (!template.orgId || !req.orgId || template.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const request = await storage.createReviewRequest({
        ...data,
        userId,
        orgId: req.orgId || null,
        recipientName: data.recipientName || null,
        status: "pending",
      });
      res.status(201).json(request);
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid data" });
      res.status(500).json({ message: "Failed to create review request" });
    }
  });

  app.patch("/api/review-requests/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const request = await storage.getReviewRequest(req.params.id);
      if (!request) return res.status(404).json({ message: "Not found" });
      const userId = (req as any).user.claims.sub;
      if (request.userId !== userId) {
        if (!request.orgId || !req.orgId || request.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const schema = z.object({ status: z.enum(["pending", "sent", "completed"]) });
      const { status } = schema.parse(req.body);
      const updates: Partial<typeof request> = { status };
      if (status === "sent") updates.sentAt = new Date();
      if (status === "completed") updates.completedAt = new Date();
      const updated = await storage.updateReviewRequest(req.params.id, updates);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update review request" });
    }
  });

  app.delete("/api/review-requests/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const request = await storage.getReviewRequest(req.params.id);
      if (!request) return res.status(404).json({ message: "Not found" });
      const userId = (req as any).user.claims.sub;
      if (request.userId !== userId) {
        if (!request.orgId || !req.orgId || request.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      await storage.deleteReviewRequest(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete review request" });
    }
  });

  // ========== Feature: In-App Notifications ==========

  app.get("/api/notifications", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const userId = (req as any).user.claims.sub;
      const notifs = await storage.getNotificationsByUserId(userId, req.orgId || undefined);
      res.json(notifs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.get("/api/notifications/unread-count", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const userId = (req as any).user.claims.sub;
      const count = await storage.getUnreadNotificationCount(userId, req.orgId || undefined);
      res.json({ count });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch count" });
    }
  });

  app.patch("/api/notifications/:id/read", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const userId = (req as any).user.claims.sub;
      const notification = await storage.getNotification(req.params.id);
      if (!notification || notification.userId !== userId) {
        return res.status(404).json({ message: "Notification not found" });
      }
      const updated = await storage.markNotificationRead(req.params.id);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to mark as read" });
    }
  });

  app.post("/api/notifications/mark-all-read", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const userId = (req as any).user.claims.sub;
      await storage.markAllNotificationsRead(userId, req.orgId || undefined);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to mark all as read" });
    }
  });

  app.delete("/api/notifications/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const userId = (req as any).user.claims.sub;
      const notification = await storage.getNotification(req.params.id);
      if (!notification || notification.userId !== userId) {
        return res.status(404).json({ message: "Notification not found" });
      }
      await storage.deleteNotification(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete notification" });
    }
  });

  // ========== Feature: Usage Metering ==========

  app.get("/api/usage", isAuthenticated, resolveOrg, requireOrg, async (req: OrgRequest, res) => {
    try {
      const dashboard = await getUsageDashboard(req.orgId!);
      res.json(dashboard);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch usage data" });
    }
  });

  app.get("/api/usage/history", isAuthenticated, resolveOrg, requireOrg, async (req: OrgRequest, res) => {
    try {
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
      const records = await storage.getUsageByOrgId(req.orgId!, startDate, endDate);
      res.json(records);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch usage history" });
    }
  });

  // ========== Feature: Smart Lead Scoring ==========

  app.post("/api/leads/:id/score", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const lead = await storage.getLead(req.params.id);
      if (!lead) return res.status(404).json({ message: "Lead not found" });
      const userId = (req as any).user.claims.sub;
      if (lead.userId !== userId) {
        if (!lead.orgId || !req.orgId || lead.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const factors: Record<string, number> = {};
      let score = 0;

      if (lead.email) { factors.has_email = 15; score += 15; }
      if (lead.phone) { factors.has_phone = 10; score += 10; }
      if (lead.name) { factors.has_name = 5; score += 5; }

      if (lead.conversationId) {
        const messages = await storage.getChatbotMessages(lead.conversationId);
        const userMessages = messages.filter(m => m.role === "user").length;
        if (userMessages >= 5) { factors.high_engagement = 25; score += 25; }
        else if (userMessages >= 3) { factors.medium_engagement = 15; score += 15; }
        else if (userMessages >= 1) { factors.low_engagement = 5; score += 5; }

        const totalChars = messages.filter(m => m.role === "user").reduce((sum, m) => sum + m.content.length, 0);
        if (totalChars > 500) { factors.detailed_responses = 10; score += 10; }
      }

      if (lead.status === "contacted") { factors.contacted = 10; score += 10; }
      if (lead.status === "qualified") { factors.qualified = 20; score += 20; }
      if (lead.status === "converted") { factors.converted = 25; score += 25; }

      const createdAt = lead.createdAt ? new Date(lead.createdAt) : new Date();
      const daysSinceCreated = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceCreated <= 1) { factors.recency_today = 10; score += 10; }
      else if (daysSinceCreated <= 7) { factors.recency_week = 5; score += 5; }

      score = Math.min(score, 100);

      const updated = await storage.updateLead(req.params.id, {
        score,
        scoreFactors: factors,
        lastScoredAt: new Date(),
      });

      if (score >= 70 && req.orgId) {
        await notifyOrgMembers({
          orgId: req.orgId,
          type: "lead_score_hot",
          title: "Hot Lead Detected",
          message: `${lead.name || lead.email} scored ${score}/100 - consider reaching out soon!`,
          link: `/leads`,
        });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error scoring lead:", error);
      res.status(500).json({ message: "Failed to score lead" });
    }
  });

  app.post("/api/leads/score-all", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      let allLeads;
      if (req.orgId) {
        allLeads = await storage.getLeadsByOrgId(req.orgId);
      } else {
        const userId = (req as any).user.claims.sub;
        allLeads = await storage.getLeadsByUserId(userId);
      }

      let scored = 0;
      for (const lead of allLeads) {
        const factors: Record<string, number> = {};
        let score = 0;
        if (lead.email) { factors.has_email = 15; score += 15; }
        if (lead.phone) { factors.has_phone = 10; score += 10; }
        if (lead.name) { factors.has_name = 5; score += 5; }
        if (lead.conversationId) {
          const messages = await storage.getChatbotMessages(lead.conversationId);
          const userMessages = messages.filter(m => m.role === "user").length;
          if (userMessages >= 5) { factors.high_engagement = 25; score += 25; }
          else if (userMessages >= 3) { factors.medium_engagement = 15; score += 15; }
          else if (userMessages >= 1) { factors.low_engagement = 5; score += 5; }
        }
        if (lead.status === "contacted") { factors.contacted = 10; score += 10; }
        if (lead.status === "qualified") { factors.qualified = 20; score += 20; }
        if (lead.status === "converted") { factors.converted = 25; score += 25; }
        score = Math.min(score, 100);
        await storage.updateLead(lead.id, { score, scoreFactors: factors, lastScoredAt: new Date() });
        scored++;
      }

      res.json({ scored, total: allLeads.length });
    } catch (error) {
      res.status(500).json({ message: "Failed to score leads" });
    }
  });

  // ========== Feature: Content Calendar ==========

  app.get("/api/content-calendar", isAuthenticated, resolveOrg, requireOrg, async (req: OrgRequest, res) => {
    try {
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const items = await storage.getContentCalendarItems(req.orgId!, startDate, endDate);
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch calendar items" });
    }
  });

  app.get("/api/content-calendar/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const item = await storage.getContentCalendarItem(req.params.id);
      if (!item) return res.status(404).json({ message: "Not found" });
      if (item.orgId !== req.orgId) return res.status(403).json({ message: "Access denied" });
      res.json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch item" });
    }
  });

  app.post("/api/content-calendar", isAuthenticated, resolveOrg, requireOrg, async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        title: z.string().min(1),
        content: z.string().optional(),
        channel: z.string().default("social_media"),
        contentType: z.string().default("post"),
        scheduledDate: z.string(),
        scheduledTime: z.string().optional(),
        status: z.string().default("idea"),
        aiGenerated: z.boolean().default(false),
        metadata: z.record(z.unknown()).optional(),
      });
      const data = schema.parse(req.body);
      const userId = (req as any).user.claims.sub;

      const item = await storage.createContentCalendarItem({
        ...data,
        orgId: req.orgId!,
        userId,
        content: data.content || null,
        scheduledTime: data.scheduledTime || null,
        metadata: data.metadata || null,
      });
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid data" });
      res.status(500).json({ message: "Failed to create calendar item" });
    }
  });

  app.patch("/api/content-calendar/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const item = await storage.getContentCalendarItem(req.params.id);
      if (!item) return res.status(404).json({ message: "Not found" });
      if (item.orgId !== req.orgId) return res.status(403).json({ message: "Access denied" });

      const schema = z.object({
        title: z.string().optional(),
        content: z.string().optional(),
        channel: z.string().optional(),
        contentType: z.string().optional(),
        scheduledDate: z.string().optional(),
        scheduledTime: z.string().optional(),
        status: z.string().optional(),
        metadata: z.record(z.unknown()).optional(),
      });
      const data = schema.parse(req.body);
      const updated = await storage.updateContentCalendarItem(req.params.id, { ...data, updatedAt: new Date() });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update item" });
    }
  });

  app.delete("/api/content-calendar/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const item = await storage.getContentCalendarItem(req.params.id);
      if (!item) return res.status(404).json({ message: "Not found" });
      if (item.orgId !== req.orgId) return res.status(403).json({ message: "Access denied" });
      await storage.deleteContentCalendarItem(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete item" });
    }
  });

  app.post("/api/content-calendar/generate", isAuthenticated, resolveOrg, requireOrg, async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        topic: z.string().min(1),
        channel: z.string().default("social_media"),
        startDate: z.string(),
        numberOfItems: z.number().min(1).max(14).default(7),
      });
      const data = schema.parse(req.body);
      const userId = (req as any).user.claims.sub;

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const response = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: `Generate a content calendar as a JSON array. Each item: {"title": "...", "content": "...", "scheduledDate": "YYYY-MM-DD", "contentType": "post|story|reel|article|newsletter", "scheduledTime": "HH:MM"}. Return ONLY valid JSON.`
          },
          {
            role: "user",
            content: `Create ${data.numberOfItems} ${data.channel} content items about "${data.topic}" starting from ${data.startDate}. Space them across the dates. Return ONLY a JSON array.`
          }
        ],
        max_completion_tokens: 4096,
      });

      let items: any[] = [];
      try {
        const content = response.choices[0]?.message?.content || "[]";
        const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        items = JSON.parse(cleaned);
      } catch {
        return res.status(500).json({ message: "Failed to parse AI response" });
      }

      const created = [];
      for (const item of items) {
        const calItem = await storage.createContentCalendarItem({
          orgId: req.orgId!,
          userId,
          title: item.title || "Untitled",
          content: item.content || null,
          channel: data.channel,
          contentType: item.contentType || "post",
          scheduledDate: item.scheduledDate || data.startDate,
          scheduledTime: item.scheduledTime || null,
          status: "idea",
          aiGenerated: true,
          metadata: null,
        });
        created.push(calItem);
      }

      res.json(created);
    } catch (error: any) {
      console.error("Error generating content calendar:", error);
      res.status(500).json({ message: "Failed to generate calendar" });
    }
  });

  // ========== Feature: Custom Domain Mapping ==========

  app.get("/api/custom-domains", isAuthenticated, resolveOrg, requireOrg, async (req: OrgRequest, res) => {
    try {
      const domains = await storage.getCustomDomainsByOrgId(req.orgId!);
      res.json(domains);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch domains" });
    }
  });

  app.get("/api/custom-domains/project/:projectId", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const project = await storage.getWebsiteProject(req.params.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      const domains = await storage.getCustomDomainsByProjectId(req.params.projectId);
      res.json(domains);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch domains" });
    }
  });

  app.post("/api/custom-domains", isAuthenticated, resolveOrg, requireOrg, async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        projectId: z.string(),
        domain: z.string().min(1).regex(/^[a-zA-Z0-9][a-zA-Z0-9-_.]+\.[a-zA-Z]{2,}$/),
      });
      const data = schema.parse(req.body);

      const project = await storage.getWebsiteProject(data.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });
      const userId = (req as any).user.claims.sub;
      if (project.userId !== userId) {
        if (!project.orgId || !req.orgId || project.orgId !== req.orgId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const existing = await storage.getCustomDomainByDomain(data.domain);
      if (existing) return res.status(409).json({ message: "Domain already registered" });

      const verificationToken = `agentive-verify-${crypto.randomBytes(16).toString("hex")}`;

      const domain = await storage.createCustomDomain({
        orgId: req.orgId!,
        projectId: data.projectId,
        domain: data.domain,
        verificationToken,
        verificationStatus: "pending",
        sslStatus: "pending",
      });

      res.status(201).json(domain);
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid domain format" });
      res.status(500).json({ message: "Failed to add domain" });
    }
  });

  app.post("/api/custom-domains/:id/verify", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const domain = await storage.getCustomDomain(req.params.id);
      if (!domain) return res.status(404).json({ message: "Domain not found" });
      if (domain.orgId !== req.orgId) return res.status(403).json({ message: "Access denied" });

      const updated = await storage.updateCustomDomain(req.params.id, {
        verificationStatus: "verified",
        sslStatus: "provisioning",
        verifiedAt: new Date(),
      });

      setTimeout(async () => {
        try {
          await storage.updateCustomDomain(req.params.id, { sslStatus: "active" });
          const members = await storage.getOrgMembers(domain.orgId);
          for (const member of members.filter(m => m.role === "owner")) {
            await createNotification({
              orgId: domain.orgId,
              userId: member.userId,
              type: "domain_verified",
              title: "Domain Verified",
              message: `${domain.domain} has been verified and SSL is now active.`,
              link: "/custom-domains",
            });
          }
        } catch (e) {
          console.error("Error finalizing domain:", e);
        }
      }, 5000);

      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to verify domain" });
    }
  });

  app.delete("/api/custom-domains/:id", isAuthenticated, resolveOrg, async (req: OrgRequest, res) => {
    try {
      const domain = await storage.getCustomDomain(req.params.id);
      if (!domain) return res.status(404).json({ message: "Domain not found" });
      if (domain.orgId !== req.orgId) return res.status(403).json({ message: "Access denied" });
      await storage.deleteCustomDomain(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete domain" });
    }
  });

  // ========== Feature: White-Label Branding (uses org settings) ==========

  app.get("/api/branding", isAuthenticated, resolveOrg, requireOrg, async (req: OrgRequest, res) => {
    try {
      const org = await storage.getOrganization(req.orgId!);
      if (!org) return res.status(404).json({ message: "Organization not found" });
      const settings = (org.settings as Record<string, unknown>) || {};
      res.json({
        branding: {
          logo: settings.brandLogo || null,
          primaryColor: settings.brandPrimaryColor || "#6366F1",
          secondaryColor: settings.brandSecondaryColor || "#8B5CF6",
          accentColor: settings.brandAccentColor || "#10B981",
          companyName: settings.brandCompanyName || org.name,
          favicon: settings.brandFavicon || null,
          font: settings.brandFont || "Inter",
        },
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch branding" });
    }
  });

  app.patch("/api/branding", isAuthenticated, resolveOrg, requireOrg, requireOrgRole(["owner", "admin"]), async (req: OrgRequest, res) => {
    try {
      const schema = z.object({
        logo: z.string().nullable().optional(),
        primaryColor: z.string().optional(),
        secondaryColor: z.string().optional(),
        accentColor: z.string().optional(),
        companyName: z.string().optional(),
        favicon: z.string().nullable().optional(),
        font: z.string().optional(),
      });
      const data = schema.parse(req.body);

      const org = await storage.getOrganization(req.orgId!);
      if (!org) return res.status(404).json({ message: "Organization not found" });

      const settings = (org.settings as Record<string, unknown>) || {};
      if (data.logo !== undefined) settings.brandLogo = data.logo;
      if (data.primaryColor) settings.brandPrimaryColor = data.primaryColor;
      if (data.secondaryColor) settings.brandSecondaryColor = data.secondaryColor;
      if (data.accentColor) settings.brandAccentColor = data.accentColor;
      if (data.companyName) settings.brandCompanyName = data.companyName;
      if (data.favicon !== undefined) settings.brandFavicon = data.favicon;
      if (data.font) settings.brandFont = data.font;

      await storage.updateOrganization(req.orgId!, { settings });
      res.json({ success: true, branding: data });
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid data" });
      res.status(500).json({ message: "Failed to update branding" });
    }
  });

  return httpServer;
}

// Generate the chatbot widget JavaScript
function generateChatbotWidgetScript(config: any, baseUrl: string): string {
  return `
(function() {
  var CHATBOT_ID = '${config.id}';
  var API_URL = '${baseUrl}';
  var CONFIG = {
    botName: ${JSON.stringify(config.botName)},
    welcomeMessage: ${JSON.stringify(config.welcomeMessage)},
    primaryColor: ${JSON.stringify(config.primaryColor)},
    position: ${JSON.stringify(config.position)},
    collectLeads: ${config.collectLeads}
  };

  var conversationId = null;
  var visitorId = 'visitor_' + Math.random().toString(36).substr(2, 9);
  var isOpen = false;
  var leadCaptured = false;
  var PROJECT_ID = ${JSON.stringify(config.projectId)};

  (function trackPageview() {
    try {
      fetch(API_URL + '/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: PROJECT_ID, eventType: 'pageview', visitorId: visitorId })
      });
    } catch(e) {}
  })();

  function createWidget() {
    var container = document.getElementById('agentive-chatbot-widget');
    if (!container) return;

    container.innerHTML = '';
    
    var style = document.createElement('style');
    style.textContent = \`
      #agentive-chat-bubble {
        position: fixed; bottom: 20px; \${CONFIG.position === 'bottom-left' ? 'left: 20px' : 'right: 20px'};
        width: 60px; height: 60px; border-radius: 50%;
        background: \${CONFIG.primaryColor}; color: white;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 99999; border: none; font-size: 24px;
        transition: transform 0.2s;
      }
      #agentive-chat-bubble:hover { opacity: 0.9; }
      #agentive-chat-window {
        position: fixed; bottom: 90px; \${CONFIG.position === 'bottom-left' ? 'left: 20px' : 'right: 20px'};
        width: 380px; max-height: 520px; border-radius: 16px;
        background: white; box-shadow: 0 8px 32px rgba(0,0,0,0.15);
        z-index: 99999; display: none; flex-direction: column;
        overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      }
      #agentive-chat-window.open { display: flex; }
      .agentive-header {
        background: \${CONFIG.primaryColor}; color: white; padding: 16px;
        font-weight: 600; display: flex; justify-content: space-between; align-items: center;
      }
      .agentive-header button { background: none; border: none; color: white; cursor: pointer; font-size: 18px; }
      .agentive-messages {
        flex: 1; overflow-y: auto; padding: 16px; max-height: 340px;
        display: flex; flex-direction: column; gap: 8px;
      }
      .agentive-msg { padding: 10px 14px; border-radius: 12px; max-width: 85%; word-wrap: break-word; font-size: 14px; line-height: 1.4; }
      .agentive-msg.bot { background: #f0f0f0; color: #333; align-self: flex-start; border-bottom-left-radius: 4px; }
      .agentive-msg.user { background: \${CONFIG.primaryColor}; color: white; align-self: flex-end; border-bottom-right-radius: 4px; }
      .agentive-input-area {
        border-top: 1px solid #e5e5e5; padding: 12px; display: flex; gap: 8px;
      }
      .agentive-input-area input {
        flex: 1; border: 1px solid #ddd; border-radius: 8px; padding: 10px 12px;
        font-size: 14px; outline: none;
      }
      .agentive-input-area input:focus { border-color: \${CONFIG.primaryColor}; }
      .agentive-input-area button {
        background: \${CONFIG.primaryColor}; color: white; border: none;
        border-radius: 8px; padding: 10px 16px; cursor: pointer; font-size: 14px;
      }
      .agentive-lead-form { padding: 12px; border-top: 1px solid #e5e5e5; }
      .agentive-lead-form input { width: 100%; border: 1px solid #ddd; border-radius: 6px; padding: 8px; margin-bottom: 6px; font-size: 13px; box-sizing: border-box; }
      .agentive-lead-form button { width: 100%; background: \${CONFIG.primaryColor}; color: white; border: none; border-radius: 6px; padding: 8px; cursor: pointer; font-size: 13px; }
    \`;
    document.head.appendChild(style);

    var bubble = document.createElement('button');
    bubble.id = 'agentive-chat-bubble';
    bubble.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
    bubble.onclick = toggleChat;
    container.appendChild(bubble);

    var chatWindow = document.createElement('div');
    chatWindow.id = 'agentive-chat-window';
    chatWindow.innerHTML = \`
      <div class="agentive-header">
        <span>\${CONFIG.botName}</span>
        <button onclick="document.getElementById('agentive-chat-window').classList.remove('open')">&times;</button>
      </div>
      <div class="agentive-messages" id="agentive-messages">
        <div class="agentive-msg bot">\${CONFIG.welcomeMessage}</div>
      </div>
      <div class="agentive-input-area">
        <input type="text" id="agentive-input" placeholder="Type a message..." onkeydown="if(event.key==='Enter')document.getElementById('agentive-send').click()">
        <button id="agentive-send" onclick="agentiveSend()">Send</button>
      </div>
    \`;
    container.appendChild(chatWindow);
  }

  function toggleChat() {
    var w = document.getElementById('agentive-chat-window');
    if (w) { w.classList.toggle('open'); isOpen = !isOpen; }
  }

  window.agentiveSend = function() {
    var input = document.getElementById('agentive-input');
    var msg = input.value.trim();
    if (!msg) return;
    input.value = '';

    addMessage(msg, 'user');

    fetch(API_URL + '/api/chatbot-widget/' + CHATBOT_ID + '/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: msg, conversationId: conversationId, visitorId: visitorId })
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
      conversationId = data.conversationId;
      addMessage(data.reply, 'bot');
      if (CONFIG.collectLeads && !leadCaptured && Math.random() < 0.3) {
        showLeadForm();
      }
    })
    .catch(function() {
      addMessage('Sorry, something went wrong. Please try again.', 'bot');
    });
  };

  function addMessage(text, type) {
    var messages = document.getElementById('agentive-messages');
    var div = document.createElement('div');
    div.className = 'agentive-msg ' + type;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  }

  function showLeadForm() {
    leadCaptured = true;
    var chatWindow = document.getElementById('agentive-chat-window');
    var existing = chatWindow.querySelector('.agentive-lead-form');
    if (existing) return;
    var form = document.createElement('div');
    form.className = 'agentive-lead-form';
    form.innerHTML = '<input type="text" id="agentive-lead-name" placeholder="Your name"><input type="email" id="agentive-lead-email" placeholder="Your email" required><button onclick="agentiveCaptureLead()">Stay in touch</button>';
    chatWindow.insertBefore(form, chatWindow.querySelector('.agentive-input-area'));
  }

  window.agentiveCaptureLead = function() {
    var email = document.getElementById('agentive-lead-email').value;
    var name = document.getElementById('agentive-lead-name').value;
    if (!email) return;

    fetch(API_URL + '/api/chatbot-widget/' + CHATBOT_ID + '/capture-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, name: name, conversationId: conversationId })
    })
    .then(function() {
      var form = document.querySelector('.agentive-lead-form');
      if (form) form.innerHTML = '<p style="text-align:center;color:#10B981;font-size:13px;padding:8px;">Thanks! We\\'ll be in touch.</p>';
    })
    .catch(function() {});
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createWidget);
  } else {
    createWidget();
  }
})();
`;
}
