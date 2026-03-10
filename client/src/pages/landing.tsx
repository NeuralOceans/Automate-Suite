import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowRight, 
  Check, 
  FileText, 
  Share2, 
  ShoppingCart, 
  Users, 
  MessageSquare, 
  Bot,
  Sparkles,
  Zap,
  Shield,
  Clock
} from "lucide-react";
import { productsData, formatPrice } from "@/lib/products-data";

const features = [
  {
    icon: Zap,
    title: "AI-Powered Automation",
    description: "Leverage cutting-edge AI to automate repetitive tasks and scale your business operations."
  },
  {
    icon: Shield,
    title: "Enterprise Security",
    description: "Bank-grade encryption and compliance standards to keep your data secure and private."
  },
  {
    icon: Clock,
    title: "24/7 Support",
    description: "Round-the-clock dedicated support team to help you maximize your automation potential."
  }
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-lg bg-background/80 border-b">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary rounded-lg">
              <Bot className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-lg">Agentive</span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#products" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="link-products">
              Products
            </a>
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="link-features">
              Features
            </a>
            <a href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="link-pricing">
              Pricing
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <a href="/api/login">
              <Button variant="ghost" data-testid="button-login">
                Log In
              </Button>
            </a>
            <a href="/api/login">
              <Button data-testid="button-get-started">
                Get Started
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="pt-32 pb-20 px-6">
          <div className="container mx-auto max-w-6xl">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-8">
                <Badge variant="secondary" className="text-sm px-4 py-1.5">
                  <Sparkles className="h-3.5 w-3.5 mr-2" />
                  Powered by Advanced AI
                </Badge>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
                  Automate Your Business with{" "}
                  <span className="text-primary">AI Agents</span>
                </h1>
                <p className="text-lg text-muted-foreground max-w-lg">
                  6 powerful AI automation products to handle content creation, social media, 
                  e-commerce, lead generation, reviews, and customer support - all in one platform.
                </p>
                <div className="flex flex-wrap gap-4">
                  <a href="/api/login">
                    <Button size="lg" className="text-base" data-testid="button-hero-start">
                      Start Free Trial
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </Button>
                  </a>
                  <a href="#products">
                    <Button size="lg" variant="outline" className="text-base" data-testid="button-view-products">
                      View Products
                    </Button>
                  </a>
                </div>
                <div className="flex items-center gap-6 text-sm text-muted-foreground">
                  <span className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-accent" />
                    Free trial available
                  </span>
                  <span className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-accent" />
                    No credit card required
                  </span>
                </div>
              </div>
              <div className="relative lg:pl-8">
                <div className="grid grid-cols-2 gap-4">
                  {productsData.slice(0, 4).map((product, index) => {
                    const Icon = product.icon;
                    return (
                      <div
                        key={product.id}
                        className={`p-4 rounded-xl bg-card border transition-all duration-500 hover:border-primary/30 ${
                          index === 0 ? 'col-span-2' : ''
                        }`}
                        style={{ animationDelay: `${index * 100}ms` }}
                      >
                        <div className={`p-2 rounded-lg ${product.color} text-white inline-flex mb-3`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="font-medium text-sm">{product.name}</h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          From {formatPrice(Math.min(...product.pricing.map(p => p.monthlyFee)))}/mo
                        </p>
                      </div>
                    );
                  })}
                </div>
                <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
              </div>
            </div>
          </div>
        </section>

        <section id="products" className="py-20 px-6 bg-muted/30">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4">Our Products</Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                6 AI Automation Products
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Each product is designed to handle a specific aspect of your business automation,
                from content creation to customer support.
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {productsData.map((product) => {
                const Icon = product.icon;
                const lowestPrice = Math.min(...product.pricing.map(p => p.monthlyFee));
                return (
                  <Card 
                    key={product.id}
                    className="group hover:border-primary/30 transition-all duration-300"
                    data-testid={`card-landing-${product.slug}`}
                  >
                    <CardHeader>
                      <div className={`p-3 rounded-lg ${product.color} text-white inline-flex mb-3 w-fit`}>
                        <Icon className="h-6 w-6" />
                      </div>
                      <CardTitle className="text-lg">{product.name}</CardTitle>
                      <CardDescription>{product.shortDescription}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2 mb-4">
                        {product.features.slice(0, 3).map((feature, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Check className="h-4 w-4 text-accent shrink-0" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                          From <span className="text-primary">{formatPrice(lowestPrice)}/mo</span>
                        </span>
                        <a href="/api/login">
                          <Button size="sm" variant="ghost" className="group/btn">
                            Learn More
                            <ArrowRight className="h-4 w-4 ml-1 transition-transform group-hover/btn:translate-x-1" />
                          </Button>
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section id="features" className="py-20 px-6">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4">Why AutomateAI</Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Built for Scale
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Our platform is designed to grow with your business, providing enterprise-grade
                automation at every step.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div key={index} className="text-center p-6">
                    <div className="p-4 rounded-full bg-primary/10 inline-flex mb-4">
                      <Icon className="h-8 w-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="pricing" className="py-20 px-6 bg-muted/30">
          <div className="container mx-auto max-w-4xl text-center">
            <Badge variant="outline" className="mb-4">Pricing</Badge>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Flexible Plans for Every Business
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-8">
              Each product has its own pricing tiers - Basic, Growth, and Enterprise.
              Choose the level that fits your needs and scale as you grow.
            </p>
            <a href="/api/login">
              <Button size="lg" data-testid="button-pricing-start">
                Get Started Today
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t py-12 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary rounded-lg">
                <Bot className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-semibold">Agentive</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} Agentive. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
