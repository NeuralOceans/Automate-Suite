import { 
  FileText, 
  Share2, 
  ShoppingCart, 
  Users, 
  MessageSquare, 
  Bot,
  type LucideIcon 
} from "lucide-react";

export interface ProductInfo {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  icon: LucideIcon;
  type: string;
  color: string;
  features: string[];
  pricing: {
    tier: string;
    tierName: string;
    setupFee: number;
    monthlyFee: number;
    deliverables: string[];
  }[];
}

export const productsData: ProductInfo[] = [
  {
    id: "content-creation",
    name: "Content Creation Automation",
    slug: "content-creation",
    description: "AI-powered content generation for posts, carousels, and short videos. Automated scheduling with branded templates and performance analytics.",
    shortDescription: "Generate AI-powered content, videos, and posts automatically",
    icon: FileText,
    type: "content-creation",
    color: "bg-gradient-to-br from-indigo-500 to-purple-600",
    features: [
      "AI-generated posts & carousels",
      "Short video creation (Reels/TikTok)",
      "Automated scheduling",
      "Branded visual templates",
      "A/B testing & analytics"
    ],
    pricing: [
      {
        tier: "basic",
        tierName: "Basic",
        setupFee: 2000,
        monthlyFee: 1000,
        deliverables: [
          "20 AI-generated pieces/mo (posts/carousels)",
          "4 short videos (Reels/TikTok) per month",
          "Automated scheduling & templates"
        ]
      },
      {
        tier: "growth",
        tierName: "Growth",
        setupFee: 5000,
        monthlyFee: 2500,
        deliverables: [
          "40 pieces/mo (text + image + video)",
          "Branded visual templates",
          "Weekly analytics & optimization"
        ]
      },
      {
        tier: "enterprise",
        tierName: "Enterprise",
        setupFee: 10000,
        monthlyFee: 5000,
        deliverables: [
          "80+ pieces/mo",
          "Campaign planning + seasonal themes",
          "A/B testing and performance reports"
        ]
      }
    ]
  },
  {
    id: "social-media",
    name: "Social Media Management",
    slug: "social-media",
    description: "Complete social media management with multi-platform posting, community engagement, and strategic analytics.",
    shortDescription: "Manage all your social platforms with AI automation",
    icon: Share2,
    type: "social-media",
    color: "bg-gradient-to-br from-purple-500 to-pink-600",
    features: [
      "Multi-platform management",
      "Scheduled posting",
      "Community engagement",
      "Analytics & reporting",
      "Strategy consultation"
    ],
    pricing: [
      {
        tier: "basic",
        tierName: "Basic",
        setupFee: 0,
        monthlyFee: 1000,
        deliverables: [
          "8-12 posts/mo",
          "1-2 platforms",
          "Basic engagement & reporting"
        ]
      },
      {
        tier: "growth",
        tierName: "Standard",
        setupFee: 0,
        monthlyFee: 2500,
        deliverables: [
          "20 posts/mo",
          "3-4 platforms",
          "Community engagement + monthly report"
        ]
      },
      {
        tier: "enterprise",
        tierName: "Premium",
        setupFee: 0,
        monthlyFee: 5000,
        deliverables: [
          "30+ posts/mo",
          "Daily posting",
          "Strategy calls, analytics, ad coordination"
        ]
      }
    ]
  },
  {
    id: "ecommerce-marketplace",
    name: "E-commerce Marketplace Creator",
    slug: "ecommerce-marketplace",
    description: "Full marketplace setup with payment integration, product management, SEO optimization, and customer flow automation.",
    shortDescription: "Build your marketplace with integrated payments",
    icon: ShoppingCart,
    type: "ecommerce-marketplace",
    color: "bg-gradient-to-br from-emerald-500 to-teal-600",
    features: [
      "Marketplace site setup",
      "Payment gateway integration",
      "Product upload & management",
      "SEO optimization",
      "Custom API integrations"
    ],
    pricing: [
      {
        tier: "basic",
        tierName: "Basic",
        setupFee: 3500,
        monthlyFee: 300,
        deliverables: [
          "Marketplace site (Shopify/Woo)",
          "Payment gateway setup",
          "Product upload (up to 50 items)"
        ]
      },
      {
        tier: "growth",
        tierName: "Growth",
        setupFee: 7500,
        monthlyFee: 500,
        deliverables: [
          "Up to 200 products",
          "Basic SEO + customer flows",
          "Analytics & training"
        ]
      },
      {
        tier: "enterprise",
        tierName: "Enterprise",
        setupFee: 15000,
        monthlyFee: 1000,
        deliverables: [
          "Unlimited products",
          "Custom APIs (inventory/CRM)",
          "Ongoing optimization"
        ]
      }
    ]
  },
  {
    id: "lead-generator",
    name: "Lead Generator",
    slug: "lead-generator",
    description: "Automated lead capture funnels with email/SMS sequences, CRM integration, lead scoring, and ROI dashboards.",
    shortDescription: "Capture and nurture leads automatically",
    icon: Users,
    type: "lead-generator",
    color: "bg-gradient-to-br from-orange-500 to-red-600",
    features: [
      "Lead capture funnels",
      "Email/SMS automation",
      "CRM integration",
      "Lead scoring",
      "ROI dashboards"
    ],
    pricing: [
      {
        tier: "basic",
        tierName: "Basic",
        setupFee: 2000,
        monthlyFee: 800,
        deliverables: [
          "DFY lead capture funnel",
          "3 automated email/SMS sequences",
          "Monthly lead delivery"
        ]
      },
      {
        tier: "growth",
        tierName: "Growth",
        setupFee: 5000,
        monthlyFee: 1800,
        deliverables: [
          "Multi-stage funnels",
          "CRM integration",
          "Lead scoring & nurture automation"
        ]
      },
      {
        tier: "enterprise",
        tierName: "Enterprise",
        setupFee: 10000,
        monthlyFee: 3500,
        deliverables: [
          "Advanced multi-channel lead gen",
          "Weekly optimization",
          "ROI dashboards"
        ]
      }
    ]
  },
  {
    id: "review-automation",
    name: "Customer Review Reply Automation",
    slug: "review-automation",
    description: "Automated review monitoring and AI-powered response generation across multiple platforms with sentiment analysis.",
    shortDescription: "Respond to customer reviews with AI",
    icon: MessageSquare,
    type: "review-automation",
    color: "bg-gradient-to-br from-cyan-500 to-blue-600",
    features: [
      "Review monitoring",
      "AI auto-responses",
      "Multi-platform support",
      "Sentiment analysis",
      "Escalation alerts"
    ],
    pricing: [
      {
        tier: "basic",
        tierName: "Basic",
        setupFee: 1500,
        monthlyFee: 500,
        deliverables: [
          "Setup review monitoring",
          "50 automated replies template",
          "Weekly reporting"
        ]
      },
      {
        tier: "growth",
        tierName: "Growth",
        setupFee: 3500,
        monthlyFee: 1200,
        deliverables: [
          "Multi-platform review automation",
          "Custom response logic",
          "Sentiment reporting"
        ]
      },
      {
        tier: "enterprise",
        tierName: "Enterprise",
        setupFee: 6000,
        monthlyFee: 2500,
        deliverables: [
          "Advanced AI auto-reply",
          "Alerts + escalation",
          "Quarterly performance calls"
        ]
      }
    ]
  },
  {
    id: "support-chatbot",
    name: "Support Chatbot Builder",
    slug: "support-chatbot",
    description: "Custom AI chatbot for customer support with FAQ automation, CRM integration, and multi-channel deployment.",
    shortDescription: "Build AI chatbots for customer support",
    icon: Bot,
    type: "support-chatbot",
    color: "bg-gradient-to-br from-violet-500 to-indigo-600",
    features: [
      "Custom chatbot creation",
      "FAQ automation",
      "Multi-channel deployment",
      "CRM & booking integration",
      "24/7 support fallback"
    ],
    pricing: [
      {
        tier: "basic",
        tierName: "Basic",
        setupFee: 2000,
        monthlyFee: 300,
        deliverables: [
          "Site chatbot with FAQ flows",
          "Up to 50 trained responses",
          "Monthly performance check"
        ]
      },
      {
        tier: "growth",
        tierName: "Growth",
        setupFee: 5000,
        monthlyFee: 900,
        deliverables: [
          "Multi-channel chat (web + FB/IG)",
          "CRM + booking integration",
          "Analytics dashboard"
        ]
      },
      {
        tier: "enterprise",
        tierName: "Enterprise",
        setupFee: 10000,
        monthlyFee: 2000,
        deliverables: [
          "Advanced AI logic/workflows",
          "24/7 fallback + escalation",
          "Dedicated support"
        ]
      }
    ]
  }
];

export function getProductBySlug(slug: string): ProductInfo | undefined {
  return productsData.find(p => p.slug === slug);
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
}
