import { db } from "./db";
import { products, productPricing } from "@shared/schema";
import { eq } from "drizzle-orm";

const productsData = [
  {
    name: "Content Creation Automation",
    slug: "content-creation",
    description: "AI-powered content generation for posts, carousels, and short videos. Automated scheduling with branded templates and performance analytics.",
    icon: "FileText",
    type: "content-creation",
    features: ["AI-generated posts & carousels", "Short video creation (Reels/TikTok)", "Automated scheduling", "Branded visual templates", "A/B testing & analytics"],
  },
  {
    name: "Social Media Management",
    slug: "social-media",
    description: "Complete social media management with multi-platform posting, community engagement, and strategic analytics.",
    icon: "Share2",
    type: "social-media",
    features: ["Multi-platform management", "Scheduled posting", "Community engagement", "Analytics & reporting", "Strategy consultation"],
  },
  {
    name: "E-commerce Marketplace Creator",
    slug: "ecommerce-marketplace",
    description: "Full marketplace setup with payment integration, product management, SEO optimization, and customer flow automation.",
    icon: "ShoppingCart",
    type: "ecommerce-marketplace",
    features: ["Marketplace site setup", "Payment gateway integration", "Product upload & management", "SEO optimization", "Custom API integrations"],
  },
  {
    name: "Lead Generator",
    slug: "lead-generator",
    description: "Automated lead capture funnels with email/SMS sequences, CRM integration, lead scoring, and ROI dashboards.",
    icon: "Users",
    type: "lead-generator",
    features: ["Lead capture funnels", "Email/SMS automation", "CRM integration", "Lead scoring", "ROI dashboards"],
  },
  {
    name: "Customer Review Reply Automation",
    slug: "review-automation",
    description: "Automated review monitoring and AI-powered response generation across multiple platforms with sentiment analysis.",
    icon: "MessageSquare",
    type: "review-automation",
    features: ["Review monitoring", "AI auto-responses", "Multi-platform support", "Sentiment analysis", "Escalation alerts"],
  },
  {
    name: "Support Chatbot Builder",
    slug: "support-chatbot",
    description: "Custom AI chatbot for customer support with FAQ automation, CRM integration, and multi-channel deployment.",
    icon: "Bot",
    type: "support-chatbot",
    features: ["Custom chatbot creation", "FAQ automation", "Multi-channel deployment", "CRM & booking integration", "24/7 support fallback"],
  },
];

const pricingData: Record<string, { tier: string; setupFee: string; monthlyFee: string; deliverables: string[] }[]> = {
  "content-creation": [
    { tier: "basic", setupFee: "2000", monthlyFee: "1000", deliverables: ["20 AI-generated pieces/mo", "4 short videos/mo", "Automated scheduling"] },
    { tier: "growth", setupFee: "5000", monthlyFee: "2500", deliverables: ["40 pieces/mo", "Branded templates", "Weekly analytics"] },
    { tier: "enterprise", setupFee: "10000", monthlyFee: "5000", deliverables: ["80+ pieces/mo", "Campaign planning", "A/B testing"] },
  ],
  "social-media": [
    { tier: "basic", setupFee: "0", monthlyFee: "1000", deliverables: ["8-12 posts/mo", "1-2 platforms", "Basic reporting"] },
    { tier: "growth", setupFee: "0", monthlyFee: "2500", deliverables: ["20 posts/mo", "3-4 platforms", "Community engagement"] },
    { tier: "enterprise", setupFee: "0", monthlyFee: "5000", deliverables: ["30+ posts/mo", "Daily posting", "Strategy calls"] },
  ],
  "ecommerce-marketplace": [
    { tier: "basic", setupFee: "3500", monthlyFee: "300", deliverables: ["Marketplace site", "Payment gateway", "Up to 50 products"] },
    { tier: "growth", setupFee: "7500", monthlyFee: "500", deliverables: ["Up to 200 products", "Basic SEO", "Analytics"] },
    { tier: "enterprise", setupFee: "15000", monthlyFee: "1000", deliverables: ["Unlimited products", "Custom APIs", "Ongoing optimization"] },
  ],
  "lead-generator": [
    { tier: "basic", setupFee: "2000", monthlyFee: "800", deliverables: ["Lead capture funnel", "3 email sequences", "Monthly leads"] },
    { tier: "growth", setupFee: "5000", monthlyFee: "1800", deliverables: ["Multi-stage funnels", "CRM integration", "Lead scoring"] },
    { tier: "enterprise", setupFee: "10000", monthlyFee: "3500", deliverables: ["Multi-channel lead gen", "Weekly optimization", "ROI dashboards"] },
  ],
  "review-automation": [
    { tier: "basic", setupFee: "1500", monthlyFee: "500", deliverables: ["Review monitoring", "50 reply templates", "Weekly reporting"] },
    { tier: "growth", setupFee: "3500", monthlyFee: "1200", deliverables: ["Multi-platform", "Custom logic", "Sentiment reports"] },
    { tier: "enterprise", setupFee: "6000", monthlyFee: "2500", deliverables: ["Advanced AI", "Escalation alerts", "Quarterly calls"] },
  ],
  "support-chatbot": [
    { tier: "basic", setupFee: "2000", monthlyFee: "300", deliverables: ["Site chatbot", "50 responses", "Monthly check"] },
    { tier: "growth", setupFee: "5000", monthlyFee: "900", deliverables: ["Multi-channel", "CRM integration", "Analytics"] },
    { tier: "enterprise", setupFee: "10000", monthlyFee: "2000", deliverables: ["Advanced workflows", "24/7 fallback", "Dedicated support"] },
  ],
};

export async function seedDatabase() {
  console.log("Checking if database needs seeding...");
  
  // Check if products already exist
  const existingProducts = await db.select().from(products);
  if (existingProducts.length > 0) {
    console.log("Database already seeded, skipping...");
    return;
  }
  
  console.log("Seeding database with products and pricing...");
  
  for (const productData of productsData) {
    // Create product
    const [product] = await db.insert(products).values(productData).returning();
    console.log(`Created product: ${product.name}`);
    
    // Create pricing tiers
    const pricing = pricingData[product.slug];
    if (pricing) {
      for (const tier of pricing) {
        await db.insert(productPricing).values({
          productId: product.id,
          tier: tier.tier,
          setupFee: tier.setupFee,
          monthlyFee: tier.monthlyFee,
          deliverables: tier.deliverables,
        });
      }
      console.log(`  Created pricing tiers for ${product.name}`);
    }
  }
  
  console.log("Database seeding complete!");
}
