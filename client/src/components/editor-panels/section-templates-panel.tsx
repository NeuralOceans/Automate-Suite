import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Search } from "lucide-react";
import type { SectionInfo } from "@/hooks/use-visual-editor";

interface SectionTemplate {
  id: string;
  name: string;
  category: string;
  html: string;
}

const templates: SectionTemplate[] = [
  {
    id: "hero-centered",
    name: "Hero - Centered",
    category: "Hero",
    html: `<section style="padding:80px 20px;text-align:center;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);color:white;">
  <div style="max-width:800px;margin:0 auto;">
    <h1 style="font-size:48px;font-weight:800;margin-bottom:16px;">Your Headline Here</h1>
    <p style="font-size:20px;opacity:0.9;margin-bottom:32px;">A compelling description that captures your audience's attention and drives action.</p>
    <a href="#" style="display:inline-block;padding:14px 32px;background:white;color:#667eea;border-radius:8px;font-weight:600;text-decoration:none;">Get Started</a>
  </div>
</section>`,
  },
  {
    id: "hero-split",
    name: "Hero - Split Layout",
    category: "Hero",
    html: `<section style="padding:60px 20px;display:flex;align-items:center;gap:40px;max-width:1200px;margin:0 auto;flex-wrap:wrap;">
  <div style="flex:1;min-width:300px;">
    <h1 style="font-size:42px;font-weight:800;margin-bottom:16px;">Build Something Amazing</h1>
    <p style="font-size:18px;color:#666;margin-bottom:24px;">Start creating with powerful tools designed to help you succeed.</p>
    <a href="#" style="display:inline-block;padding:12px 28px;background:#6366f1;color:white;border-radius:8px;font-weight:600;text-decoration:none;">Learn More</a>
  </div>
  <div style="flex:1;min-width:300px;background:#f3f4f6;border-radius:16px;height:300px;display:flex;align-items:center;justify-content:center;color:#9ca3af;">
    [Image Placeholder]
  </div>
</section>`,
  },
  {
    id: "features-grid",
    name: "Features Grid",
    category: "Features",
    html: `<section style="padding:60px 20px;max-width:1200px;margin:0 auto;">
  <h2 style="font-size:32px;font-weight:700;text-align:center;margin-bottom:12px;">Our Features</h2>
  <p style="text-align:center;color:#666;margin-bottom:40px;">Everything you need to succeed</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px;">
    <div style="padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
      <div style="width:40px;height:40px;background:#6366f1;border-radius:8px;margin-bottom:16px;"></div>
      <h3 style="font-size:18px;font-weight:600;margin-bottom:8px;">Feature One</h3>
      <p style="color:#666;font-size:14px;">A brief description of this amazing feature and how it helps your users.</p>
    </div>
    <div style="padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
      <div style="width:40px;height:40px;background:#8b5cf6;border-radius:8px;margin-bottom:16px;"></div>
      <h3 style="font-size:18px;font-weight:600;margin-bottom:8px;">Feature Two</h3>
      <p style="color:#666;font-size:14px;">Another compelling feature that sets your product apart from the competition.</p>
    </div>
    <div style="padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
      <div style="width:40px;height:40px;background:#10b981;border-radius:8px;margin-bottom:16px;"></div>
      <h3 style="font-size:18px;font-weight:600;margin-bottom:8px;">Feature Three</h3>
      <p style="color:#666;font-size:14px;">Yet another great feature that your customers will love using.</p>
    </div>
  </div>
</section>`,
  },
  {
    id: "testimonials",
    name: "Testimonials",
    category: "Social Proof",
    html: `<section style="padding:60px 20px;background:#f9fafb;">
  <div style="max-width:1200px;margin:0 auto;">
    <h2 style="font-size:32px;font-weight:700;text-align:center;margin-bottom:40px;">What Our Customers Say</h2>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:24px;">
      <div style="padding:24px;background:white;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
        <p style="color:#666;font-style:italic;margin-bottom:16px;">"This product transformed our workflow. We've seen a 40% increase in productivity since switching."</p>
        <div style="display:flex;align-items:center;gap:12px;">
          <div style="width:40px;height:40px;background:#e5e7eb;border-radius:50%;"></div>
          <div><p style="font-weight:600;font-size:14px;">Jane Smith</p><p style="color:#999;font-size:12px;">CEO, TechCorp</p></div>
        </div>
      </div>
      <div style="padding:24px;background:white;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
        <p style="color:#666;font-style:italic;margin-bottom:16px;">"The best decision we made this year. Customer support is outstanding and the features keep improving."</p>
        <div style="display:flex;align-items:center;gap:12px;">
          <div style="width:40px;height:40px;background:#e5e7eb;border-radius:50%;"></div>
          <div><p style="font-weight:600;font-size:14px;">John Doe</p><p style="color:#999;font-size:12px;">CTO, StartupXYZ</p></div>
        </div>
      </div>
    </div>
  </div>
</section>`,
  },
  {
    id: "pricing-table",
    name: "Pricing Table",
    category: "Pricing",
    html: `<section style="padding:60px 20px;max-width:1200px;margin:0 auto;">
  <h2 style="font-size:32px;font-weight:700;text-align:center;margin-bottom:12px;">Simple Pricing</h2>
  <p style="text-align:center;color:#666;margin-bottom:40px;">Choose the plan that's right for you</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px;">
    <div style="padding:32px;border:1px solid #e5e7eb;border-radius:12px;text-align:center;">
      <h3 style="font-size:20px;font-weight:600;margin-bottom:8px;">Starter</h3>
      <p style="font-size:36px;font-weight:800;margin-bottom:24px;">$9<span style="font-size:16px;color:#999;">/mo</span></p>
      <ul style="list-style:none;padding:0;margin-bottom:24px;text-align:left;">
        <li style="padding:8px 0;border-bottom:1px solid #f3f4f6;">5 Projects</li>
        <li style="padding:8px 0;border-bottom:1px solid #f3f4f6;">Basic Support</li>
        <li style="padding:8px 0;">1GB Storage</li>
      </ul>
      <a href="#" style="display:block;padding:12px;background:#f3f4f6;color:#333;border-radius:8px;text-decoration:none;font-weight:600;">Get Started</a>
    </div>
    <div style="padding:32px;border:2px solid #6366f1;border-radius:12px;text-align:center;position:relative;">
      <div style="position:absolute;top:-12px;left:50%;transform:translateX(-50%);background:#6366f1;color:white;padding:4px 16px;border-radius:20px;font-size:12px;font-weight:600;">Popular</div>
      <h3 style="font-size:20px;font-weight:600;margin-bottom:8px;">Pro</h3>
      <p style="font-size:36px;font-weight:800;margin-bottom:24px;">$29<span style="font-size:16px;color:#999;">/mo</span></p>
      <ul style="list-style:none;padding:0;margin-bottom:24px;text-align:left;">
        <li style="padding:8px 0;border-bottom:1px solid #f3f4f6;">Unlimited Projects</li>
        <li style="padding:8px 0;border-bottom:1px solid #f3f4f6;">Priority Support</li>
        <li style="padding:8px 0;">10GB Storage</li>
      </ul>
      <a href="#" style="display:block;padding:12px;background:#6366f1;color:white;border-radius:8px;text-decoration:none;font-weight:600;">Get Started</a>
    </div>
  </div>
</section>`,
  },
  {
    id: "cta-banner",
    name: "Call to Action",
    category: "CTA",
    html: `<section style="padding:60px 20px;background:#6366f1;color:white;text-align:center;">
  <div style="max-width:600px;margin:0 auto;">
    <h2 style="font-size:32px;font-weight:700;margin-bottom:12px;">Ready to Get Started?</h2>
    <p style="font-size:18px;opacity:0.9;margin-bottom:28px;">Join thousands of satisfied customers today.</p>
    <a href="#" style="display:inline-block;padding:14px 32px;background:white;color:#6366f1;border-radius:8px;font-weight:600;text-decoration:none;">Start Free Trial</a>
  </div>
</section>`,
  },
  {
    id: "faq-section",
    name: "FAQ Accordion",
    category: "FAQ",
    html: `<section style="padding:60px 20px;max-width:800px;margin:0 auto;">
  <h2 style="font-size:32px;font-weight:700;text-align:center;margin-bottom:40px;">Frequently Asked Questions</h2>
  <div style="space-y-4;">
    <details style="border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin-bottom:12px;">
      <summary style="font-weight:600;cursor:pointer;">What is your refund policy?</summary>
      <p style="margin-top:12px;color:#666;">We offer a 30-day money-back guarantee. If you're not satisfied, contact our support team for a full refund.</p>
    </details>
    <details style="border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin-bottom:12px;">
      <summary style="font-weight:600;cursor:pointer;">How do I get started?</summary>
      <p style="margin-top:12px;color:#666;">Simply sign up for a free account, choose your plan, and you'll be up and running in minutes.</p>
    </details>
    <details style="border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin-bottom:12px;">
      <summary style="font-weight:600;cursor:pointer;">Do you offer customer support?</summary>
      <p style="margin-top:12px;color:#666;">Yes! We offer 24/7 support via email and live chat. Pro plans also include phone support.</p>
    </details>
  </div>
</section>`,
  },
  {
    id: "team-section",
    name: "Team Grid",
    category: "Team",
    html: `<section style="padding:60px 20px;max-width:1200px;margin:0 auto;">
  <h2 style="font-size:32px;font-weight:700;text-align:center;margin-bottom:40px;">Meet Our Team</h2>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px;text-align:center;">
    <div>
      <div style="width:120px;height:120px;background:#e5e7eb;border-radius:50%;margin:0 auto 16px;"></div>
      <h3 style="font-size:16px;font-weight:600;">Alice Johnson</h3>
      <p style="color:#999;font-size:14px;">CEO & Founder</p>
    </div>
    <div>
      <div style="width:120px;height:120px;background:#e5e7eb;border-radius:50%;margin:0 auto 16px;"></div>
      <h3 style="font-size:16px;font-weight:600;">Bob Williams</h3>
      <p style="color:#999;font-size:14px;">CTO</p>
    </div>
    <div>
      <div style="width:120px;height:120px;background:#e5e7eb;border-radius:50%;margin:0 auto 16px;"></div>
      <h3 style="font-size:16px;font-weight:600;">Carol Martinez</h3>
      <p style="color:#999;font-size:14px;">Head of Design</p>
    </div>
  </div>
</section>`,
  },
  {
    id: "contact-form",
    name: "Contact Section",
    category: "Contact",
    html: `<section style="padding:60px 20px;background:#f9fafb;">
  <div style="max-width:600px;margin:0 auto;">
    <h2 style="font-size:32px;font-weight:700;text-align:center;margin-bottom:12px;">Get In Touch</h2>
    <p style="text-align:center;color:#666;margin-bottom:32px;">We'd love to hear from you</p>
    <form style="display:flex;flex-direction:column;gap:16px;">
      <input type="text" placeholder="Your Name" style="padding:12px 16px;border:1px solid #e5e7eb;border-radius:8px;font-size:14px;">
      <input type="email" placeholder="Your Email" style="padding:12px 16px;border:1px solid #e5e7eb;border-radius:8px;font-size:14px;">
      <textarea placeholder="Your Message" rows="4" style="padding:12px 16px;border:1px solid #e5e7eb;border-radius:8px;font-size:14px;resize:vertical;"></textarea>
      <button type="submit" style="padding:12px;background:#6366f1;color:white;border:none;border-radius:8px;font-weight:600;font-size:16px;cursor:pointer;">Send Message</button>
    </form>
  </div>
</section>`,
  },
  {
    id: "footer-basic",
    name: "Footer",
    category: "Footer",
    html: `<footer style="padding:40px 20px;background:#1a1a2e;color:#e2e8f0;">
  <div style="max-width:1200px;margin:0 auto;display:flex;justify-content:space-between;flex-wrap:wrap;gap:40px;">
    <div>
      <h3 style="font-size:18px;font-weight:700;margin-bottom:12px;">Your Brand</h3>
      <p style="color:#94a3b8;font-size:14px;max-width:300px;">Building amazing products for a better world.</p>
    </div>
    <div>
      <h4 style="font-weight:600;margin-bottom:12px;font-size:14px;">Quick Links</h4>
      <ul style="list-style:none;padding:0;display:flex;flex-direction:column;gap:8px;">
        <li><a href="#" style="color:#94a3b8;text-decoration:none;font-size:14px;">About</a></li>
        <li><a href="#" style="color:#94a3b8;text-decoration:none;font-size:14px;">Services</a></li>
        <li><a href="#" style="color:#94a3b8;text-decoration:none;font-size:14px;">Contact</a></li>
      </ul>
    </div>
    <div>
      <h4 style="font-weight:600;margin-bottom:12px;font-size:14px;">Contact</h4>
      <p style="color:#94a3b8;font-size:14px;">hello@yourbrand.com</p>
    </div>
  </div>
  <div style="max-width:1200px;margin:24px auto 0;padding-top:24px;border-top:1px solid #334155;text-align:center;">
    <p style="color:#64748b;font-size:12px;">2026 Your Brand. All rights reserved.</p>
  </div>
</footer>`,
  },
];

const categories = [...new Set(templates.map(t => t.category))];

interface SectionTemplatesPanelProps {
  sections: SectionInfo[];
  onInsertSection: (html: string, insertIndex: number) => void;
  onDeleteSection: (index: number) => void;
  onMoveSection: (fromIndex: number, toIndex: number) => void;
}

export default function SectionTemplatesPanel({
  sections,
  onInsertSection,
  onDeleteSection,
  onMoveSection,
}: SectionTemplatesPanelProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [insertAfter, setInsertAfter] = useState(-1);

  const filtered = templates.filter(t => {
    const matchesSearch = !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.category.toLowerCase().includes(search.toLowerCase());
    const matchesCat = !selectedCategory || t.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="p-3 space-y-4" data-testid="section-templates-panel">
      <div>
        <p className="text-sm font-semibold">Section Templates</p>
        <p className="text-xs text-muted-foreground mt-0.5">Add pre-built sections to your page</p>
      </div>

      {sections.length > 0 && (
        <div className="space-y-2">
          <Label className="text-xs">Current Sections</Label>
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {sections.map((s, idx) => (
              <div key={idx} className="flex items-center gap-1 text-xs px-2 py-1.5 rounded-md border border-border">
                <span className="flex-1 truncate">{s.label}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5"
                  onClick={() => onMoveSection(idx, Math.max(0, idx - 1))}
                  disabled={idx === 0}
                  data-testid={`template-move-up-${idx}`}
                >
                  <span className="text-xs">&#9650;</span>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5"
                  onClick={() => onMoveSection(idx, Math.min(sections.length - 1, idx + 1))}
                  disabled={idx === sections.length - 1}
                  data-testid={`template-move-down-${idx}`}
                >
                  <span className="text-xs">&#9660;</span>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5 text-destructive"
                  onClick={() => onDeleteSection(idx)}
                  data-testid={`template-delete-${idx}`}
                >
                  <span className="text-xs">&#10005;</span>
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="border-t pt-3 space-y-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-8 text-xs"
            data-testid="input-template-search"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors border ${!selectedCategory ? "bg-primary/10 text-primary border-primary/30" : "border-border text-muted-foreground hover-elevate"}`}
            data-testid="filter-all"
          >
            All
          </button>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
              className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors border ${selectedCategory === cat ? "bg-primary/10 text-primary border-primary/30" : "border-border text-muted-foreground hover-elevate"}`}
              data-testid={`filter-${cat.toLowerCase()}`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {filtered.map(template => (
            <div
              key={template.id}
              className="p-3 border rounded-md space-y-2"
              data-testid={`template-${template.id}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium">{template.name}</p>
                  <Badge variant="secondary" className="mt-0.5">{template.category}</Badge>
                </div>
                <Button
                  size="sm"
                  onClick={() => onInsertSection(template.html, insertAfter >= 0 ? insertAfter + 1 : sections.length)}
                  data-testid={`insert-${template.id}`}
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Add
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
