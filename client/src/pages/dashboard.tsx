import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/product-card";
import { productsData } from "@/lib/products-data";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, TrendingUp, Zap, Clock, FileDown, Presentation } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Subscription } from "@shared/schema";

export default function Dashboard() {
  const { data: subscriptions, isLoading } = useQuery<Subscription[]>({
    queryKey: ["/api/subscriptions"],
  });

  const subscribedProducts = new Map<string, string>();
  subscriptions?.forEach(sub => {
    if (sub.status === "active") {
      subscribedProducts.set(sub.productId, sub.tier);
    }
  });

  const stats = [
    { label: "Active Products", value: subscribedProducts.size, icon: Zap, color: "text-primary" },
    { label: "This Month's Tasks", value: "148", icon: Activity, color: "text-accent" },
    { label: "Time Saved", value: "24h", icon: Clock, color: "text-secondary" },
    { label: "Efficiency Boost", value: "+32%", icon: TrendingUp, color: "text-accent" },
  ];

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8" data-testid="dashboard-page">
      <div>
        <h1 className="text-2xl font-bold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back! Manage your AI automation products from here.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index} data-testid={`stat-${stat.label.toLowerCase().replace(/\s/g, '-')}`}>
              <CardContent className="p-4 flex items-center gap-4">
                <div className={`p-3 rounded-lg bg-muted ${stat.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold">Your Automation Products</h2>
            <p className="text-sm text-muted-foreground">
              Click on any product to access its features
            </p>
          </div>
          {subscribedProducts.size > 0 && (
            <Badge variant="secondary" className="text-sm">
              {subscribedProducts.size} Active Subscription{subscribedProducts.size !== 1 ? 's' : ''}
            </Badge>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {productsData.map((product) => {
            const subscription = subscriptions?.find(
              s => (s as any).productSlug === product.slug && s.status === "active"
            );
            const isSubscribed = !!subscription;
            const tier = subscription?.tier;
            
            return (
              <ProductCard 
                key={product.id}
                product={product}
                isSubscribed={isSubscribed}
                subscriptionTier={tier}
              />
            );
          })}
        </div>
      </div>

      <Card data-testid="investor-deck-card">
        <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-muted text-primary">
              <Presentation className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold">Investor Briefing Deck</p>
              <p className="text-sm text-muted-foreground">
                3-page professional overview of the platform, features, and roadmap
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              data-testid="button-view-deck"
              onClick={() => window.open("/api/investor-deck/investor-deck.html", "_blank")}
            >
              <Presentation className="h-4 w-4 mr-1" />
              View
            </Button>
            <Button
              size="sm"
              data-testid="button-download-deck"
              onClick={() => {
                const a = document.createElement("a");
                a.href = "/api/investor-deck/Agentive-Investor-Deck.pdf";
                a.download = "Agentive-Investor-Deck.pdf";
                a.click();
              }}
            >
              <FileDown className="h-4 w-4 mr-1" />
              Download PDF
            </Button>
          </div>
        </CardContent>
      </Card>

      {subscribedProducts.size === 0 && (
        <Card className="border-dashed">
          <CardHeader className="text-center">
            <CardTitle>No Active Subscriptions</CardTitle>
            <CardDescription>
              Subscribe to any of our automation products to get started. 
              Click on a product above to view pricing and subscribe.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
