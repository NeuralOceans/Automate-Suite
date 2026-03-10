import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Plus,
  Globe,
  Trash2,
  Edit3,
  Calendar,
  Loader2,
  Check,
  UtensilsCrossed,
  Camera,
  Megaphone,
  ShoppingBag,
  Laptop,
  Dumbbell,
  Building2,
  Briefcase,
  Upload,
  X,
  Link2,
  ExternalLink,
  Home,
  Users,
  Wrench,
  FolderOpen,
  BookOpen,
  Mail,
  DollarSign,
  HelpCircle,
  FileText,
  Lock,
  Layers,
  PanelTop,
  Type,
  Maximize,
  SplitSquareHorizontal,
  Play,
  Sparkles,
  Phone,
  MapPin,
  Clock,
  Target,
  MessageSquare,
  AlignJustify,
  AlignCenter,
  Minimize2,
  ArrowLeft,
  ArrowRight,
  Wand2,
  Paintbrush,
  LayoutList,
  Eye,
  EyeOff,
  ToggleLeft,
  LayoutGrid,
  Star,
  Quote,
  ChevronRight,
  Send,
  Zap,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { SiInstagram, SiFacebook, SiLinkedin, SiX, SiTiktok } from "react-icons/si";
import type { WebsiteProject } from "@shared/schema";

import templateRestaurant from "../assets/images/template-restaurant.png";
import templatePortfolio from "../assets/images/template-portfolio.png";
import templateAgency from "../assets/images/template-agency.png";
import templateEcommerce from "../assets/images/template-ecommerce.png";
import templateSaas from "../assets/images/template-saas.png";
import templateFitness from "../assets/images/template-fitness.png";
import templateRealestate from "../assets/images/template-realestate.png";
import templateConsulting from "../assets/images/template-consulting.png";

import styleMinimal from "../assets/images/style-minimal.png";
import styleBold from "../assets/images/style-bold.png";
import styleCorporate from "../assets/images/style-corporate.png";
import styleCreative from "../assets/images/style-creative.png";
import styleModern from "../assets/images/style-modern.png";
import styleDark from "../assets/images/style-dark.png";
import styleGlassmorphism from "../assets/images/style-glassmorphism.png";
import styleTech from "../assets/images/style-tech.png";

import sectionHero from "../assets/images/section-hero.png";
import sectionAbout from "../assets/images/section-about.png";
import sectionServices from "../assets/images/section-services.png";
import sectionTestimonials from "../assets/images/section-testimonials.png";
import sectionPricing from "../assets/images/section-pricing.png";
import sectionTeam from "../assets/images/section-team.png";
import sectionPortfolio from "../assets/images/section-portfolio.png";
import sectionFaq from "../assets/images/section-faq.png";
import sectionContact from "../assets/images/section-contact.png";
import sectionBlog from "../assets/images/section-blog.png";

import typeSinglePage from "../assets/images/type-single-page.png";
import typeMultiPage from "../assets/images/type-multi-page.png";

const sectionImages: Record<string, string> = {
  hero: sectionHero,
  about: sectionAbout,
  services: sectionServices,
  testimonials: sectionTestimonials,
  pricing: sectionPricing,
  team: sectionTeam,
  portfolio: sectionPortfolio,
  faq: sectionFaq,
  contact: sectionContact,
  blog: sectionBlog,
};

const templateImages: Record<string, string> = {
  restaurant: templateRestaurant,
  portfolio: templatePortfolio,
  agency: templateAgency,
  ecommerce: templateEcommerce,
  saas: templateSaas,
  fitness: templateFitness,
  realestate: templateRealestate,
  consulting: templateConsulting,
};

const styleImages: Record<string, string> = {
  minimal: styleMinimal,
  bold: styleBold,
  corporate: styleCorporate,
  creative: styleCreative,
  modern: styleModern,
  dark: styleDark,
  glassmorphism: styleGlassmorphism,
  tech: styleTech,
};

const websiteTemplates = [
  {
    id: "restaurant",
    name: "Restaurant & Cafe",
    industry: "Restaurant & Food",
    icon: "UtensilsCrossed",
    description: "Menu showcase, reservations, hours & location",
    tone: "casual",
    style: "modern",
    sections: ["hero", "about", "services", "testimonials", "contact"],
    colors: ["#d97706", "#92400e", "#fbbf24"],
    audience: "Local diners and food enthusiasts",
    goal: "Showcase menu, attract local customers, and enable reservations",
  },
  {
    id: "portfolio",
    name: "Creative Portfolio",
    industry: "Photography",
    icon: "Camera",
    description: "Showcase work, bio, and contact info",
    tone: "elegant",
    style: "creative",
    sections: ["hero", "about", "portfolio", "testimonials", "contact"],
    colors: ["#1a1a2e", "#e2e8f0", "#a78bfa"],
    audience: "Potential clients and creative directors",
    goal: "Display portfolio of work, attract new clients, and provide easy contact",
  },
  {
    id: "agency",
    name: "Marketing Agency",
    industry: "Marketing Agency",
    icon: "Megaphone",
    description: "Services, case studies, team & contact",
    tone: "professional",
    style: "corporate",
    sections: ["hero", "about", "services", "portfolio", "team", "testimonials", "contact"],
    colors: ["#3b82f6", "#1e40af", "#60a5fa"],
    audience: "Business owners looking for marketing help",
    goal: "Generate leads, showcase services and past results, establish authority",
  },
  {
    id: "ecommerce",
    name: "Online Store",
    industry: "Retail & E-commerce",
    icon: "ShoppingBag",
    description: "Products, features, pricing & checkout",
    tone: "bold",
    style: "modern",
    sections: ["hero", "services", "pricing", "testimonials", "faq", "contact"],
    colors: ["#10b981", "#065f46", "#34d399"],
    audience: "Online shoppers looking for quality products",
    goal: "Sell products, build trust, and make checkout easy",
  },
  {
    id: "saas",
    name: "SaaS Product",
    industry: "Technology",
    icon: "Laptop",
    description: "Features, pricing plans, demo & signup",
    tone: "professional",
    style: "minimal",
    sections: ["hero", "about", "services", "pricing", "testimonials", "faq", "contact"],
    colors: ["#6366f1", "#4f46e5", "#818cf8"],
    audience: "Business professionals and decision makers",
    goal: "Convert visitors to trial users, explain product value, show pricing",
  },
  {
    id: "fitness",
    name: "Fitness & Gym",
    industry: "Health & Fitness",
    icon: "Dumbbell",
    description: "Classes, trainers, membership & schedules",
    tone: "bold",
    style: "bold",
    sections: ["hero", "about", "services", "team", "pricing", "testimonials", "contact"],
    colors: ["#ef4444", "#dc2626", "#f87171"],
    audience: "Health-conscious individuals looking to get in shape",
    goal: "Attract new members, showcase facilities and trainers, sell memberships",
  },
  {
    id: "realestate",
    name: "Real Estate",
    industry: "Real Estate",
    icon: "Building2",
    description: "Listings, agent profile, testimonials",
    tone: "elegant",
    style: "corporate",
    sections: ["hero", "about", "services", "portfolio", "testimonials", "contact"],
    colors: ["#0d9488", "#115e59", "#2dd4bf"],
    audience: "Home buyers and sellers in the local market",
    goal: "Generate property inquiries, showcase listings, build agent credibility",
  },
  {
    id: "consulting",
    name: "Consulting Firm",
    industry: "Consulting",
    icon: "Briefcase",
    description: "Expertise, process, results & booking",
    tone: "professional",
    style: "minimal",
    sections: ["hero", "about", "services", "testimonials", "faq", "contact"],
    colors: ["#1e293b", "#334155", "#94a3b8"],
    audience: "Business executives seeking expert guidance",
    goal: "Establish expertise, explain methodology, and generate consultation bookings",
  },
];

const templateIcons: Record<string, any> = {
  UtensilsCrossed, Camera, Megaphone, ShoppingBag, Laptop, Dumbbell, Building2, Briefcase,
};

export default function WebsiteBuilderPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [showNewForm, setShowNewForm] = useState(false);
  const [creationStep, setCreationStep] = useState(1);
  const [pageCustomizationMode, setPageCustomizationMode] = useState<"ai" | "custom">("ai");
  const [activeCustomizePage, setActiveCustomizePage] = useState<string>("home");
  const [perPageSettings, setPerPageSettings] = useState<Record<string, { heroStyle: string; layoutDensity: string; layoutTemplate: string }>>({});
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [customHexInput, setCustomHexInput] = useState("");
  const [showPreview, setShowPreview] = useState(true);
  const [prefillContent, setPrefillContent] = useState(true);
  const [layoutVariations, setLayoutVariations] = useState<null | { variations: Array<{ id: string; label: string; heroStyle: string; sectionOrder: string[]; colorEmphasis: string }> }>(null);
  const [selectedVariation, setSelectedVariation] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [inspirationUrls, setInspirationUrls] = useState<{url: string; notes: string}[]>([]);
  const [newInspirationUrl, setNewInspirationUrl] = useState("");
  const [newInspirationNotes, setNewInspirationNotes] = useState("");

  const { data: projects, isLoading } = useQuery<WebsiteProject[]>({
    queryKey: ["/api/website-projects"],
  });

  const [competitorUrls, setCompetitorUrls] = useState<{url: string; notes: string}[]>([]);
  const [newCompetitorUrl, setNewCompetitorUrl] = useState("");
  const [newCompetitorNotes, setNewCompetitorNotes] = useState("");

  const [formData, setFormData] = useState({
    businessName: "",
    industry: "",
    audience: "",
    brandColors: ["#6366F1", "#8B5CF6", "#10B981"],
    tone: "professional",
    goal: "",
    businessDescription: "",
    ctaText: "",
    fontPairing: "modern-sans",
    layoutDensity: "balanced" as "spacious" | "balanced" | "compact",
    heroStyle: "fullscreen" as "fullscreen" | "split" | "video" | "gradient" | "parallax" | "particle",
    selectedStyle: "modern",
    websiteType: "" as "" | "single" | "multi",
    sections: ["hero", "about", "services", "testimonials", "contact"],
    selectedPages: ["home"] as string[],
    contactInfo: { phone: "", email: "", address: "", hours: "" },
    socialLinks: { instagram: "", facebook: "", linkedin: "", x: "", tiktok: "" },
  });

  const createMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("POST", "/api/website-projects", data);
      return res.json();
    },
    onSuccess: (project: WebsiteProject) => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects"] });
      toast({ title: "Project Created", description: "Your website project is ready. Let's start building!" });
      navigate(`/website-builder/${project.id}`);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/website-projects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-projects"] });
      toast({ title: "Deleted", description: "Project has been removed." });
    },
  });

  const industries = [
    "Restaurant & Food", "Health & Fitness", "Real Estate", "Technology",
    "Education", "Beauty & Wellness", "Legal Services", "Finance",
    "Retail & E-commerce", "Construction", "Marketing Agency", "Photography",
    "Consulting", "Healthcare", "Automotive", "Other",
  ];

  const tones = [
    { value: "professional", label: "Professional", example: "We deliver industry-leading solutions tailored to your needs." },
    { value: "casual", label: "Casual & Friendly", example: "Hey there! Let's make something awesome together." },
    { value: "bold", label: "Bold & Confident", example: "We don't follow trends. We set them." },
    { value: "elegant", label: "Elegant & Luxurious", example: "Experience refined excellence in every detail." },
    { value: "playful", label: "Playful & Fun", example: "Ready for some magic? Let's dive in!" },
    { value: "minimalist", label: "Minimalist & Clean", example: "Simple. Effective. Done." },
  ];

  const brandColorPresets = [
    { name: "Ocean Blue", colors: ["#0EA5E9", "#0284C7", "#38BDF8"], desc: "Tech, Healthcare, Finance" },
    { name: "Sunset Warm", colors: ["#F97316", "#EF4444", "#FBBF24"], desc: "Food, Entertainment, Travel" },
    { name: "Forest Green", colors: ["#10B981", "#059669", "#34D399"], desc: "Wellness, Organic, Eco" },
    { name: "Royal Purple", colors: ["#8B5CF6", "#7C3AED", "#A78BFA"], desc: "Creative, Luxury, Beauty" },
    { name: "Rose Gold", colors: ["#F43F5E", "#EC4899", "#FB7185"], desc: "Fashion, Beauty, Events" },
    { name: "Midnight", colors: ["#1E293B", "#334155", "#6366F1"], desc: "Corporate, SaaS, Agency" },
    { name: "Earth Tone", colors: ["#92400E", "#B45309", "#D97706"], desc: "Real Estate, Legal, Craft" },
    { name: "Fresh Mint", colors: ["#14B8A6", "#06B6D4", "#22D3EE"], desc: "Startup, Health, Youth" },
  ];

  const styleTemplates = [
    { id: "minimal", label: "Minimal", desc: "Clean lines, lots of white space, simple typography" },
    { id: "bold", label: "Bold", desc: "Strong colors, large fonts, impactful layouts" },
    { id: "corporate", label: "Corporate", desc: "Professional, structured, trustworthy" },
    { id: "creative", label: "Creative", desc: "Dynamic layouts, unique shapes, artistic" },
    { id: "modern", label: "Modern", desc: "Contemporary design, smooth gradients, trendy" },
    { id: "dark", label: "Dark", desc: "Dark backgrounds, dramatic contrast, moody elegance" },
    { id: "glassmorphism", label: "Glassmorphism", desc: "Frosted glass panels, translucent layers, soft blurs" },
    { id: "tech", label: "Tech", desc: "Neon accents, grid patterns, futuristic digital feel" },
  ];

  const fontPairings = [
    { id: "modern-sans", label: "Modern Sans", heading: "Inter", body: "DM Sans", desc: "Clean and versatile, great for tech and business" },
    { id: "classic-serif", label: "Classic Serif", heading: "Playfair Display", body: "Lora", desc: "Elegant and timeless, perfect for luxury and editorial" },
    { id: "geometric", label: "Geometric", heading: "Poppins", body: "Nunito", desc: "Friendly and approachable, ideal for startups" },
    { id: "professional", label: "Professional", heading: "Montserrat", body: "Open Sans", desc: "Trustworthy and readable, suits corporate sites" },
    { id: "editorial", label: "Editorial", heading: "Merriweather", body: "Source Sans 3", desc: "Story-driven, perfect for blogs and magazines" },
    { id: "minimalist", label: "Minimalist", heading: "Space Grotesk", body: "IBM Plex Sans", desc: "Technical and precise, great for SaaS and tools" },
  ];

  const layoutDensityOptions = [
    { id: "spacious" as const, label: "Spacious", desc: "Generous whitespace, breathing room between elements", icon: AlignJustify },
    { id: "balanced" as const, label: "Balanced", desc: "Standard spacing, comfortable reading experience", icon: AlignCenter },
    { id: "compact" as const, label: "Compact", desc: "Information-dense, fits more content above the fold", icon: Minimize2 },
  ];

  const heroStyleOptions = [
    { id: "fullscreen" as const, label: "Full-Screen Cinematic", desc: "Dramatic full-viewport hero with layered visuals and parallax", icon: Maximize },
    { id: "split" as const, label: "Split Layout", desc: "Text on one side, image/visual on the other (60/40)", icon: SplitSquareHorizontal },
    { id: "video" as const, label: "Video Background", desc: "Looping video with dark overlay and animated text reveal", icon: Play },
    { id: "gradient" as const, label: "Animated Gradient", desc: "Bold animated gradients with floating geometric shapes", icon: Sparkles },
    { id: "parallax" as const, label: "Parallax Layers", desc: "Multi-layer parallax scrolling with depth effects", icon: Layers },
    { id: "particle" as const, label: "Particle Animation", desc: "Canvas-based particle effects with interactive movement", icon: Zap },
  ];

  const sectionOptions = [
    { id: "hero", label: "Hero Banner", desc: "Cinematic headline, dual CTAs, and animated reveal" },
    { id: "trust-bar", label: "Trust/Logo Bar", desc: "Scrolling marquee of client logos and partner brands" },
    { id: "about", label: "About Us", desc: "Company story, mission, values, and key stats" },
    { id: "services", label: "Services", desc: "Feature cards with icons, descriptions, and hover effects" },
    { id: "testimonials", label: "Testimonials", desc: "Customer quotes with ratings, photos, and carousel" },
    { id: "stats", label: "Statistics Counter", desc: "Animated number counters with key metrics" },
    { id: "pricing", label: "Pricing", desc: "Tiered plans with monthly/annual toggle switch" },
    { id: "team", label: "Our Team", desc: "Team member grid with hover overlays and bios" },
    { id: "portfolio", label: "Portfolio", desc: "Masonry gallery with categories and lightbox" },
    { id: "timeline", label: "Timeline", desc: "Company history or project phases with milestone dots" },
    { id: "faq", label: "FAQ", desc: "Accordion-style with smooth expand/collapse animations" },
    { id: "contact", label: "Contact", desc: "Split layout: form + info sidebar + map placeholder" },
    { id: "blog", label: "Blog Preview", desc: "Article cards with dates, categories, and excerpts" },
    { id: "cta-band", label: "CTA Band", desc: "Full-width call-to-action with newsletter signup" },
    { id: "tabs", label: "Tabbed Content", desc: "Interactive tabbed sections for feature details" },
    { id: "video-embed", label: "Video Showcase", desc: "Embedded video section with lightbox playback" },
    { id: "before-after", label: "Before & After", desc: "Interactive slider comparing two images/states" },
  ];

  const pageOptions = [
    { id: "home", label: "Home", desc: "Your main landing page with key sections", icon: Home, required: true },
    { id: "about", label: "About", desc: "Company story, mission, and values", icon: Users },
    { id: "services", label: "Services", desc: "What you offer with detailed descriptions", icon: Wrench },
    { id: "portfolio", label: "Portfolio", desc: "Showcase your work and case studies", icon: FolderOpen },
    { id: "blog", label: "Blog", desc: "Articles, news, and updates", icon: BookOpen },
    { id: "contact", label: "Contact", desc: "Get in touch form and info", icon: Mail },
    { id: "pricing", label: "Pricing", desc: "Plans, packages, and pricing details", icon: DollarSign },
    { id: "faq", label: "FAQ", desc: "Answers to common questions", icon: HelpCircle },
    { id: "terms", label: "Terms & Privacy", desc: "Legal pages for your business", icon: FileText },
  ];

  const templatePageDefaults: Record<string, string[]> = {
    restaurant: ["home", "about", "contact"],
    portfolio: ["home", "about", "portfolio", "contact"],
    agency: ["home", "about", "services", "portfolio", "contact"],
    ecommerce: ["home", "pricing", "faq", "contact"],
    saas: ["home", "about", "pricing", "faq", "contact"],
    fitness: ["home", "about", "services", "pricing", "contact"],
    realestate: ["home", "about", "portfolio", "contact"],
    consulting: ["home", "about", "services", "faq", "contact"],
  };

  const togglePage = (pageId: string) => {
    if (pageId === "home") return;
    setFormData(prev => ({
      ...prev,
      selectedPages: prev.selectedPages.includes(pageId)
        ? prev.selectedPages.filter(p => p !== pageId)
        : [...prev.selectedPages, pageId],
    }));
  };

  const toggleSection = (sectionId: string) => {
    setFormData(prev => ({
      ...prev,
      sections: prev.sections.includes(sectionId)
        ? prev.sections.filter(s => s !== sectionId)
        : [...prev.sections, sectionId],
    }));
  };

  const updateColor = (index: number, color: string) => {
    setFormData(prev => {
      const colors = [...prev.brandColors];
      colors[index] = color;
      return { ...prev, brandColors: colors };
    });
  };

  const addCustomColor = () => {
    const hex = customHexInput.trim();
    if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) {
      toast({ title: "Invalid Color", description: "Please enter a valid hex color like #FF5733", variant: "destructive" });
      return;
    }
    setFormData(prev => ({ ...prev, brandColors: [...prev.brandColors, hex] }));
    setCustomHexInput("");
  };

  const removeColor = (index: number) => {
    if (formData.brandColors.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      brandColors: prev.brandColors.filter((_, i) => i !== index),
    }));
  };

  const applyColorPreset = (colors: string[]) => {
    setFormData(prev => ({ ...prev, brandColors: [...colors] }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid File", description: "Please upload an image file (PNG, JPG, SVG)", variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLogoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const applyTemplate = (template: typeof websiteTemplates[0]) => {
    setSelectedTemplate(template.id);
    const pages = templatePageDefaults[template.id] || ["home"];
    const isMulti = pages.length > 1;
    setFormData(prev => ({
      ...prev,
      industry: template.industry,
      audience: template.audience,
      tone: template.tone,
      goal: template.goal,
      selectedStyle: template.style,
      sections: template.sections,
      brandColors: template.colors,
      websiteType: isMulti ? "multi" : "single",
      selectedPages: pages,
    }));
  };

  const addInspirationUrl = () => {
    const url = newInspirationUrl.trim();
    if (!url) return;
    try {
      new URL(url.startsWith("http") ? url : `https://${url}`);
    } catch {
      toast({ title: "Invalid URL", description: "Please enter a valid website address.", variant: "destructive" });
      return;
    }
    if (inspirationUrls.length >= 5) {
      toast({ title: "Limit Reached", description: "You can add up to 5 inspiration websites.", variant: "destructive" });
      return;
    }
    const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;
    setInspirationUrls(prev => [...prev, { url: normalizedUrl, notes: newInspirationNotes.trim() }]);
    setNewInspirationUrl("");
    setNewInspirationNotes("");
  };

  const removeInspirationUrl = (index: number) => {
    setInspirationUrls(prev => prev.filter((_, i) => i !== index));
  };

  const addCompetitorUrl = () => {
    const url = newCompetitorUrl.trim();
    if (!url) return;
    try {
      new URL(url.startsWith("http") ? url : `https://${url}`);
    } catch {
      toast({ title: "Invalid URL", description: "Please enter a valid website address.", variant: "destructive" });
      return;
    }
    if (competitorUrls.length >= 5) {
      toast({ title: "Limit Reached", description: "You can add up to 5 competitor websites.", variant: "destructive" });
      return;
    }
    const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;
    setCompetitorUrls(prev => [...prev, { url: normalizedUrl, notes: newCompetitorNotes.trim() }]);
    setNewCompetitorUrl("");
    setNewCompetitorNotes("");
  };

  const removeCompetitorUrl = (index: number) => {
    setCompetitorUrls(prev => prev.filter((_, i) => i !== index));
  };

  const layoutTemplateOptions = [
    { id: "standard", label: "Standard", desc: "Classic top-to-bottom content flow" },
    { id: "alternating", label: "Alternating", desc: "Content and images alternate sides" },
    { id: "centered", label: "Centered", desc: "Everything centered with narrow width" },
  ];

  const initializePerPageSettings = () => {
    const settings: Record<string, { heroStyle: string; layoutDensity: string; layoutTemplate: string }> = {};
    formData.selectedPages.forEach(pageId => {
      settings[pageId] = perPageSettings[pageId] || {
        heroStyle: formData.heroStyle,
        layoutDensity: formData.layoutDensity,
        layoutTemplate: "standard",
      };
    });
    setPerPageSettings(settings);
    if (!formData.selectedPages.includes(activeCustomizePage)) {
      setActiveCustomizePage(formData.selectedPages[0] || "home");
    }
  };

  const updatePageSetting = (pageId: string, key: string, value: string) => {
    setPerPageSettings(prev => ({
      ...prev,
      [pageId]: { ...prev[pageId], [key]: value },
    }));
  };

  const handleGoToStep2 = () => {
    if (!formData.businessName.trim() || !formData.industry.trim() || !formData.audience.trim() || !formData.goal.trim()) {
      toast({ title: "Missing Fields", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }
    if (!formData.websiteType) {
      toast({ title: "Choose Website Type", description: "Please select Single-Page or Multi-Page for your website.", variant: "destructive" });
      return;
    }
    if (formData.websiteType === "multi") {
      initializePerPageSettings();
      setCreationStep(2);
    } else {
      generateVariations();
    }
  };

  const handleCreate = () => {
    const pageItems = formData.selectedPages.map((pageId, index) => {
      const pageDef = pageOptions.find(p => p.id === pageId);
      return {
        id: pageId,
        title: pageDef?.label || pageId,
        slug: pageId === "home" ? "/" : `/${pageId}`,
        html: "",
        navOrder: index,
      };
    });
    const payload: any = {
      ...formData,
      pageCustomizationMode,
      pageCustomizations: pageCustomizationMode === "custom" ? perPageSettings : {},
      prefillContent,
      layoutVariation: selectedVariation,
      pages: {
        activePageId: "home",
        items: pageItems,
      },
    };
    delete payload.selectedPages;
    if (inspirationUrls.length > 0) {
      payload.inspiration = { urls: inspirationUrls, images: [], notes: "" };
    }
    if (competitorUrls.length > 0) {
      payload.competitors = competitorUrls;
    }
    createMutation.mutate(payload);
  };

  const generateVariations = () => {
    const sections = formData.websiteType === "single" ? formData.sections : ["hero", "about", "services", "testimonials", "contact"];
    const variations = [
      { id: "classic", label: "Classic", heroStyle: formData.heroStyle, sectionOrder: [...sections], colorEmphasis: "primary" },
      { id: "bold-hero", label: "Bold Impact", heroStyle: "fullscreen", sectionOrder: [...sections], colorEmphasis: "vibrant" },
      { id: "split-intro", label: "Split Intro", heroStyle: "split", sectionOrder: [sections[0], ...sections.slice(1).reverse()], colorEmphasis: "subtle" },
      { id: "gradient-flow", label: "Gradient Flow", heroStyle: "gradient", sectionOrder: sections.length > 2 ? [sections[0], sections[sections.length - 1], ...sections.slice(1, -1)] : [...sections], colorEmphasis: "gradient" },
    ];
    setLayoutVariations({ variations });
    setSelectedVariation("classic");
    setCreationStep(3);
  };

  const currentFont = fontPairings.find(fp => fp.id === formData.fontPairing) || fontPairings[0];
  const primaryColor = formData.brandColors[0] || "#6366F1";
  const secondaryColor = formData.brandColors[1] || "#8B5CF6";
  const accentColor = formData.brandColors[2] || "#10B981";

  const renderLivePreview = () => {
    const businessName = formData.businessName || "Your Business";
    const ctaText = formData.ctaText || "Get Started";
    const activeSections = formData.websiteType === "single" ? formData.sections : ["hero", "about", "services", "contact"];
    const densityPadding = formData.layoutDensity === "spacious" ? "p-4" : formData.layoutDensity === "compact" ? "p-2" : "p-3";
    const densityGap = formData.layoutDensity === "spacious" ? "gap-4" : formData.layoutDensity === "compact" ? "gap-1.5" : "gap-2.5";
    const isDarkStyle = formData.selectedStyle === "dark" || formData.selectedStyle === "tech";
    const bgColor = isDarkStyle ? "#1a1a2e" : "#ffffff";
    const textColor = isDarkStyle ? "#e2e8f0" : "#1e293b";
    const mutedTextColor = isDarkStyle ? "#94a3b8" : "#64748b";
    const cardBg = isDarkStyle ? "#252542" : "#f8fafc";
    const borderColor = isDarkStyle ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";

    return (
      <div
        className={`w-full rounded-md overflow-hidden border border-border/30 text-xs select-none ${densityGap} flex flex-col`}
        style={{ backgroundColor: bgColor, color: textColor, fontFamily: `"${currentFont.body}", sans-serif` }}
        data-testid="live-preview-container"
      >
        <div className="flex items-center justify-between px-3 py-2" style={{ borderBottom: `1px solid ${borderColor}` }}>
          <div className="flex items-center gap-2">
            {logoPreview && <img src={logoPreview} alt="" className="h-4 w-4 rounded-sm object-contain" />}
            <span className="font-semibold text-[11px]" style={{ fontFamily: `"${currentFont.heading}", sans-serif`, color: textColor }}>{businessName}</span>
          </div>
          <div className="flex gap-3">
            {(formData.websiteType === "multi" ? formData.selectedPages.slice(0, 4) : ["Home", "About", "Contact"]).map((p, i) => (
              <span key={i} className="text-[9px]" style={{ color: mutedTextColor }}>{typeof p === "string" ? (p.charAt(0).toUpperCase() + p.slice(1)) : p}</span>
            ))}
          </div>
        </div>

        {formData.heroStyle === "fullscreen" && (
          <div className="relative" style={{ background: `linear-gradient(135deg, ${primaryColor}22, ${secondaryColor}15)`, minHeight: 80 }}>
            <div className={`flex flex-col items-center justify-center text-center ${densityPadding}`} style={{ minHeight: 80 }}>
              <p className="font-bold text-sm leading-tight" style={{ fontFamily: `"${currentFont.heading}", sans-serif`, color: textColor }}>{businessName}</p>
              <p className="text-[9px] mt-1" style={{ color: mutedTextColor }}>Welcome to our website</p>
              <div className="mt-2 px-3 py-1 rounded-md text-[9px] font-medium text-white" style={{ backgroundColor: primaryColor }}>{ctaText}</div>
            </div>
          </div>
        )}
        {formData.heroStyle === "split" && (
          <div className="flex" style={{ minHeight: 80 }}>
            <div className={`w-1/2 flex flex-col justify-center ${densityPadding}`}>
              <p className="font-bold text-sm leading-tight" style={{ fontFamily: `"${currentFont.heading}", sans-serif`, color: textColor }}>{businessName}</p>
              <p className="text-[9px] mt-1" style={{ color: mutedTextColor }}>We help your business grow</p>
              <div className="mt-2 px-3 py-1 rounded-md text-[9px] font-medium text-white w-fit" style={{ backgroundColor: primaryColor }}>{ctaText}</div>
            </div>
            <div className="w-1/2" style={{ background: `linear-gradient(135deg, ${primaryColor}20, ${secondaryColor}15)` }} />
          </div>
        )}
        {formData.heroStyle === "video" && (
          <div className="relative" style={{ background: `linear-gradient(to right, ${primaryColor}15, ${secondaryColor}10)`, minHeight: 80 }}>
            <div className={`flex flex-col items-center justify-center text-center ${densityPadding}`} style={{ minHeight: 80 }}>
              <p className="font-bold text-sm leading-tight" style={{ fontFamily: `"${currentFont.heading}", sans-serif`, color: textColor }}>{businessName}</p>
              <p className="text-[9px] mt-1" style={{ color: mutedTextColor }}>Watch our story</p>
              <div className="mt-2 px-3 py-1 rounded-md text-[9px] font-medium text-white" style={{ backgroundColor: primaryColor }}>{ctaText}</div>
            </div>
            <div className="absolute bottom-2 right-2 flex items-center justify-center w-5 h-5 rounded-full" style={{ backgroundColor: `${primaryColor}30` }}>
              <Play className="h-2.5 w-2.5" style={{ color: primaryColor }} />
            </div>
          </div>
        )}
        {formData.heroStyle === "gradient" && (
          <div className={`flex flex-col items-center justify-center text-center ${densityPadding}`} style={{ background: `linear-gradient(135deg, ${primaryColor}30, ${secondaryColor}20, ${accentColor}15)`, minHeight: 80 }}>
            <p className="font-bold text-sm leading-tight" style={{ fontFamily: `"${currentFont.heading}", sans-serif`, color: textColor }}>{businessName}</p>
            <p className="text-[9px] mt-1" style={{ color: mutedTextColor }}>Innovative solutions for you</p>
            <div className="mt-2 px-3 py-1 rounded-md text-[9px] font-medium text-white" style={{ backgroundColor: primaryColor }}>{ctaText}</div>
          </div>
        )}
        {formData.heroStyle === "parallax" && (
          <div className="relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${primaryColor}18, ${secondaryColor}12)`, minHeight: 80 }}>
            <div className="absolute top-1 left-2 w-8 h-8 rounded-full" style={{ backgroundColor: `${primaryColor}10`, border: `1px solid ${primaryColor}15` }} />
            <div className="absolute bottom-0 right-1 w-12 h-4 rounded-sm" style={{ backgroundColor: `${secondaryColor}08` }} />
            <div className={`relative z-10 flex flex-col items-center justify-center text-center ${densityPadding}`} style={{ minHeight: 80 }}>
              <p className="font-bold text-sm leading-tight" style={{ fontFamily: `"${currentFont.heading}", sans-serif`, color: textColor }}>{businessName}</p>
              <p className="text-[9px] mt-1" style={{ color: mutedTextColor }}>Layered depth experience</p>
              <div className="flex gap-1.5 mt-2">
                <div className="px-3 py-1 rounded-md text-[9px] font-medium text-white" style={{ backgroundColor: primaryColor }}>{ctaText}</div>
                <div className="px-3 py-1 rounded-md text-[9px] font-medium border" style={{ borderColor: `${primaryColor}40`, color: primaryColor }}>Learn More</div>
              </div>
            </div>
          </div>
        )}
        {formData.heroStyle === "particle" && (
          <div className="relative" style={{ backgroundColor: `${primaryColor}08`, minHeight: 80 }}>
            {[...Array(6)].map((_, i) => (
              <div key={i} className="absolute w-0.5 h-0.5 rounded-full" style={{ backgroundColor: `${primaryColor}25`, top: `${10 + (i * 13) % 70}%`, left: `${5 + (i * 19) % 85}%` }} />
            ))}
            <div className={`relative z-10 flex flex-col items-center justify-center text-center ${densityPadding}`} style={{ minHeight: 80 }}>
              <p className="font-bold text-sm leading-tight" style={{ fontFamily: `"${currentFont.heading}", sans-serif`, color: textColor }}>{businessName}</p>
              <p className="text-[9px] mt-1" style={{ color: mutedTextColor }}>Interactive particle canvas</p>
              <div className="flex gap-1.5 mt-2">
                <div className="px-3 py-1 rounded-md text-[9px] font-medium text-white" style={{ backgroundColor: primaryColor }}>{ctaText}</div>
                <div className="px-3 py-1 rounded-md text-[9px] font-medium border" style={{ borderColor: `${primaryColor}40`, color: primaryColor }}>Learn More</div>
              </div>
            </div>
          </div>
        )}
        {!formData.heroStyle && (
          <div className={`flex flex-col items-center justify-center text-center ${densityPadding}`} style={{ background: `linear-gradient(135deg, ${primaryColor}15, ${secondaryColor}10)`, minHeight: 70 }}>
            <p className="font-bold text-sm leading-tight" style={{ fontFamily: `"${currentFont.heading}", sans-serif`, color: textColor }}>{businessName}</p>
            <p className="text-[9px] mt-1" style={{ color: mutedTextColor }}>Your website preview</p>
          </div>
        )}

        {activeSections.includes("about") && (
          <div className={densityPadding}>
            <p className="font-semibold text-[10px] mb-1" style={{ fontFamily: `"${currentFont.heading}", sans-serif` }}>About Us</p>
            <div className="flex gap-2">
              <div className="w-1/3 rounded-sm" style={{ backgroundColor: `${primaryColor}12`, height: 32 }} />
              <div className="flex-1 space-y-1">
                <div className="h-1.5 rounded-sm w-full" style={{ backgroundColor: `${textColor}15` }} />
                <div className="h-1.5 rounded-sm w-4/5" style={{ backgroundColor: `${textColor}10` }} />
                <div className="h-1.5 rounded-sm w-full" style={{ backgroundColor: `${textColor}10` }} />
              </div>
            </div>
          </div>
        )}

        {activeSections.includes("services") && (
          <div className={densityPadding}>
            <p className="font-semibold text-[10px] mb-1.5 text-center" style={{ fontFamily: `"${currentFont.heading}", sans-serif` }}>Our Services</p>
            <div className="grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map(i => (
                <div key={i} className="rounded-sm flex flex-col items-center gap-1 p-1.5" style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}` }}>
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: `${[primaryColor, secondaryColor, accentColor][i]}25` }} />
                  <div className="h-1 w-3/4 rounded-sm" style={{ backgroundColor: `${textColor}15` }} />
                  <div className="h-0.5 w-full rounded-sm" style={{ backgroundColor: `${textColor}08` }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSections.includes("testimonials") && (
          <div className={densityPadding} style={{ backgroundColor: cardBg }}>
            <p className="font-semibold text-[10px] mb-1.5 text-center" style={{ fontFamily: `"${currentFont.heading}", sans-serif` }}>What People Say</p>
            <div className="flex gap-1.5">
              {[0, 1].map(i => (
                <div key={i} className="flex-1 rounded-sm p-1.5" style={{ border: `1px solid ${borderColor}` }}>
                  <Quote className="h-2 w-2 mb-0.5" style={{ color: `${primaryColor}60` }} />
                  <div className="space-y-0.5">
                    <div className="h-0.5 w-full rounded-sm" style={{ backgroundColor: `${textColor}10` }} />
                    <div className="h-0.5 w-3/4 rounded-sm" style={{ backgroundColor: `${textColor}08` }} />
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: `${primaryColor}20` }} />
                    <div className="h-0.5 w-8 rounded-sm" style={{ backgroundColor: `${textColor}12` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSections.includes("pricing") && (
          <div className={densityPadding}>
            <p className="font-semibold text-[10px] mb-1.5 text-center" style={{ fontFamily: `"${currentFont.heading}", sans-serif` }}>Pricing</p>
            <div className="flex gap-1">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex-1 rounded-sm p-1.5 flex flex-col items-center gap-0.5" style={{ backgroundColor: i === 1 ? `${primaryColor}08` : cardBg, border: `1px solid ${i === 1 ? `${primaryColor}30` : borderColor}` }}>
                  <div className="h-1 w-2/3 rounded-sm" style={{ backgroundColor: `${textColor}12` }} />
                  <div className="text-[8px] font-bold" style={{ color: primaryColor }}>{["$9", "$29", "$59"][i]}</div>
                  <div className="h-0.5 w-full rounded-sm" style={{ backgroundColor: `${textColor}06` }} />
                  <div className="h-0.5 w-4/5 rounded-sm" style={{ backgroundColor: `${textColor}06` }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSections.includes("team") && (
          <div className={densityPadding}>
            <p className="font-semibold text-[10px] mb-1.5 text-center" style={{ fontFamily: `"${currentFont.heading}", sans-serif` }}>Our Team</p>
            <div className="flex gap-2 justify-center">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex flex-col items-center gap-0.5">
                  <div className="h-5 w-5 rounded-full" style={{ backgroundColor: `${[primaryColor, secondaryColor, accentColor][i]}20` }} />
                  <div className="h-0.5 w-6 rounded-sm" style={{ backgroundColor: `${textColor}12` }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSections.includes("portfolio") && (
          <div className={densityPadding}>
            <p className="font-semibold text-[10px] mb-1.5 text-center" style={{ fontFamily: `"${currentFont.heading}", sans-serif` }}>Portfolio</p>
            <div className="grid grid-cols-3 gap-1">
              {[0, 1, 2, 3, 4, 5].map(i => (
                <div key={i} className="h-4 rounded-sm" style={{ backgroundColor: `${[primaryColor, secondaryColor, accentColor][i % 3]}12` }} />
              ))}
            </div>
          </div>
        )}

        {activeSections.includes("faq") && (
          <div className={densityPadding}>
            <p className="font-semibold text-[10px] mb-1 text-center" style={{ fontFamily: `"${currentFont.heading}", sans-serif` }}>FAQ</p>
            <div className="space-y-0.5">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex items-center gap-1 p-1 rounded-sm" style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}` }}>
                  <ChevronRight className="h-2 w-2 flex-shrink-0" style={{ color: primaryColor }} />
                  <div className={`h-0.5 rounded-sm ${["w-3/4", "w-3/5", "w-4/5"][i]}`} style={{ backgroundColor: `${textColor}12` }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSections.includes("contact") && (
          <div className={densityPadding}>
            <p className="font-semibold text-[10px] mb-1.5 text-center" style={{ fontFamily: `"${currentFont.heading}", sans-serif` }}>Contact</p>
            <div className="flex gap-2">
              <div className="flex-1 space-y-1">
                <div className="h-2 rounded-sm" style={{ backgroundColor: `${textColor}08`, border: `1px solid ${borderColor}` }} />
                <div className="h-2 rounded-sm" style={{ backgroundColor: `${textColor}08`, border: `1px solid ${borderColor}` }} />
                <div className="h-4 rounded-sm" style={{ backgroundColor: `${textColor}06`, border: `1px solid ${borderColor}` }} />
              </div>
              <div className="w-2/5 rounded-sm flex items-center justify-center" style={{ backgroundColor: `${primaryColor}08` }}>
                <Send className="h-3 w-3" style={{ color: `${primaryColor}60` }} />
              </div>
            </div>
          </div>
        )}

        {activeSections.includes("blog") && (
          <div className={densityPadding}>
            <p className="font-semibold text-[10px] mb-1.5" style={{ fontFamily: `"${currentFont.heading}", sans-serif` }}>Blog</p>
            <div className="space-y-1">
              {[0, 1].map(i => (
                <div key={i} className="flex gap-1.5">
                  <div className="w-1/4 h-4 rounded-sm" style={{ backgroundColor: `${[primaryColor, secondaryColor][i]}10` }} />
                  <div className="flex-1 space-y-0.5">
                    <div className="h-1 w-3/4 rounded-sm" style={{ backgroundColor: `${textColor}14` }} />
                    <div className="h-0.5 w-full rounded-sm" style={{ backgroundColor: `${textColor}08` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSections.includes("trust-bar") && (
          <div className="px-3 py-1.5" style={{ borderTop: `1px solid ${borderColor}` }}>
            <div className="flex items-center justify-between gap-2">
              {[0, 1, 2, 3, 4].map(i => (
                <div key={i} className="h-2 rounded-sm" style={{ width: 24, backgroundColor: `${textColor}${8 + i}` }} />
              ))}
            </div>
          </div>
        )}

        {activeSections.includes("stats") && (
          <div className={densityPadding}>
            <div className="flex items-center justify-around gap-2">
              {["150+", "98%", "24/7"].map((num, i) => (
                <div key={i} className="text-center">
                  <p className="font-bold text-[10px]" style={{ color: primaryColor }}>{num}</p>
                  <div className="h-0.5 w-8 rounded-sm mx-auto mt-0.5" style={{ backgroundColor: `${textColor}10` }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSections.includes("timeline") && (
          <div className={densityPadding}>
            <p className="font-semibold text-[10px] mb-1" style={{ fontFamily: `"${currentFont.heading}", sans-serif` }}>Our Journey</p>
            <div className="flex items-center gap-1">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex items-center gap-0.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: i === 1 ? primaryColor : `${primaryColor}40` }} />
                  {i < 2 && <div className="h-px w-4" style={{ backgroundColor: `${textColor}15` }} />}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSections.includes("cta-band") && (
          <div className="px-3 py-2 flex items-center justify-between gap-2" style={{ backgroundColor: `${primaryColor}10` }}>
            <div className="space-y-0.5">
              <div className="h-1.5 w-20 rounded-sm" style={{ backgroundColor: `${textColor}18` }} />
              <div className="h-1 w-14 rounded-sm" style={{ backgroundColor: `${textColor}10` }} />
            </div>
            <div className="px-2 py-1 rounded-md text-[7px] text-white" style={{ backgroundColor: primaryColor }}>Sign Up</div>
          </div>
        )}

        {activeSections.includes("tabs") && (
          <div className={densityPadding}>
            <div className="flex gap-1 mb-1.5">
              {["Tab 1", "Tab 2", "Tab 3"].map((t, i) => (
                <div key={i} className="text-[7px] px-1.5 py-0.5 rounded-sm" style={{ backgroundColor: i === 0 ? `${primaryColor}15` : `${textColor}06`, color: i === 0 ? primaryColor : mutedTextColor }}>{t}</div>
              ))}
            </div>
            <div className="h-6 rounded-sm" style={{ backgroundColor: `${textColor}05` }} />
          </div>
        )}

        {activeSections.includes("video-embed") && (
          <div className={densityPadding}>
            <div className="relative h-10 rounded-sm flex items-center justify-center" style={{ backgroundColor: `${primaryColor}08` }}>
              <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ backgroundColor: `${primaryColor}20` }}>
                <Play className="h-2 w-2" style={{ color: primaryColor }} />
              </div>
            </div>
          </div>
        )}

        {activeSections.includes("before-after") && (
          <div className={densityPadding}>
            <p className="font-semibold text-[10px] mb-1" style={{ fontFamily: `"${currentFont.heading}", sans-serif` }}>Results</p>
            <div className="flex h-6">
              <div className="w-1/2 rounded-l-sm" style={{ backgroundColor: `${primaryColor}08` }} />
              <div className="w-px" style={{ backgroundColor: primaryColor }} />
              <div className="w-1/2 rounded-r-sm" style={{ backgroundColor: `${secondaryColor}08` }} />
            </div>
          </div>
        )}

        <div className="px-3 py-2 flex items-center justify-between" style={{ borderTop: `1px solid ${borderColor}`, backgroundColor: cardBg }}>
          <span className="text-[8px]" style={{ color: mutedTextColor }}>{businessName}</span>
          <div className="flex gap-1">
            {formData.brandColors.slice(0, 3).map((c, i) => (
              <div key={i} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-48" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Website Builder</h1>
          <p className="text-muted-foreground">Create beautiful websites with AI - no coding needed</p>
        </div>
        <Button onClick={() => setShowNewForm(!showNewForm)} data-testid="button-new-project">
          <Plus className="h-4 w-4 mr-2" />
          New Website
        </Button>
      </div>

      {showNewForm && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <CardTitle>Create a New Website</CardTitle>
                <CardDescription>
                  {creationStep === 1
                    ? "Tell us about your business and we'll generate a professional website for you."
                    : creationStep === 2
                    ? "Customize how each page of your website should look."
                    : "Pick the layout variation you like best."}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {formData.websiteType === "multi" && (
                  <>
                    <Badge variant={creationStep === 1 ? "default" : "secondary"} className="text-[10px]" data-testid="badge-step-1">Step 1</Badge>
                    <div className="h-px w-4 bg-border" />
                    <Badge variant={creationStep === 2 ? "default" : "secondary"} className="text-[10px]" data-testid="badge-step-2">Step 2</Badge>
                    <div className="h-px w-4 bg-border" />
                    <Badge variant={creationStep === 3 ? "default" : "secondary"} className="text-[10px]" data-testid="badge-step-3">Step 3</Badge>
                  </>
                )}
                {creationStep !== 3 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPreview(!showPreview)}
                    className="ml-2"
                    data-testid="button-toggle-preview"
                  >
                    {showPreview ? <EyeOff className="h-3.5 w-3.5 mr-1.5" /> : <Eye className="h-3.5 w-3.5 mr-1.5" />}
                    {showPreview ? "Hide Preview" : "Show Preview"}
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className={`flex gap-6 ${showPreview && creationStep !== 3 ? "flex-col lg:flex-row" : ""}`}>
            <div className={`space-y-6 ${showPreview && creationStep !== 3 ? "lg:w-[58%] min-w-0" : "w-full"}`}>
            {creationStep === 1 && (<>
            <div className="space-y-3" data-testid="templates-section">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label className="text-sm font-medium">Quick Start: Choose a Template</Label>
                <Badge variant="secondary">Optional</Badge>
              </div>
              <p className="text-xs text-muted-foreground">Pick a template to pre-fill your settings, or skip to start from scratch.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {websiteTemplates.map(template => {
                  const IconComponent = templateIcons[template.icon];
                  const isSelected = selectedTemplate === template.id;
                  const previewImage = templateImages[template.id];
                  return (
                    <button
                      key={template.id}
                      onClick={() => applyTemplate(template)}
                      className={`group relative rounded-md text-left transition-all duration-300 border border-border/50 dark:border-border/30 hover-elevate active-elevate-2 ${
                        isSelected
                          ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                          : ""
                      }`}
                      data-testid={`template-${template.id}`}
                    >
                      <div className="relative aspect-[4/3] rounded-t-md overflow-hidden">
                        <img
                          src={previewImage}
                          alt={`${template.name} template preview`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30 dark:to-black/50" />
                        {isSelected && (
                          <div className="absolute top-2 right-2 p-1 rounded-full bg-white/25 dark:bg-white/15 backdrop-blur-sm">
                            <Check className="h-4 w-4 text-primary" />
                          </div>
                        )}
                      </div>
                      <div className="relative p-3 rounded-b-md bg-background/80 dark:bg-background/60 backdrop-blur-xl border-t border-white/15 dark:border-white/10">
                        <div className="flex items-center gap-2 mb-1">
                          <IconComponent className="h-4 w-4 text-muted-foreground" />
                          <p className="font-medium text-sm">{template.name}</p>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{template.description}</p>
                        <div className="flex items-center gap-1 mt-2 flex-wrap">
                          <span className="text-[10px] text-muted-foreground mr-0.5">Colors:</span>
                          {template.colors.map((color, i) => (
                            <div
                              key={i}
                              className="h-4 flex-1 rounded-md border border-black/10 dark:border-white/10"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative py-3">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">or customize your own</span></div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="business-name">Business Name *</Label>
                <Input
                  id="business-name"
                  placeholder="e.g., Sunrise Bakery"
                  value={formData.businessName}
                  onChange={e => setFormData(prev => ({ ...prev, businessName: e.target.value }))}
                  data-testid="input-business-name"
                />
              </div>
              <div className="space-y-2">
                <Label>Industry *</Label>
                <Select
                  value={formData.industry}
                  onValueChange={v => setFormData(prev => ({ ...prev, industry: v }))}
                >
                  <SelectTrigger data-testid="select-industry">
                    <SelectValue placeholder="Select your industry" />
                  </SelectTrigger>
                  <SelectContent>
                    {industries.map(ind => (
                      <SelectItem key={ind} value={ind}>{ind}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="audience">Target Audience *</Label>
                <Textarea
                  id="audience"
                  placeholder={"Examples you can write:\n- Small business owners aged 25-45\n- Parents looking for kids activities\n- Local customers in my city/town\n- Health-conscious professionals\n- Couples planning a wedding"}
                  value={formData.audience}
                  onChange={e => setFormData(prev => ({ ...prev, audience: e.target.value }))}
                  rows={5}
                  className="resize-none"
                  data-testid="input-audience"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goal">Website Goal *</Label>
                <Textarea
                  id="goal"
                  placeholder={"Examples you can write:\n- Get more customers to visit my store\n- Let people book appointments online\n- Showcase my work and get inquiries\n- Sell products through my website\n- Build trust and grow my brand online"}
                  value={formData.goal}
                  onChange={e => setFormData(prev => ({ ...prev, goal: e.target.value }))}
                  rows={5}
                  className="resize-none"
                  data-testid="input-goal"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="business-description">
                <span className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                  Business Description
                  <Badge variant="secondary" className="text-[10px]">Optional</Badge>
                </span>
              </Label>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Describe what your business does in your own words. The AI will use this to write better copy across your website.
              </p>
              <Textarea
                id="business-description"
                placeholder={"Tell us about your business in a few sentences...\ne.g., We're a family-owned bakery in downtown Portland specializing in artisan sourdough bread and French pastries. We've been baking since 2015 and source all ingredients locally."}
                value={formData.businessDescription}
                onChange={e => setFormData(prev => ({ ...prev, businessDescription: e.target.value }))}
                rows={4}
                className="resize-none"
                data-testid="input-business-description"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cta-text">
                <span className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-muted-foreground" />
                  Main Call-to-Action
                  <Badge variant="secondary" className="text-[10px]">Optional</Badge>
                </span>
              </Label>
              <p className="text-xs text-muted-foreground leading-relaxed">
                What action do you want visitors to take? This text will appear on your main buttons.
              </p>
              <Input
                id="cta-text"
                placeholder="e.g., Book a Free Consultation, Shop Now, Get Started, Contact Us"
                value={formData.ctaText}
                onChange={e => setFormData(prev => ({ ...prev, ctaText: e.target.value }))}
                data-testid="input-cta-text"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-md border border-border/40 dark:border-border/20">
              <div className="flex-1 min-w-0 mr-3">
                <Label htmlFor="content-prefill" className="text-sm font-medium cursor-pointer">Pre-fill with Starter Content</Label>
                <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                  Start with realistic sample text and images so you can see your website right away. You can edit everything later.
                </p>
              </div>
              <Switch
                id="content-prefill"
                checked={prefillContent}
                onCheckedChange={setPrefillContent}
                data-testid="switch-prefill-content"
              />
            </div>

            <div className="space-y-3">
              <Label>Tone of Voice</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {tones.map(t => {
                  const isSelected = formData.tone === t.value;
                  return (
                    <button
                      key={t.value}
                      onClick={() => setFormData(prev => ({ ...prev, tone: t.value }))}
                      className={`relative rounded-md text-left p-3 transition-all duration-200 border hover-elevate active-elevate-2 ${
                        isSelected
                          ? "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary/30 dark:border-primary/20"
                          : "border-border/50 dark:border-border/30"
                      }`}
                      data-testid={`tone-${t.value}`}
                    >
                      {isSelected && (
                        <div className="absolute top-2 right-2 p-0.5 rounded-full bg-primary text-primary-foreground">
                          <Check className="h-3 w-3" />
                        </div>
                      )}
                      <p className="font-medium text-sm pr-5">{t.label}</p>
                      <p className="text-xs text-muted-foreground italic mt-1 leading-snug">"{t.example}"</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label>Brand Colors</Label>
                <span className="text-xs text-muted-foreground">Choose a preset or pick your own</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {brandColorPresets.map(preset => {
                  const isActive = JSON.stringify(formData.brandColors) === JSON.stringify(preset.colors);
                  return (
                    <button
                      key={preset.name}
                      onClick={() => applyColorPreset(preset.colors)}
                      className={`rounded-md text-left p-3 transition-all duration-200 border hover-elevate active-elevate-2 ${
                        isActive
                          ? "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary/30 dark:border-primary/20"
                          : "border-border/50 dark:border-border/30"
                      }`}
                      data-testid={`color-preset-${preset.name.toLowerCase().replace(/\s/g, "-")}`}
                    >
                      <div className="flex gap-1 mb-2">
                        {preset.colors.map((c, i) => (
                          <div key={i} className="h-6 flex-1 rounded-md" style={{ backgroundColor: c }} />
                        ))}
                      </div>
                      <p className="font-medium text-xs">{preset.name}</p>
                      <p className="text-[10px] text-muted-foreground">{preset.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-end gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">Your colors (click to edit)</span>
                  <div className="flex gap-2 flex-wrap items-center">
                    {formData.brandColors.map((color, i) => (
                      <div key={i} className="relative group/color">
                        <input
                          type="color"
                          value={color}
                          onChange={e => updateColor(i, e.target.value)}
                          className="h-9 w-9 rounded-md border cursor-pointer"
                          data-testid={`input-color-${i}`}
                        />
                        {formData.brandColors.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeColor(i)}
                            className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-destructive text-destructive-foreground invisible group-hover/color:visible"
                            data-testid={`remove-color-${i}`}
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        )}
                        <span className="block text-center text-[9px] text-muted-foreground mt-0.5">{color}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">Add custom color</span>
                  <div className="flex gap-1.5">
                    <Input
                      value={customHexInput}
                      onChange={e => setCustomHexInput(e.target.value)}
                      placeholder="#FF5733"
                      className="w-24 font-mono text-xs"
                      data-testid="input-custom-hex"
                      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addCustomColor(); } }}
                    />
                    <Button variant="outline" size="sm" onClick={addCustomColor} data-testid="button-add-color">
                      <Plus className="h-3 w-3 mr-1" />
                      Add
                    </Button>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs text-muted-foreground">Logo (optional)</span>
                <div className="flex items-center gap-3">
                  <label
                    className="flex items-center gap-2 px-3 py-2 rounded-md border border-dashed border-border cursor-pointer hover-elevate active-elevate-2 transition-colors"
                    data-testid="button-upload-logo"
                  >
                    <Upload className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">{logoPreview ? "Change logo" : "Upload your logo"}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} data-testid="input-logo-file" />
                  </label>
                  {logoPreview && (
                    <div className="relative">
                      <img src={logoPreview} alt="Logo preview" className="h-10 w-10 rounded-md object-contain border" data-testid="img-logo-preview" />
                      <button
                        onClick={() => setLogoPreview(null)}
                        className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-destructive text-destructive-foreground"
                        data-testid="button-remove-logo"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Design Style</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {styleTemplates.map(style => {
                  const isStyleSelected = formData.selectedStyle === style.id;
                  const previewImage = styleImages[style.id];
                  return (
                    <button
                      key={style.id}
                      onClick={() => setFormData(prev => ({ ...prev, selectedStyle: style.id }))}
                      className={`group relative rounded-md text-left transition-all duration-300 border border-border/50 dark:border-border/30 hover-elevate active-elevate-2 ${
                        isStyleSelected
                          ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                          : ""
                      }`}
                      data-testid={`style-${style.id}`}
                    >
                      <div className="relative aspect-[4/3] rounded-t-md overflow-hidden">
                        <img
                          src={previewImage}
                          alt={`${style.label} design style preview`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30 dark:to-black/50" />
                        {isStyleSelected && (
                          <div className="absolute top-2 right-2 p-1 rounded-full bg-white/25 dark:bg-white/15 backdrop-blur-sm">
                            <Check className="h-4 w-4 text-primary" />
                          </div>
                        )}
                      </div>
                      <div className="relative p-3 rounded-b-md bg-background/80 dark:bg-background/60 backdrop-blur-xl border-t border-white/15 dark:border-white/10">
                        <p className="font-medium text-sm">{style.label}</p>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{style.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label className="flex items-center gap-2">
                  <Type className="h-4 w-4 text-muted-foreground" />
                  Font Pairing
                </Label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {fontPairings.map(fp => {
                  const isSelected = formData.fontPairing === fp.id;
                  return (
                    <button
                      key={fp.id}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, fontPairing: fp.id }))}
                      className={`relative rounded-md text-left p-3 transition-all duration-200 border hover-elevate active-elevate-2 ${
                        isSelected
                          ? "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary/30 dark:border-primary/20"
                          : "border-border/50 dark:border-border/30"
                      }`}
                      data-testid={`font-${fp.id}`}
                    >
                      {isSelected && (
                        <div className="absolute top-2 right-2 p-0.5 rounded-full bg-primary text-primary-foreground">
                          <Check className="h-3 w-3" />
                        </div>
                      )}
                      <p className="font-semibold text-base pr-5" style={{ fontFamily: `"${fp.heading}", sans-serif` }}>{fp.label}</p>
                      <p className="text-xs text-muted-foreground mt-1" style={{ fontFamily: `"${fp.body}", sans-serif` }}>
                        {fp.heading} + {fp.body}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">{fp.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label>Layout Density</Label>
                <div className="space-y-2">
                  {layoutDensityOptions.map(opt => {
                    const isSelected = formData.layoutDensity === opt.id;
                    const OptIcon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, layoutDensity: opt.id }))}
                        className={`w-full relative flex flex-col gap-3 p-3 rounded-md text-left transition-all duration-200 border hover-elevate active-elevate-2 ${
                          isSelected
                            ? "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary/30 dark:border-primary/20"
                            : "border-border/50 dark:border-border/30"
                        }`}
                        data-testid={`density-${opt.id}`}
                      >
                        <div className="flex items-center gap-3 w-full flex-wrap">
                          <div className={`flex-shrink-0 p-1.5 rounded-md ${
                            isSelected ? "bg-primary/10 text-primary dark:bg-primary/20" : "bg-muted text-muted-foreground"
                          }`}>
                            <OptIcon className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-xs">{opt.label}</p>
                            <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">{opt.desc}</p>
                          </div>
                          {isSelected && (
                            <div className="flex-shrink-0 p-0.5 rounded-full bg-primary text-primary-foreground">
                              <Check className="h-2.5 w-2.5" />
                            </div>
                          )}
                        </div>
                        <div className="w-full rounded-md bg-muted/50 dark:bg-muted/30 border border-border/30 overflow-hidden" data-testid={`density-preview-${opt.id}`}>
                          {opt.id === "spacious" && (
                            <div className="p-4 space-y-4">
                              <div className="h-2.5 w-3/5 rounded-sm bg-foreground/15" />
                              <div className="space-y-1.5">
                                <div className="h-1.5 w-full rounded-sm bg-foreground/10" />
                                <div className="h-1.5 w-4/5 rounded-sm bg-foreground/10" />
                              </div>
                              <div className="h-8 rounded-sm bg-foreground/8" />
                              <div className="space-y-1.5">
                                <div className="h-1.5 w-full rounded-sm bg-foreground/10" />
                                <div className="h-1.5 w-3/5 rounded-sm bg-foreground/10" />
                              </div>
                            </div>
                          )}
                          {opt.id === "balanced" && (
                            <div className="p-3 space-y-2.5">
                              <div className="h-2.5 w-3/5 rounded-sm bg-foreground/15" />
                              <div className="space-y-1">
                                <div className="h-1.5 w-full rounded-sm bg-foreground/10" />
                                <div className="h-1.5 w-4/5 rounded-sm bg-foreground/10" />
                              </div>
                              <div className="h-7 rounded-sm bg-foreground/8" />
                              <div className="space-y-1">
                                <div className="h-1.5 w-full rounded-sm bg-foreground/10" />
                                <div className="h-1.5 w-3/5 rounded-sm bg-foreground/10" />
                              </div>
                            </div>
                          )}
                          {opt.id === "compact" && (
                            <div className="p-2 space-y-1.5">
                              <div className="h-2 w-3/5 rounded-sm bg-foreground/15" />
                              <div className="space-y-0.5">
                                <div className="h-1.5 w-full rounded-sm bg-foreground/10" />
                                <div className="h-1.5 w-4/5 rounded-sm bg-foreground/10" />
                              </div>
                              <div className="h-5 rounded-sm bg-foreground/8" />
                              <div className="space-y-0.5">
                                <div className="h-1.5 w-full rounded-sm bg-foreground/10" />
                                <div className="h-1.5 w-3/5 rounded-sm bg-foreground/10" />
                              </div>
                              <div className="h-5 rounded-sm bg-foreground/8" />
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <Label>Hero Style</Label>
                <div className="space-y-2">
                  {heroStyleOptions.map(opt => {
                    const isSelected = formData.heroStyle === opt.id;
                    const OptIcon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, heroStyle: opt.id }))}
                        className={`w-full relative flex flex-col gap-3 p-3 rounded-md text-left transition-all duration-200 border hover-elevate active-elevate-2 ${
                          isSelected
                            ? "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary/30 dark:border-primary/20"
                            : "border-border/50 dark:border-border/30"
                        }`}
                        data-testid={`hero-${opt.id}`}
                      >
                        <div className="flex items-center gap-3 w-full flex-wrap">
                          <div className={`flex-shrink-0 p-1.5 rounded-md ${
                            isSelected ? "bg-primary/10 text-primary dark:bg-primary/20" : "bg-muted text-muted-foreground"
                          }`}>
                            <OptIcon className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-xs">{opt.label}</p>
                            <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">{opt.desc}</p>
                          </div>
                          {isSelected && (
                            <div className="flex-shrink-0 p-0.5 rounded-full bg-primary text-primary-foreground">
                              <Check className="h-2.5 w-2.5" />
                            </div>
                          )}
                        </div>
                        <div className="w-full rounded-md bg-muted/50 dark:bg-muted/30 border border-border/30 overflow-hidden" data-testid={`hero-preview-${opt.id}`}>
                          {opt.id === "fullscreen" && (
                            <div className="relative h-20">
                              <div className="absolute inset-0 bg-foreground/8" />
                              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-3">
                                <div className="h-2.5 w-2/5 rounded-sm bg-foreground/20" />
                                <div className="h-1.5 w-3/5 rounded-sm bg-foreground/10" />
                                <div className="h-4 w-16 rounded-sm bg-primary/25 mt-1" />
                              </div>
                              <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between">
                                <div className="h-1.5 w-8 rounded-sm bg-foreground/12" />
                                <div className="flex gap-1.5">
                                  <div className="h-1.5 w-5 rounded-sm bg-foreground/10" />
                                  <div className="h-1.5 w-5 rounded-sm bg-foreground/10" />
                                  <div className="h-1.5 w-5 rounded-sm bg-foreground/10" />
                                </div>
                              </div>
                            </div>
                          )}
                          {opt.id === "split" && (
                            <div className="h-20 flex">
                              <div className="w-1/2 flex flex-col justify-center gap-1.5 p-3">
                                <div className="h-2.5 w-4/5 rounded-sm bg-foreground/20" />
                                <div className="h-1.5 w-full rounded-sm bg-foreground/10" />
                                <div className="h-1.5 w-3/5 rounded-sm bg-foreground/10" />
                                <div className="h-4 w-14 rounded-sm bg-primary/25 mt-1" />
                              </div>
                              <div className="w-1/2 bg-foreground/8 flex items-center justify-center">
                                <div className="w-8 h-8 rounded-sm bg-foreground/10" />
                              </div>
                            </div>
                          )}
                          {opt.id === "video" && (
                            <div className="relative h-20">
                              <div className="absolute inset-0 bg-foreground/8" />
                              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-3">
                                <div className="h-2.5 w-2/5 rounded-sm bg-foreground/20" />
                                <div className="h-1.5 w-3/5 rounded-sm bg-foreground/10" />
                                <div className="h-4 w-16 rounded-sm bg-primary/25 mt-1" />
                              </div>
                              <div className="absolute bottom-2 right-2 flex items-center justify-center w-6 h-6 rounded-full bg-foreground/10">
                                <div className="w-0 h-0 ml-0.5" style={{ borderTop: "4px solid transparent", borderBottom: "4px solid transparent", borderLeft: "6px solid hsl(var(--foreground) / 0.25)" }} />
                              </div>
                              <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between">
                                <div className="h-1.5 w-8 rounded-sm bg-foreground/12" />
                                <div className="flex gap-1.5">
                                  <div className="h-1.5 w-5 rounded-sm bg-foreground/10" />
                                  <div className="h-1.5 w-5 rounded-sm bg-foreground/10" />
                                  <div className="h-1.5 w-5 rounded-sm bg-foreground/10" />
                                </div>
                              </div>
                            </div>
                          )}
                          {opt.id === "gradient" && (
                            <div className="relative h-20" style={{ background: "linear-gradient(135deg, hsl(var(--primary) / 0.15), hsl(var(--primary) / 0.05), hsl(var(--muted) / 0.3))" }}>
                              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-3">
                                <div className="h-2.5 w-2/5 rounded-sm bg-foreground/20" />
                                <div className="h-1.5 w-3/5 rounded-sm bg-foreground/10" />
                                <div className="h-4 w-16 rounded-sm bg-primary/25 mt-1" />
                              </div>
                              <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between">
                                <div className="h-1.5 w-8 rounded-sm bg-foreground/12" />
                                <div className="flex gap-1.5">
                                  <div className="h-1.5 w-5 rounded-sm bg-foreground/10" />
                                  <div className="h-1.5 w-5 rounded-sm bg-foreground/10" />
                                  <div className="h-1.5 w-5 rounded-sm bg-foreground/10" />
                                </div>
                              </div>
                            </div>
                          )}
                          {opt.id === "parallax" && (
                            <div className="relative h-20 overflow-hidden">
                              <div className="absolute inset-0 bg-foreground/5" />
                              <div className="absolute top-1 left-3 w-10 h-10 rounded-full bg-primary/8 border border-primary/10" />
                              <div className="absolute bottom-0 right-2 w-14 h-6 rounded-sm bg-foreground/6" />
                              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-3 z-10">
                                <div className="h-2.5 w-2/5 rounded-sm bg-foreground/20" />
                                <div className="h-1.5 w-3/5 rounded-sm bg-foreground/10" />
                                <div className="flex gap-1.5 mt-1">
                                  <div className="h-4 w-12 rounded-sm bg-primary/25" />
                                  <div className="h-4 w-12 rounded-sm bg-foreground/10" />
                                </div>
                              </div>
                            </div>
                          )}
                          {opt.id === "particle" && (
                            <div className="relative h-20 bg-foreground/8">
                              {[...Array(8)].map((_, i) => (
                                <div key={i} className="absolute w-1 h-1 rounded-full bg-primary/20" style={{ top: `${15 + (i * 11) % 60}%`, left: `${8 + (i * 17) % 80}%` }} />
                              ))}
                              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-3 z-10">
                                <div className="h-2.5 w-2/5 rounded-sm bg-foreground/20" />
                                <div className="h-1.5 w-3/5 rounded-sm bg-foreground/10" />
                                <div className="flex gap-1.5 mt-1">
                                  <div className="h-4 w-12 rounded-sm bg-primary/25" />
                                  <div className="h-4 w-12 rounded-sm bg-foreground/10" />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Website Structure</Label>
              <p className="text-xs text-muted-foreground leading-relaxed">
                How should your website be organized? This determines how visitors navigate your content.
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                {([
                  {
                    type: "single" as const,
                    title: "Single-Page Website",
                    desc: "All your content on one elegant scrolling page. Great for portfolios, events, landing pages, and simple businesses.",
                    image: typeSinglePage,
                    icon: PanelTop,
                    details: ["Smooth scroll navigation", "All content visible at once", "Quick to set up"],
                  },
                  {
                    type: "multi" as const,
                    title: "Multi-Page Website",
                    badge: "Recommended",
                    desc: "Multiple dedicated pages with navigation. Best for businesses with lots of content, blogs, and growing companies.",
                    image: typeMultiPage,
                    icon: Layers,
                    details: ["Separate pages for each topic", "Top navigation menu", "Room to grow"],
                  },
                ]).map(opt => {
                  const isSelected = formData.websiteType === opt.type;
                  const OptIcon = opt.icon;
                  return (
                    <button
                      key={opt.type}
                      type="button"
                      onClick={() => { setFormData(prev => ({ ...prev, websiteType: opt.type })); setCreationStep(1); setPageCustomizationMode("ai"); setPerPageSettings({}); }}
                      className={`group relative rounded-md text-left transition-all duration-300 border hover-elevate active-elevate-2 ${
                        isSelected
                          ? "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary/30 dark:border-primary/20"
                          : "border-border/50 dark:border-border/30"
                      }`}
                      data-testid={`website-type-${opt.type}`}
                    >
                      <div className="relative aspect-[4/3] rounded-t-md overflow-hidden">
                        <img
                          src={opt.image}
                          alt={`${opt.title} preview`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30 dark:to-black/50" />
                        {isSelected && (
                          <div className="absolute top-2 right-2 p-1 rounded-full bg-white/25 dark:bg-white/15 backdrop-blur-sm">
                            <Check className="h-4 w-4 text-primary" />
                          </div>
                        )}
                      </div>
                      <div className="relative p-4 rounded-b-md bg-background/80 dark:bg-background/60 backdrop-blur-xl border-t border-white/15 dark:border-white/10">
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <OptIcon className="h-4 w-4 text-muted-foreground" />
                          <p className="font-medium text-sm">{opt.title}</p>
                          {"badge" in opt && opt.badge && (
                            <Badge variant="secondary" className="text-[10px]" data-testid="badge-recommended">{opt.badge}</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed mb-3">{opt.desc}</p>
                        <ul className="space-y-1">
                          {opt.details.map((d, i) => (
                            <li key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Check className="h-3 w-3 text-primary flex-shrink-0" />
                              <span>{d}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {formData.websiteType === "single" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <Label>Website Sections</Label>
                  <span className="text-xs text-muted-foreground">Click to include or exclude sections</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  These sections will stack vertically on your single page. Toggle which ones to include.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  {sectionOptions.map(section => {
                    const isIncluded = formData.sections.includes(section.id);
                    const previewImage = sectionImages[section.id];
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => toggleSection(section.id)}
                        className={`group relative rounded-md text-left transition-all duration-300 border hover-elevate active-elevate-2 ${
                          isIncluded
                            ? "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary/30 dark:border-primary/20"
                            : "border-border/50 dark:border-border/30"
                        }`}
                        data-testid={`section-toggle-${section.id}`}
                      >
                        <div className="relative aspect-[16/9] rounded-t-md overflow-hidden">
                          <img
                            src={previewImage}
                            alt={`${section.label} section preview`}
                            className={`w-full h-full object-cover transition-opacity ${
                              isIncluded ? "" : "grayscale opacity-70"
                            }`}
                          />
                          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30 dark:to-black/50" />
                          {isIncluded && (
                            <div className="absolute top-1.5 right-1.5 p-0.5 rounded-full bg-primary text-primary-foreground">
                              <Check className="h-3 w-3" />
                            </div>
                          )}
                        </div>
                        <div className="relative p-2 rounded-b-md bg-background/80 dark:bg-background/60 backdrop-blur-xl border-t border-white/15 dark:border-white/10">
                          <p className="font-medium text-xs">{section.label}</p>
                          <p className="text-[10px] text-muted-foreground leading-snug mt-0.5 line-clamp-2">{section.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {formData.websiteType === "multi" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <Label className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    Website Pages
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {formData.selectedPages.length} page{formData.selectedPages.length !== 1 ? "s" : ""} selected
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Choose which pages your website will have. Home is always included. Each page gets its own dedicated content.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {pageOptions.map(page => {
                    const isSelected = formData.selectedPages.includes(page.id);
                    const isRequired = 'required' in page && page.required;
                    const PageIcon = page.icon;
                    return (
                      <button
                        key={page.id}
                        type="button"
                        onClick={() => togglePage(page.id)}
                        disabled={isRequired}
                        className={`group relative flex flex-col gap-2 p-3 rounded-md text-left transition-all duration-200 border ${
                          isRequired
                            ? "border-primary/30 bg-primary/5 dark:bg-primary/10 cursor-default"
                            : isSelected
                            ? "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary/30 dark:border-primary/20 hover-elevate active-elevate-2"
                            : "border-border/50 dark:border-border/30 hover-elevate active-elevate-2"
                        }`}
                        data-testid={`page-toggle-${page.id}`}
                      >
                        <div className="w-full rounded-sm bg-muted/50 dark:bg-muted/30 border border-border/30 overflow-hidden" data-testid={`page-preview-${page.id}`}>
                          {page.id === "home" && (
                            <div className="p-2 space-y-1.5">
                              <div className="h-6 rounded-sm bg-primary/12 dark:bg-primary/8 flex items-end p-1.5">
                                <div className="space-y-0.5 w-full">
                                  <div className="h-1.5 w-3/5 rounded-sm bg-foreground/20" />
                                  <div className="h-1 w-2/5 rounded-sm bg-foreground/12" />
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <div className="flex-1 h-3 rounded-sm bg-foreground/8" />
                                <div className="flex-1 h-3 rounded-sm bg-foreground/8" />
                                <div className="flex-1 h-3 rounded-sm bg-foreground/8" />
                              </div>
                              <div className="h-2.5 w-1/3 rounded-sm bg-primary/15" />
                            </div>
                          )}
                          {page.id === "about" && (
                            <div className="p-2 space-y-1.5">
                              <div className="h-1.5 w-2/5 rounded-sm bg-foreground/18" />
                              <div className="flex gap-1.5">
                                <div className="w-2/5 h-7 rounded-sm bg-foreground/8 flex items-center justify-center">
                                  <div className="h-3 w-3 rounded-full bg-foreground/12" />
                                </div>
                                <div className="flex-1 space-y-1">
                                  <div className="h-1 w-full rounded-sm bg-foreground/10" />
                                  <div className="h-1 w-4/5 rounded-sm bg-foreground/10" />
                                  <div className="h-1 w-full rounded-sm bg-foreground/10" />
                                  <div className="h-1 w-3/5 rounded-sm bg-foreground/10" />
                                </div>
                              </div>
                            </div>
                          )}
                          {page.id === "services" && (
                            <div className="p-2 space-y-1.5">
                              <div className="h-1.5 w-2/5 rounded-sm bg-foreground/18 mx-auto" />
                              <div className="grid grid-cols-3 gap-1">
                                {[0, 1, 2].map(i => (
                                  <div key={i} className="flex flex-col items-center gap-0.5 p-1 rounded-sm bg-foreground/5">
                                    <div className="h-2 w-2 rounded-full bg-primary/20" />
                                    <div className="h-1 w-4/5 rounded-sm bg-foreground/12" />
                                    <div className="h-0.5 w-full rounded-sm bg-foreground/8" />
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {page.id === "portfolio" && (
                            <div className="p-2 space-y-1.5">
                              <div className="h-1.5 w-2/5 rounded-sm bg-foreground/18 mx-auto" />
                              <div className="grid grid-cols-3 gap-1">
                                {[0, 1, 2, 3, 4, 5].map(i => (
                                  <div key={i} className="h-3.5 rounded-sm bg-foreground/8" />
                                ))}
                              </div>
                            </div>
                          )}
                          {page.id === "blog" && (
                            <div className="p-2 space-y-1">
                              <div className="h-1.5 w-1/3 rounded-sm bg-foreground/18" />
                              {[0, 1, 2].map(i => (
                                <div key={i} className="flex gap-1">
                                  <div className="w-1/4 h-3 rounded-sm bg-foreground/8" />
                                  <div className="flex-1 space-y-0.5">
                                    <div className="h-1 w-3/4 rounded-sm bg-foreground/14" />
                                    <div className="h-0.5 w-full rounded-sm bg-foreground/8" />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          {page.id === "contact" && (
                            <div className="p-2 space-y-1.5">
                              <div className="h-1.5 w-2/5 rounded-sm bg-foreground/18 mx-auto" />
                              <div className="flex gap-1.5">
                                <div className="flex-1 space-y-1">
                                  <div className="h-2 w-full rounded-sm bg-foreground/8" />
                                  <div className="h-2 w-full rounded-sm bg-foreground/8" />
                                  <div className="h-4 w-full rounded-sm bg-foreground/6" />
                                  <div className="h-2 w-1/2 rounded-sm bg-primary/15" />
                                </div>
                                <div className="w-2/5 h-full rounded-sm bg-foreground/6 flex items-center justify-center min-h-[2.5rem]">
                                  <div className="h-3 w-3 rounded-full bg-foreground/10" />
                                </div>
                              </div>
                            </div>
                          )}
                          {page.id === "pricing" && (
                            <div className="p-2 space-y-1.5">
                              <div className="h-1.5 w-2/5 rounded-sm bg-foreground/18 mx-auto" />
                              <div className="flex gap-1">
                                {[0, 1, 2].map(i => (
                                  <div key={i} className={`flex-1 flex flex-col items-center gap-0.5 p-1 rounded-sm border ${i === 1 ? "border-primary/25 bg-primary/5" : "border-foreground/8 bg-foreground/4"}`}>
                                    <div className="h-1 w-3/4 rounded-sm bg-foreground/14" />
                                    <div className="h-1.5 w-1/2 rounded-sm bg-foreground/18" />
                                    <div className="h-0.5 w-full rounded-sm bg-foreground/8" />
                                    <div className="h-0.5 w-4/5 rounded-sm bg-foreground/8" />
                                    <div className="h-0.5 w-full rounded-sm bg-foreground/8" />
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {page.id === "faq" && (
                            <div className="p-2 space-y-1">
                              <div className="h-1.5 w-2/5 rounded-sm bg-foreground/18 mx-auto" />
                              {[0, 1, 2, 3].map(i => (
                                <div key={i} className="flex items-center gap-1 p-0.5 rounded-sm bg-foreground/5">
                                  <div className="h-1.5 w-1.5 rounded-sm bg-foreground/15 flex-shrink-0" />
                                  <div className={`h-1 rounded-sm bg-foreground/12 ${i % 2 === 0 ? "w-3/4" : "w-3/5"}`} />
                                </div>
                              ))}
                            </div>
                          )}
                          {page.id === "terms" && (
                            <div className="p-2 space-y-1">
                              <div className="h-1.5 w-3/5 rounded-sm bg-foreground/18" />
                              <div className="space-y-0.5">
                                <div className="h-0.5 w-full rounded-sm bg-foreground/10" />
                                <div className="h-0.5 w-full rounded-sm bg-foreground/10" />
                                <div className="h-0.5 w-4/5 rounded-sm bg-foreground/10" />
                              </div>
                              <div className="h-1 w-2/5 rounded-sm bg-foreground/15 mt-1" />
                              <div className="space-y-0.5">
                                <div className="h-0.5 w-full rounded-sm bg-foreground/10" />
                                <div className="h-0.5 w-full rounded-sm bg-foreground/10" />
                                <div className="h-0.5 w-3/5 rounded-sm bg-foreground/10" />
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="flex items-start gap-2">
                          <div className={`flex-shrink-0 p-1.5 rounded-md ${
                            isSelected || isRequired
                              ? "bg-primary/10 text-primary dark:bg-primary/20"
                              : "bg-muted text-muted-foreground"
                          }`}>
                            <PageIcon className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-medium text-xs">{page.label}</p>
                              {isRequired && (
                                <Badge variant="secondary" className="text-[9px] px-1 py-0">Required</Badge>
                              )}
                            </div>
                            <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">{page.desc}</p>
                          </div>
                        </div>
                        {(isSelected || isRequired) && (
                          <div className="absolute top-2 right-2 p-0.5 rounded-full bg-primary text-primary-foreground">
                            <Check className="h-2.5 w-2.5" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  Contact Information
                  <Badge variant="secondary" className="text-[10px]">Optional</Badge>
                </Label>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Add your business contact details. These will auto-fill into your contact section, footer, and anywhere else they're needed.
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">Phone Number</span>
                  <Input
                    placeholder="e.g., (555) 123-4567"
                    value={formData.contactInfo.phone}
                    onChange={e => setFormData(prev => ({ ...prev, contactInfo: { ...prev.contactInfo, phone: e.target.value } }))}
                    data-testid="input-contact-phone"
                  />
                </div>
                <div className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">Email Address</span>
                  <Input
                    placeholder="e.g., hello@yourbusiness.com"
                    value={formData.contactInfo.email}
                    onChange={e => setFormData(prev => ({ ...prev, contactInfo: { ...prev.contactInfo, email: e.target.value } }))}
                    data-testid="input-contact-email"
                  />
                </div>
                <div className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">Business Address</span>
                  <Input
                    placeholder="e.g., 123 Main St, Portland, OR 97201"
                    value={formData.contactInfo.address}
                    onChange={e => setFormData(prev => ({ ...prev, contactInfo: { ...prev.contactInfo, address: e.target.value } }))}
                    data-testid="input-contact-address"
                  />
                </div>
                <div className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">Business Hours</span>
                  <Input
                    placeholder="e.g., Mon-Fri 9am-5pm, Sat 10am-2pm"
                    value={formData.contactInfo.hours}
                    onChange={e => setFormData(prev => ({ ...prev, contactInfo: { ...prev.contactInfo, hours: e.target.value } }))}
                    data-testid="input-contact-hours"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label className="flex items-center gap-2">
                  Social Media Links
                  <Badge variant="secondary" className="text-[10px]">Optional</Badge>
                </Label>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Add your social media profiles. Icons and links will appear in the footer and contact sections.
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                {([
                  { key: "instagram" as const, label: "Instagram", icon: SiInstagram, placeholder: "https://instagram.com/yourbusiness" },
                  { key: "facebook" as const, label: "Facebook", icon: SiFacebook, placeholder: "https://facebook.com/yourbusiness" },
                  { key: "linkedin" as const, label: "LinkedIn", icon: SiLinkedin, placeholder: "https://linkedin.com/company/yourbusiness" },
                  { key: "x" as const, label: "X (Twitter)", icon: SiX, placeholder: "https://x.com/yourbusiness" },
                  { key: "tiktok" as const, label: "TikTok", icon: SiTiktok, placeholder: "https://tiktok.com/@yourbusiness" },
                ]).map(social => {
                  const SocialIcon = social.icon;
                  return (
                    <div key={social.key} className="space-y-1.5">
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <SocialIcon className="h-3 w-3" />
                        {social.label}
                      </span>
                      <Input
                        placeholder={social.placeholder}
                        value={formData.socialLinks[social.key]}
                        onChange={e => setFormData(prev => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, [social.key]: e.target.value },
                        }))}
                        data-testid={`input-social-${social.key}`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-muted-foreground" />
                  Competitor Websites
                  <Badge variant="secondary" className="text-[10px]">Optional</Badge>
                </Label>
                <span className="text-xs text-muted-foreground">Add up to 5 competitor sites</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Share links to your competitors' websites. The AI will study them and make sure your site stands out and differentiates your brand.
              </p>
              <div className="space-y-3">
                <div className="flex gap-2 flex-wrap">
                  <div className="flex-1 min-w-[200px]">
                    <Input
                      placeholder="https://competitor.com"
                      value={newCompetitorUrl}
                      onChange={e => setNewCompetitorUrl(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addCompetitorUrl())}
                      data-testid="input-competitor-url"
                    />
                  </div>
                  <div className="flex-1 min-w-[200px]">
                    <Input
                      placeholder="What makes them your competitor? (optional)"
                      value={newCompetitorNotes}
                      onChange={e => setNewCompetitorNotes(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addCompetitorUrl())}
                      data-testid="input-competitor-notes"
                    />
                  </div>
                  <Button type="button" onClick={addCompetitorUrl} data-testid="button-add-competitor">
                    <Plus className="h-4 w-4 mr-1" />
                    Add
                  </Button>
                </div>

                {competitorUrls.length > 0 && (
                  <div className="space-y-2">
                    {competitorUrls.map((item, index) => {
                      let domain = "";
                      try { domain = new URL(item.url).hostname.replace("www.", ""); } catch { domain = item.url; }
                      return (
                        <div
                          key={index}
                          className="flex items-center gap-3 p-3 rounded-md bg-background/80 dark:bg-background/60 backdrop-blur-xl border border-white/15 dark:border-white/10"
                          data-testid={`competitor-url-${index}`}
                        >
                          <div className="p-2 rounded-md bg-destructive/10">
                            <Target className="h-4 w-4 text-destructive" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{domain}</p>
                            {item.notes && <p className="text-xs text-muted-foreground truncate">{item.notes}</p>}
                            <p className="text-[10px] text-muted-foreground truncate">{item.url}</p>
                          </div>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => removeCompetitorUrl(index)}
                            data-testid={`button-remove-competitor-${index}`}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label className="flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                  Inspiration Websites
                  <Badge variant="secondary" className="text-[10px]">Optional</Badge>
                </Label>
                <span className="text-xs text-muted-foreground">Add up to 5 websites you love</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Paste links to websites whose design or layout you admire. The AI will study their style and use it as a reference when building yours.
              </p>
              <div className="space-y-3">
                <div className="flex gap-2 flex-wrap">
                  <div className="flex-1 min-w-[200px]">
                    <Input
                      placeholder="https://example.com"
                      value={newInspirationUrl}
                      onChange={e => setNewInspirationUrl(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addInspirationUrl())}
                      data-testid="input-inspiration-url"
                    />
                  </div>
                  <div className="flex-1 min-w-[200px]">
                    <Input
                      placeholder="What do you like about it? (optional)"
                      value={newInspirationNotes}
                      onChange={e => setNewInspirationNotes(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addInspirationUrl())}
                      data-testid="input-inspiration-notes"
                    />
                  </div>
                  <Button type="button" onClick={addInspirationUrl} data-testid="button-add-inspiration">
                    <Plus className="h-4 w-4 mr-1" />
                    Add
                  </Button>
                </div>

                {inspirationUrls.length > 0 && (
                  <div className="space-y-2">
                    {inspirationUrls.map((item, index) => {
                      let domain = "";
                      try { domain = new URL(item.url).hostname.replace("www.", ""); } catch { domain = item.url; }
                      return (
                        <div
                          key={index}
                          className="flex items-center gap-3 p-3 rounded-md bg-background/80 dark:bg-background/60 backdrop-blur-xl border border-white/15 dark:border-white/10"
                          data-testid={`inspiration-url-${index}`}
                        >
                          <div className="p-2 rounded-md bg-primary/10">
                            <ExternalLink className="h-4 w-4 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{domain}</p>
                            {item.notes && <p className="text-xs text-muted-foreground truncate">{item.notes}</p>}
                            <p className="text-[10px] text-muted-foreground truncate">{item.url}</p>
                          </div>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => removeInspirationUrl(index)}
                            data-testid={`button-remove-inspiration-${index}`}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            </>)}

            {creationStep === 2 && (
              <div className="space-y-6" data-testid="step-2-content">
                <div className="space-y-3">
                  <Label>How would you like to design your pages?</Label>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Choose whether AI should design each page automatically using your global settings, or if you'd like to customize the look of each page individually.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {([
                      {
                        mode: "ai" as const,
                        title: "Let AI Design Each Page",
                        desc: "The AI will intelligently vary the layout for each page based on your global settings. Best for most users — fast and polished.",
                        icon: Wand2,
                        badge: "Recommended",
                      },
                      {
                        mode: "custom" as const,
                        title: "Customize Each Page",
                        desc: "Choose the hero style, layout density, and content template for each individual page. For users who want full control.",
                        icon: Paintbrush,
                      },
                    ]).map(opt => {
                      const isSelected = pageCustomizationMode === opt.mode;
                      const OptIcon = opt.icon;
                      return (
                        <button
                          key={opt.mode}
                          type="button"
                          onClick={() => setPageCustomizationMode(opt.mode)}
                          className={`relative flex flex-col gap-3 p-4 rounded-md text-left transition-all duration-200 border hover-elevate active-elevate-2 ${
                            isSelected
                              ? "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary/30 dark:border-primary/20"
                              : "border-border/50 dark:border-border/30"
                          }`}
                          data-testid={`page-mode-${opt.mode}`}
                        >
                          <div className="flex items-center gap-3 flex-wrap">
                            <div className={`p-2 rounded-md ${isSelected ? "bg-primary/10 text-primary dark:bg-primary/20" : "bg-muted text-muted-foreground"}`}>
                              <OptIcon className="h-5 w-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-medium text-sm">{opt.title}</p>
                                {"badge" in opt && opt.badge && (
                                  <Badge variant="secondary" className="text-[10px]" data-testid={`badge-${opt.mode}`}>{opt.badge}</Badge>
                                )}
                              </div>
                            </div>
                            {isSelected && (
                              <div className="flex-shrink-0 p-0.5 rounded-full bg-primary text-primary-foreground">
                                <Check className="h-3 w-3" />
                              </div>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {pageCustomizationMode === "custom" && (
                  <div className="space-y-4" data-testid="per-page-customizer">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Label className="flex items-center gap-2">
                        <LayoutList className="h-4 w-4 text-muted-foreground" />
                        Customize Individual Pages
                      </Label>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Select a page below and adjust its hero style, layout density, and content template. Each page starts with your global settings — change only what you want.
                    </p>

                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {formData.selectedPages.map(pageId => {
                        const pageDef = pageOptions.find(p => p.id === pageId);
                        const PageIcon = pageDef?.icon || Home;
                        const isActive = activeCustomizePage === pageId;
                        return (
                          <Button
                            key={pageId}
                            type="button"
                            variant={isActive ? "default" : "outline"}
                            onClick={() => setActiveCustomizePage(pageId)}
                            data-testid={`page-tab-${pageId}`}
                          >
                            <PageIcon className="h-4 w-4 mr-1.5" />
                            {pageDef?.label || pageId}
                          </Button>
                        );
                      })}
                    </div>

                    {perPageSettings[activeCustomizePage] && (
                      <div className="p-4 rounded-md bg-background/80 dark:bg-background/60 backdrop-blur-xl border border-white/15 dark:border-white/10 space-y-5" data-testid={`page-settings-${activeCustomizePage}`}>
                        <div className="flex items-center gap-2 mb-1">
                          {(() => {
                            const pageDef = pageOptions.find(p => p.id === activeCustomizePage);
                            const PageIcon = pageDef?.icon || Home;
                            return <PageIcon className="h-4 w-4 text-primary" />;
                          })()}
                          <p className="font-medium text-sm">{pageOptions.find(p => p.id === activeCustomizePage)?.label || activeCustomizePage} Page Settings</p>
                        </div>

                        <div className="space-y-2">
                          <span className="text-xs font-medium text-muted-foreground">Hero Style</span>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {heroStyleOptions.map(opt => {
                              const isSelected = perPageSettings[activeCustomizePage]?.heroStyle === opt.id;
                              const OptIcon = opt.icon;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => updatePageSetting(activeCustomizePage, "heroStyle", opt.id)}
                                  className={`flex flex-col items-center gap-1.5 p-2.5 rounded-md text-center transition-all duration-200 border hover-elevate active-elevate-2 ${
                                    isSelected
                                      ? "ring-2 ring-primary ring-offset-1 ring-offset-background border-primary/30 dark:border-primary/20"
                                      : "border-border/50 dark:border-border/30"
                                  }`}
                                  data-testid={`page-hero-${activeCustomizePage}-${opt.id}`}
                                >
                                  <OptIcon className={`h-4 w-4 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                                  <span className="text-[10px] font-medium leading-tight">{opt.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <span className="text-xs font-medium text-muted-foreground">Layout Density</span>
                          <div className="grid grid-cols-3 gap-2">
                            {layoutDensityOptions.map(opt => {
                              const isSelected = perPageSettings[activeCustomizePage]?.layoutDensity === opt.id;
                              const OptIcon = opt.icon;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => updatePageSetting(activeCustomizePage, "layoutDensity", opt.id)}
                                  className={`flex flex-col items-center gap-1.5 p-2.5 rounded-md text-center transition-all duration-200 border hover-elevate active-elevate-2 ${
                                    isSelected
                                      ? "ring-2 ring-primary ring-offset-1 ring-offset-background border-primary/30 dark:border-primary/20"
                                      : "border-border/50 dark:border-border/30"
                                  }`}
                                  data-testid={`page-density-${activeCustomizePage}-${opt.id}`}
                                >
                                  <OptIcon className={`h-4 w-4 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                                  <span className="text-[10px] font-medium leading-tight">{opt.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <span className="text-xs font-medium text-muted-foreground">Content Layout</span>
                          <div className="grid grid-cols-3 gap-2">
                            {layoutTemplateOptions.map(opt => {
                              const isSelected = perPageSettings[activeCustomizePage]?.layoutTemplate === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => updatePageSetting(activeCustomizePage, "layoutTemplate", opt.id)}
                                  className={`flex flex-col gap-1.5 p-2.5 rounded-md transition-all duration-200 border hover-elevate active-elevate-2 ${
                                    isSelected
                                      ? "ring-2 ring-primary ring-offset-1 ring-offset-background border-primary/30 dark:border-primary/20"
                                      : "border-border/50 dark:border-border/30"
                                  }`}
                                  data-testid={`page-layout-${activeCustomizePage}-${opt.id}`}
                                >
                                  <div className="w-full rounded-sm bg-muted/50 dark:bg-muted/30 border border-border/30 overflow-hidden" data-testid={`layout-preview-${opt.id}`}>
                                    {opt.id === "standard" && (
                                      <div className="p-2 space-y-1.5">
                                        <div className="h-2 w-3/5 rounded-sm bg-foreground/15" />
                                        <div className="h-1 w-full rounded-sm bg-foreground/10" />
                                        <div className="h-1 w-4/5 rounded-sm bg-foreground/10" />
                                        <div className="h-4 rounded-sm bg-foreground/8" />
                                        <div className="h-1 w-full rounded-sm bg-foreground/10" />
                                      </div>
                                    )}
                                    {opt.id === "alternating" && (
                                      <div className="p-2 space-y-1.5">
                                        <div className="flex gap-1">
                                          <div className="w-1/2 space-y-1">
                                            <div className="h-1.5 w-4/5 rounded-sm bg-foreground/15" />
                                            <div className="h-1 w-full rounded-sm bg-foreground/10" />
                                          </div>
                                          <div className="w-1/2 h-5 rounded-sm bg-foreground/8" />
                                        </div>
                                        <div className="flex gap-1">
                                          <div className="w-1/2 h-5 rounded-sm bg-foreground/8" />
                                          <div className="w-1/2 space-y-1">
                                            <div className="h-1.5 w-4/5 rounded-sm bg-foreground/15" />
                                            <div className="h-1 w-full rounded-sm bg-foreground/10" />
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                    {opt.id === "centered" && (
                                      <div className="p-2 flex flex-col items-center space-y-1.5">
                                        <div className="h-2 w-2/5 rounded-sm bg-foreground/15" />
                                        <div className="h-1 w-3/5 rounded-sm bg-foreground/10" />
                                        <div className="h-1 w-2/5 rounded-sm bg-foreground/10" />
                                        <div className="h-4 w-4/5 rounded-sm bg-foreground/8" />
                                      </div>
                                    )}
                                  </div>
                                  <span className="text-[10px] font-medium text-center">{opt.label}</span>
                                  <span className="text-[9px] text-muted-foreground text-center leading-tight">{opt.desc}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-2 pt-2 flex-wrap">
              {(creationStep === 2 || creationStep === 3) && (
                <Button variant="outline" type="button" onClick={() => setCreationStep(creationStep === 3 ? (formData.websiteType === "multi" ? 2 : 1) : 1)} data-testid="button-back-step1">
                  <ArrowLeft className="h-4 w-4 mr-1.5" />
                  Back
                </Button>
              )}
              <Button variant="outline" onClick={() => { setShowNewForm(false); setCreationStep(1); setPageCustomizationMode("ai"); setPerPageSettings({}); setLayoutVariations(null); setSelectedVariation(null); }} data-testid="button-cancel-project">Cancel</Button>
              {creationStep === 1 ? (
                <Button
                  type="button"
                  onClick={handleGoToStep2}
                  disabled={createMutation.isPending}
                  data-testid="button-create-project"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : formData.websiteType === "multi" ? (
                    <>
                      Next: Page Design
                      <ArrowRight className="h-4 w-4 ml-1.5" />
                    </>
                  ) : (
                    <>
                      Next: Pick Layout
                      <ArrowRight className="h-4 w-4 ml-1.5" />
                    </>
                  )}
                </Button>
              ) : creationStep === 2 ? (
                <Button
                  type="button"
                  onClick={generateVariations}
                  data-testid="button-to-step3"
                >
                  Next: Pick Layout
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleCreate}
                  disabled={createMutation.isPending}
                  data-testid="button-create-project-final"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create & Start Building"
                  )}
                </Button>
              )}
            </div>

            </div>

            {showPreview && creationStep !== 3 && (
              <div className="hidden lg:block lg:w-[42%] min-w-0" data-testid="preview-panel">
                <div className="sticky top-6">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Eye className="h-3.5 w-3.5" />
                      Live Preview
                    </p>
                    <Badge variant="secondary" className="text-[9px]">Updates as you customize</Badge>
                  </div>
                  {renderLivePreview()}
                </div>
              </div>
            )}

            {creationStep !== 3 && (
              <div className="lg:hidden mt-4" data-testid="preview-panel-mobile">
                {showPreview && (
                  <>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                        <Eye className="h-3.5 w-3.5" />
                        Live Preview
                      </p>
                      <Badge variant="secondary" className="text-[9px]">Updates as you customize</Badge>
                    </div>
                    {renderLivePreview()}
                  </>
                )}
              </div>
            )}
            </div>

            {creationStep === 3 && layoutVariations && (
              <div className="space-y-4 mt-4" data-testid="step-3-content">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <LayoutGrid className="h-4 w-4 text-muted-foreground" />
                    Pick Your Layout
                  </Label>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    We've generated 4 layout variations based on your settings. Each one arranges your content differently. Pick the one that feels right for your business.
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  {layoutVariations.variations.map((variation, vIdx) => {
                    const isSelected = selectedVariation === variation.id;
                    const vPrimary = formData.brandColors[0] || "#6366F1";
                    const vSecondary = formData.brandColors[1] || "#8B5CF6";
                    const vAccent = formData.brandColors[2] || "#10B981";
                    const isDark = formData.selectedStyle === "dark" || formData.selectedStyle === "tech";
                    const vBg = isDark ? "#1a1a2e" : "#ffffff";
                    const vText = isDark ? "#e2e8f0" : "#1e293b";
                    const vMuted = isDark ? "#94a3b8" : "#64748b";
                    const vCard = isDark ? "#252542" : "#f8fafc";
                    const vBorder = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";
                    const heroEmphasis = variation.colorEmphasis === "vibrant" ? 0.25 : variation.colorEmphasis === "gradient" ? 0.2 : 0.12;

                    return (
                      <button
                        key={variation.id}
                        type="button"
                        onClick={() => setSelectedVariation(variation.id)}
                        className={`relative rounded-md text-left transition-all duration-200 border hover-elevate active-elevate-2 ${
                          isSelected
                            ? "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary/30 dark:border-primary/20"
                            : "border-border/50 dark:border-border/30"
                        }`}
                        data-testid={`variation-${variation.id}`}
                      >
                        <div className="rounded-t-md overflow-hidden" style={{ backgroundColor: vBg }}>
                          <div className="flex items-center justify-between px-2.5 py-1.5" style={{ borderBottom: `1px solid ${vBorder}` }}>
                            <span className="text-[9px] font-semibold" style={{ color: vText, fontFamily: `"${currentFont.heading}", sans-serif` }}>{formData.businessName || "Your Site"}</span>
                            <div className="flex gap-2">
                              {["Home", "About"].map((n, i) => <span key={i} className="text-[7px]" style={{ color: vMuted }}>{n}</span>)}
                            </div>
                          </div>

                          {variation.heroStyle === "fullscreen" && (
                            <div className="flex flex-col items-center justify-center text-center p-3" style={{ background: `linear-gradient(135deg, ${vPrimary}${Math.round(heroEmphasis * 255).toString(16).padStart(2, '0')}, ${vSecondary}${Math.round(heroEmphasis * 0.6 * 255).toString(16).padStart(2, '0')})`, minHeight: 50 }}>
                              <div className="h-2 w-2/5 rounded-sm mb-1" style={{ backgroundColor: `${vText}20` }} />
                              <div className="h-1 w-3/5 rounded-sm" style={{ backgroundColor: `${vText}10` }} />
                              <div className="mt-1.5 h-3 w-12 rounded-sm" style={{ backgroundColor: vPrimary }} />
                            </div>
                          )}
                          {variation.heroStyle === "split" && (
                            <div className="flex" style={{ minHeight: 50 }}>
                              <div className="w-1/2 flex flex-col justify-center p-2">
                                <div className="h-2 w-4/5 rounded-sm mb-1" style={{ backgroundColor: `${vText}20` }} />
                                <div className="h-1 w-full rounded-sm" style={{ backgroundColor: `${vText}10` }} />
                                <div className="mt-1.5 h-3 w-10 rounded-sm" style={{ backgroundColor: vPrimary }} />
                              </div>
                              <div className="w-1/2" style={{ background: `linear-gradient(135deg, ${vPrimary}15, ${vSecondary}10)` }} />
                            </div>
                          )}
                          {variation.heroStyle === "gradient" && (
                            <div className="flex flex-col items-center justify-center text-center p-3" style={{ background: `linear-gradient(135deg, ${vPrimary}25, ${vSecondary}18, ${vAccent}12)`, minHeight: 50 }}>
                              <div className="h-2 w-2/5 rounded-sm mb-1" style={{ backgroundColor: `${vText}20` }} />
                              <div className="h-1 w-3/5 rounded-sm" style={{ backgroundColor: `${vText}10` }} />
                              <div className="mt-1.5 h-3 w-12 rounded-sm" style={{ backgroundColor: vPrimary }} />
                            </div>
                          )}
                          {!["fullscreen", "split", "gradient"].includes(variation.heroStyle) && (
                            <div className="flex flex-col items-center justify-center text-center p-3" style={{ background: `linear-gradient(135deg, ${vPrimary}12, ${vSecondary}08)`, minHeight: 50 }}>
                              <div className="h-2 w-2/5 rounded-sm mb-1" style={{ backgroundColor: `${vText}20` }} />
                              <div className="h-1 w-3/5 rounded-sm" style={{ backgroundColor: `${vText}10` }} />
                              <div className="mt-1.5 h-3 w-12 rounded-sm" style={{ backgroundColor: vPrimary }} />
                            </div>
                          )}

                          <div className="p-2 space-y-1.5">
                            {variation.sectionOrder.filter(s => s !== "hero").slice(0, 3).map((sec, si) => (
                              <div key={si} className="rounded-sm p-1.5" style={{ backgroundColor: vCard, border: `1px solid ${vBorder}` }}>
                                <div className="h-1 w-1/3 rounded-sm mb-0.5" style={{ backgroundColor: `${vText}14` }} />
                                <div className="flex gap-1">
                                  {[0, 1, 2].map(j => (
                                    <div key={j} className="flex-1 h-2 rounded-sm" style={{ backgroundColor: `${[vPrimary, vSecondary, vAccent][j]}10` }} />
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="px-2 py-1" style={{ borderTop: `1px solid ${vBorder}`, backgroundColor: vCard }}>
                            <div className="h-0.5 w-1/4 rounded-sm" style={{ backgroundColor: `${vMuted}30` }} />
                          </div>
                        </div>

                        <div className="p-3 rounded-b-md bg-background/80 dark:bg-background/60 backdrop-blur-xl border-t border-white/15 dark:border-white/10">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div>
                              <p className="font-medium text-sm">{variation.label}</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                {variation.id === "classic" ? "Your settings applied as-is — clean and familiar" :
                                 variation.id === "bold-hero" ? "Full-screen hero with high-impact colors" :
                                 variation.id === "split-intro" ? "Side-by-side hero with reversed section flow" :
                                 "Gradient hero with rearranged content sections"}
                              </p>
                            </div>
                            {isSelected && (
                              <div className="p-0.5 rounded-full bg-primary text-primary-foreground">
                                <Check className="h-3 w-3" />
                              </div>
                            )}
                          </div>
                        </div>
                        {vIdx === 0 && (
                          <div className="absolute top-2 left-2">
                            <Badge variant="secondary" className="text-[9px]">Your Settings</Badge>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {projects && projects.length > 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map(project => (
            <Card key={project.id} className="hover-elevate flex flex-col" data-testid={`project-card-${project.id}`}>
              <CardContent className="p-5 flex flex-col flex-1 gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Globe className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm" data-testid={`text-project-name-${project.id}`}>
                        {project.businessName}
                      </h3>
                      <p className="text-xs text-muted-foreground">{project.industry}</p>
                    </div>
                  </div>
                  <Badge variant={project.status === "published" ? "default" : "secondary"}>
                    {project.status}
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground line-clamp-2">{project.goal}</p>

                <div className="mt-auto flex flex-col gap-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  <span>
                    {project.updatedAt
                      ? new Date(project.updatedAt).toLocaleDateString()
                      : "No date"}
                  </span>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => navigate(`/website-builder/${project.id}`)}
                    data-testid={`button-open-${project.id}`}
                  >
                    <Edit3 className="h-3 w-3 mr-1" />
                    Open Builder
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => {
                      if (confirm("Delete this project?")) {
                        deleteMutation.mutate(project.id);
                      }
                    }}
                    data-testid={`button-delete-${project.id}`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !showNewForm ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <Globe className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg">No websites yet</h3>
            <p className="text-muted-foreground mt-1 mb-4">
              Create your first AI-powered website in minutes.
            </p>
            <Button onClick={() => setShowNewForm(true)} data-testid="button-start-first">
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Website
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
