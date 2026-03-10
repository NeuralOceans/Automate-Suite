import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { 
  Check, 
  Loader2, 
  Globe,
  Palette,
  Layout,
  Rocket,
  Search,
  CheckCircle2,
  XCircle,
  ShoppingBag,
  Grid3X3,
  LayoutList,
  Columns
} from "lucide-react";

type WizardStep = "domain" | "layout" | "theme" | "generate";

type DomainResult = {
  domain: string;
  available: boolean;
  price: number;
};

type LayoutOption = {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  preview: string;
};

type ThemeOption = {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  font: string;
  fontClass: string;
};

export function EcommerceWizard() {
  const { toast } = useToast();
  const [step, setStep] = useState<WizardStep>("domain");
  const [domainSearch, setDomainSearch] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [domainResults, setDomainResults] = useState<DomainResult[]>([]);
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);
  const [selectedLayout, setSelectedLayout] = useState<string | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);

  const layouts: LayoutOption[] = [
    {
      id: "grid",
      name: "Grid Layout",
      description: "Products displayed in a clean grid format",
      icon: <Grid3X3 className="h-6 w-6" />,
      preview: "3x3 product grid with cards",
    },
    {
      id: "list",
      name: "List View",
      description: "Products in a detailed list format",
      icon: <LayoutList className="h-6 w-6" />,
      preview: "Vertical list with images on left",
    },
    {
      id: "sidebar",
      name: "Sidebar Layout",
      description: "Categories sidebar with main content",
      icon: <Columns className="h-6 w-6" />,
      preview: "Left sidebar navigation with grid",
    },
  ];

  const themes: ThemeOption[] = [
    {
      id: "modern-indigo",
      name: "Modern Indigo",
      primaryColor: "#6366F1",
      secondaryColor: "#8B5CF6",
      font: "Inter",
      fontClass: "font-sans",
    },
    {
      id: "minimal-slate",
      name: "Minimal Slate",
      primaryColor: "#475569",
      secondaryColor: "#64748B",
      font: "DM Sans",
      fontClass: "font-sans",
    },
    {
      id: "bold-emerald",
      name: "Bold Emerald",
      primaryColor: "#10B981",
      secondaryColor: "#059669",
      font: "Poppins",
      fontClass: "font-sans",
    },
    {
      id: "warm-amber",
      name: "Warm Amber",
      primaryColor: "#F59E0B",
      secondaryColor: "#D97706",
      font: "Plus Jakarta Sans",
      fontClass: "font-sans",
    },
    {
      id: "elegant-rose",
      name: "Elegant Rose",
      primaryColor: "#F43F5E",
      secondaryColor: "#E11D48",
      font: "Playfair Display",
      fontClass: "font-serif",
    },
    {
      id: "professional-blue",
      name: "Professional Blue",
      primaryColor: "#3B82F6",
      secondaryColor: "#2563EB",
      font: "Source Sans Pro",
      fontClass: "font-sans",
    },
  ];

  const handleDomainSearch = async () => {
    if (!domainSearch.trim()) return;
    
    setIsSearching(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const baseName = domainSearch.toLowerCase().replace(/[^a-z0-9]/g, "");
    const extensions = [".com", ".io", ".co", ".store", ".shop"];
    
    const results: DomainResult[] = extensions.map(ext => ({
      domain: `${baseName}${ext}`,
      available: Math.random() > 0.3,
      price: ext === ".com" ? 12.99 : ext === ".io" ? 39.99 : ext === ".store" ? 19.99 : ext === ".shop" ? 14.99 : 24.99,
    }));
    
    setDomainResults(results);
    setIsSearching(false);
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setGenerationProgress(0);
    
    const steps = [
      { progress: 20, delay: 1000 },
      { progress: 40, delay: 1500 },
      { progress: 60, delay: 1200 },
      { progress: 80, delay: 1000 },
      { progress: 100, delay: 800 },
    ];
    
    for (const s of steps) {
      await new Promise(resolve => setTimeout(resolve, s.delay));
      setGenerationProgress(s.progress);
    }
    
    await new Promise(resolve => setTimeout(resolve, 500));
    setIsGenerating(false);
    
    toast({
      title: "Website Generated!",
      description: `Your e-commerce site is ready at ${selectedDomain}`,
    });
  };

  const steps = [
    { id: "domain", label: "Domain", icon: Globe },
    { id: "layout", label: "Layout", icon: Layout },
    { id: "theme", label: "Theme", icon: Palette },
    { id: "generate", label: "Generate", icon: Rocket },
  ];

  const canProceed = (stepId: string) => {
    switch (stepId) {
      case "domain": return true;
      case "layout": return !!selectedDomain;
      case "theme": return !!selectedDomain && !!selectedLayout;
      case "generate": return !!selectedDomain && !!selectedLayout && !!selectedTheme;
      default: return false;
    }
  };

  const currentTheme = themes.find(t => t.id === selectedTheme);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-8">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center">
            <button
              onClick={() => canProceed(s.id) && setStep(s.id as WizardStep)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                step === s.id 
                  ? "bg-primary text-primary-foreground" 
                  : canProceed(s.id)
                    ? "bg-muted hover-elevate cursor-pointer"
                    : "bg-muted/50 text-muted-foreground cursor-not-allowed"
              }`}
              disabled={!canProceed(s.id)}
              data-testid={`wizard-step-${s.id}`}
            >
              <s.icon className="h-4 w-4" />
              <span className="hidden sm:inline">{s.label}</span>
            </button>
            {i < steps.length - 1 && (
              <div className="w-8 h-px bg-border mx-2" />
            )}
          </div>
        ))}
      </div>

      {step === "domain" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-primary" />
              Register Your Domain
            </CardTitle>
            <CardDescription>
              Search for available domains for your e-commerce store.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex gap-2">
              <Input
                placeholder="Enter your business name..."
                value={domainSearch}
                onChange={(e) => setDomainSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleDomainSearch()}
                data-testid="input-domain-search"
              />
              <Button 
                onClick={handleDomainSearch}
                disabled={isSearching || !domainSearch.trim()}
                data-testid="button-search-domain"
              >
                {isSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </Button>
            </div>

            {domainResults.length > 0 && (
              <div className="space-y-2">
                <Label>Available Domains</Label>
                {domainResults.map(result => (
                  <button
                    key={result.domain}
                    onClick={() => result.available && setSelectedDomain(result.domain)}
                    className={`w-full flex items-center justify-between p-4 border rounded-lg transition-colors ${
                      !result.available 
                        ? "opacity-50 cursor-not-allowed"
                        : selectedDomain === result.domain
                          ? "border-primary bg-primary/10"
                          : "hover-elevate"
                    }`}
                    disabled={!result.available}
                    data-testid={`domain-option-${result.domain}`}
                  >
                    <div className="flex items-center gap-3">
                      {result.available ? (
                        <CheckCircle2 className="h-5 w-5 text-accent" />
                      ) : (
                        <XCircle className="h-5 w-5 text-destructive" />
                      )}
                      <span className="font-medium">{result.domain}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {result.available ? (
                        <>
                          <span className="text-sm text-muted-foreground">${result.price}/year</span>
                          {selectedDomain === result.domain && (
                            <Check className="h-4 w-4 text-primary" />
                          )}
                        </>
                      ) : (
                        <Badge variant="secondary">Taken</Badge>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {selectedDomain && (
              <div className="pt-4 border-t">
                <Button 
                  onClick={() => setStep("layout")} 
                  className="w-full"
                  data-testid="button-next-layout"
                >
                  Continue with {selectedDomain}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {step === "layout" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layout className="h-5 w-5 text-primary" />
              Choose Your Layout
            </CardTitle>
            <CardDescription>
              Select a page structure for your e-commerce store.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-3 gap-4">
              {layouts.map(layout => (
                <button
                  key={layout.id}
                  onClick={() => setSelectedLayout(layout.id)}
                  className={`p-4 border rounded-lg text-left transition-colors ${
                    selectedLayout === layout.id
                      ? "border-primary bg-primary/10"
                      : "hover-elevate"
                  }`}
                  data-testid={`layout-option-${layout.id}`}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-muted rounded-lg">
                      {layout.icon}
                    </div>
                    {selectedLayout === layout.id && (
                      <Check className="h-4 w-4 text-primary ml-auto" />
                    )}
                  </div>
                  <h4 className="font-medium mb-1">{layout.name}</h4>
                  <p className="text-sm text-muted-foreground">{layout.description}</p>
                  
                  <div className="mt-4 p-3 bg-muted rounded-lg">
                    <div className="text-xs text-muted-foreground mb-2">Preview</div>
                    {layout.id === "grid" && (
                      <div className="grid grid-cols-3 gap-1">
                        {[...Array(6)].map((_, i) => (
                          <div key={i} className="aspect-square bg-background rounded" />
                        ))}
                      </div>
                    )}
                    {layout.id === "list" && (
                      <div className="space-y-1">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="flex gap-1 h-4">
                            <div className="w-4 bg-background rounded" />
                            <div className="flex-1 bg-background rounded" />
                          </div>
                        ))}
                      </div>
                    )}
                    {layout.id === "sidebar" && (
                      <div className="flex gap-1 h-12">
                        <div className="w-1/4 bg-background rounded" />
                        <div className="flex-1 grid grid-cols-2 gap-1">
                          {[...Array(4)].map((_, i) => (
                            <div key={i} className="bg-background rounded" />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("domain")} data-testid="button-back-domain">
                Back
              </Button>
              <Button 
                onClick={() => setStep("theme")} 
                className="flex-1"
                disabled={!selectedLayout}
                data-testid="button-next-theme"
              >
                Continue to Theme Selection
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "theme" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-primary" />
              Select Your Theme
            </CardTitle>
            <CardDescription>
              Choose colors and typography for your store.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-3 gap-4">
              {themes.map(theme => (
                <button
                  key={theme.id}
                  onClick={() => setSelectedTheme(theme.id)}
                  className={`p-4 border rounded-lg text-left transition-colors ${
                    selectedTheme === theme.id
                      ? "border-primary bg-primary/10"
                      : "hover-elevate"
                  }`}
                  data-testid={`theme-option-${theme.id}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex gap-2">
                      <div 
                        className="w-6 h-6 rounded-full" 
                        style={{ backgroundColor: theme.primaryColor }}
                      />
                      <div 
                        className="w-6 h-6 rounded-full" 
                        style={{ backgroundColor: theme.secondaryColor }}
                      />
                    </div>
                    {selectedTheme === theme.id && (
                      <Check className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <h4 className="font-medium mb-1">{theme.name}</h4>
                  <p className="text-sm text-muted-foreground">Font: {theme.font}</p>
                  
                  <div 
                    className="mt-4 p-3 rounded-lg"
                    style={{ backgroundColor: `${theme.primaryColor}10` }}
                  >
                    <div 
                      className={`text-sm font-medium mb-1 ${theme.fontClass}`}
                      style={{ color: theme.primaryColor }}
                    >
                      Sample Heading
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Preview of your store style
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("layout")} data-testid="button-back-layout">
                Back
              </Button>
              <Button 
                onClick={() => setStep("generate")} 
                className="flex-1"
                disabled={!selectedTheme}
                data-testid="button-next-generate"
              >
                Review & Generate
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "generate" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Rocket className="h-5 w-5 text-primary" />
              Generate Your Store
            </CardTitle>
            <CardDescription>
              Review your selections and generate your e-commerce website.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Domain</span>
                </div>
                <p className="text-lg font-semibold">{selectedDomain}</p>
              </div>
              
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Layout className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Layout</span>
                </div>
                <p className="text-lg font-semibold capitalize">
                  {layouts.find(l => l.id === selectedLayout)?.name}
                </p>
              </div>
              
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Palette className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Theme</span>
                </div>
                <div className="flex items-center gap-2">
                  {currentTheme && (
                    <>
                      <div 
                        className="w-4 h-4 rounded-full" 
                        style={{ backgroundColor: currentTheme.primaryColor }}
                      />
                      <p className="text-lg font-semibold">{currentTheme.name}</p>
                    </>
                  )}
                </div>
              </div>
            </div>

            {currentTheme && selectedLayout && (
              <div className="border rounded-lg p-6">
                <h4 className="text-sm font-medium mb-4 text-muted-foreground">Live Preview</h4>
                <div 
                  className="rounded-lg p-4"
                  style={{ backgroundColor: `${currentTheme.primaryColor}10` }}
                >
                  <div 
                    className="h-8 rounded mb-4 flex items-center px-4"
                    style={{ backgroundColor: currentTheme.primaryColor }}
                  >
                    <ShoppingBag className="h-4 w-4 text-white" />
                    <span className="ml-2 text-white text-sm font-medium">
                      {selectedDomain?.split('.')[0]}
                    </span>
                  </div>
                  
                  <div className={`${selectedLayout === "sidebar" ? "flex gap-4" : ""}`}>
                    {selectedLayout === "sidebar" && (
                      <div className="w-24 space-y-2">
                        {["Category 1", "Category 2", "Category 3"].map((cat, i) => (
                          <div 
                            key={i}
                            className="text-xs p-2 rounded"
                            style={{ 
                              backgroundColor: i === 0 ? `${currentTheme.secondaryColor}20` : "transparent",
                              color: currentTheme.primaryColor 
                            }}
                          >
                            {cat}
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div className={`flex-1 grid gap-2 ${
                      selectedLayout === "list" ? "grid-cols-1" : "grid-cols-3"
                    }`}>
                      {[...Array(selectedLayout === "list" ? 3 : 6)].map((_, i) => (
                        <div 
                          key={i} 
                          className={`bg-white dark:bg-gray-800 rounded shadow-sm ${
                            selectedLayout === "list" ? "flex gap-3 p-2" : "p-2"
                          }`}
                        >
                          <div 
                            className={`bg-gray-100 dark:bg-gray-700 rounded ${
                              selectedLayout === "list" ? "w-12 h-12" : "aspect-square mb-2"
                            }`}
                          />
                          <div className={selectedLayout === "list" ? "flex-1" : ""}>
                            <div className="h-2 bg-gray-200 dark:bg-gray-600 rounded w-3/4 mb-1" />
                            <div 
                              className="h-2 rounded w-1/2"
                              style={{ backgroundColor: `${currentTheme.primaryColor}40` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {isGenerating && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Generating your website...</span>
                  <span>{generationProgress}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-500"
                    style={{ width: `${generationProgress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {generationProgress < 20 && "Initializing..."}
                  {generationProgress >= 20 && generationProgress < 40 && "Setting up domain..."}
                  {generationProgress >= 40 && generationProgress < 60 && "Creating pages..."}
                  {generationProgress >= 60 && generationProgress < 80 && "Applying theme..."}
                  {generationProgress >= 80 && generationProgress < 100 && "Finalizing..."}
                  {generationProgress === 100 && "Complete!"}
                </p>
              </div>
            )}

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("theme")} disabled={isGenerating} data-testid="button-back-theme">
                Back
              </Button>
              <Button 
                onClick={handleGenerate} 
                className="flex-1"
                disabled={isGenerating}
                data-testid="button-generate"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Rocket className="h-4 w-4 mr-2" />
                    Generate Website
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
