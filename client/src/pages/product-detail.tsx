import { useParams, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { PricingTierCard } from "@/components/pricing-tier-card";
import { getProductBySlug, formatPrice } from "@/lib/products-data";
import { ArrowLeft, Check, Play, Loader2, Sparkles, History, Settings, Wand2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
import type { Subscription, AutomationResult } from "@shared/schema";
import {
  SocialMediaWizard,
  EcommerceWizard,
  ContentCreationWizard,
  LeadGeneratorWizard,
  ReviewAutomationWizard,
  SupportChatbotWizard,
} from "@/components/wizards";

export default function ProductDetail() {
  const params = useParams();
  const slug = params.slug as string;
  const product = getProductBySlug(slug);
  const { toast } = useToast();
  const [inputText, setInputText] = useState("");

  const { data: subscriptions, isLoading: subsLoading } = useQuery<Subscription[]>({
    queryKey: ["/api/subscriptions"],
  });

  const { data: results, isLoading: resultsLoading } = useQuery<AutomationResult[]>({
    queryKey: ["/api/automation-results", slug],
  });

  const currentSubscription = subscriptions?.find(
    s => (s as any).productSlug === slug && s.status === "active"
  );

  const subscribeMutation = useMutation({
    mutationFn: async (tier: string) => {
      return await apiRequest("POST", "/api/subscriptions", {
        productId: slug, // Always use slug for consistency
        tier,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subscriptions"] });
      toast({
        title: "Subscription Started",
        description: "You now have access to this product!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to subscribe",
        variant: "destructive",
      });
    },
  });

  const runAutomationMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/products/${slug}/run`, {
        input: { text: inputText },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/automation-results", slug] });
      setInputText("");
      toast({
        title: "Automation Started",
        description: "Your request is being processed.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to run automation",
        variant: "destructive",
      });
    },
  });

  if (!product) {
    return (
      <div className="p-6 text-center">
        <h1 className="text-2xl font-bold mb-4">Product Not Found</h1>
        <Link href="/dashboard">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  const Icon = product.icon;

  return (
    <div className="p-6 space-y-6" data-testid={`product-page-${slug}`}>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <div className={`p-2 rounded-lg ${product.color} text-white`}>
              <Icon className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold">{product.name}</h1>
            {currentSubscription && (
              <Badge className="bg-accent text-accent-foreground capitalize">
                {currentSubscription.tier} Plan
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground">{product.description}</p>
        </div>
      </div>

      {currentSubscription ? (
        <Tabs defaultValue="wizard" className="space-y-6">
          <TabsList>
            <TabsTrigger value="wizard" data-testid="tab-wizard">
              <Wand2 className="h-4 w-4 mr-2" />
              Get Started
            </TabsTrigger>
            <TabsTrigger value="automation" data-testid="tab-automation">
              <Play className="h-4 w-4 mr-2" />
              Quick Run
            </TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-history">
              <History className="h-4 w-4 mr-2" />
              History
            </TabsTrigger>
            <TabsTrigger value="settings" data-testid="tab-settings">
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="wizard" className="space-y-6">
            {slug === "content-creation" && <ContentCreationWizard />}
            {slug === "social-media" && <SocialMediaWizard />}
            {slug === "ecommerce-marketplace" && <EcommerceWizard />}
            {slug === "lead-generator" && <LeadGeneratorWizard />}
            {slug === "review-automation" && <ReviewAutomationWizard />}
            {slug === "support-chatbot" && <SupportChatbotWizard />}
          </TabsContent>

          <TabsContent value="automation" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Run {product.name}
                </CardTitle>
                <CardDescription>
                  Enter your request below and our AI agents will process it for you.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder={`Describe what you need from ${product.name}...`}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  rows={4}
                  data-testid="input-automation-request"
                />
                <Button
                  onClick={() => runAutomationMutation.mutate()}
                  disabled={!inputText.trim() || runAutomationMutation.isPending}
                  className="w-full sm:w-auto"
                  data-testid="button-run-automation"
                >
                  {runAutomationMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      Run Automation
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {results && results.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Latest Result</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {results.slice(0, 1).map((result) => (
                      <div key={result.id} className="p-4 bg-muted rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant={result.status === "completed" ? "default" : "secondary"}>
                            {result.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {result.createdAt ? new Date(result.createdAt).toLocaleString() : ""}
                          </span>
                        </div>
                        {result.output && (
                          <pre className="text-sm whitespace-pre-wrap">
                            {JSON.stringify(result.output, null, 2)}
                          </pre>
                        )}
                        {result.suggestions && result.suggestions.length > 0 && (
                          <div className="mt-4 pt-4 border-t">
                            <p className="text-sm font-medium mb-2">AI Suggestions:</p>
                            <ul className="space-y-1">
                              {result.suggestions.map((suggestion, i) => (
                                <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                                  <Check className="h-4 w-4 text-accent mt-0.5 shrink-0" />
                                  {suggestion}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Automation History</CardTitle>
                <CardDescription>
                  View your past automation runs and their results.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {resultsLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-20" />
                    ))}
                  </div>
                ) : results && results.length > 0 ? (
                  <div className="space-y-4">
                    {results.map((result) => (
                      <div key={result.id} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant={result.status === "completed" ? "default" : "secondary"}>
                            {result.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {result.createdAt ? new Date(result.createdAt).toLocaleString() : ""}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {result.input ? JSON.stringify(result.input) : "No input"}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    No automation history yet. Run your first automation above!
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Subscription Settings</CardTitle>
                <CardDescription>
                  Manage your {product.name} subscription.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div>
                    <p className="font-medium">Current Plan</p>
                    <p className="text-sm text-muted-foreground capitalize">{currentSubscription.tier}</p>
                  </div>
                  <Badge className="bg-accent text-accent-foreground">Active</Badge>
                </div>
                <Button variant="outline" className="w-full">
                  Upgrade Plan
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      ) : (
        <div className="space-y-6">
          <div className="text-center py-8">
            <h2 className="text-xl font-semibold mb-2">Choose Your Plan</h2>
            <p className="text-muted-foreground">
              Subscribe to access {product.name} and start automating.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            {product.pricing.map((tier, index) => (
              <PricingTierCard
                key={tier.tier}
                tier={tier.tier}
                tierName={tier.tierName}
                setupFee={tier.setupFee}
                monthlyFee={tier.monthlyFee}
                deliverables={tier.deliverables}
                isPopular={index === 1}
                onSelect={() => subscribeMutation.mutate(tier.tier)}
                isLoading={subscribeMutation.isPending}
              />
            ))}
          </div>

          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Product Features</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="grid sm:grid-cols-2 gap-3">
                {product.features.map((feature, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-accent shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
