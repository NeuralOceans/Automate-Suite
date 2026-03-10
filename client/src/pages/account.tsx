import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { 
  User, 
  Mail, 
  Calendar, 
  CreditCard, 
  Package, 
  Settings,
  LogOut,
  ExternalLink,
  Check
} from "lucide-react";
import { productsData, formatPrice } from "@/lib/products-data";
import type { Subscription, SupportCase } from "@shared/schema";

export default function AccountPage() {
  const { user, logout, isLoading: authLoading } = useAuth();

  const { data: subscriptions, isLoading: subsLoading } = useQuery<Subscription[]>({
    queryKey: ["/api/subscriptions"],
  });

  const { data: supportCases, isLoading: casesLoading } = useQuery<SupportCase[]>({
    queryKey: ["/api/support-cases"],
  });

  const activeSubscriptions = subscriptions?.filter(s => s.status === "active") || [];
  const openCases = supportCases?.filter(c => c.status === "open") || [];

  const totalMonthly = activeSubscriptions.reduce((sum, sub) => {
    const product = productsData.find(p => p.id === sub.productId || p.slug === sub.productId);
    const pricing = product?.pricing.find(p => p.tier === sub.tier);
    return sum + (pricing?.monthlyFee || 0);
  }, 0);

  if (authLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="account-page">
      <div>
        <h1 className="text-2xl font-bold mb-2">Account</h1>
        <p className="text-muted-foreground">
          Manage your profile, subscriptions, and settings.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={user?.profileImageUrl || undefined} alt={user?.firstName || "User"} />
                  <AvatarFallback className="text-lg">
                    {user?.firstName?.[0] || user?.email?.[0] || "U"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-semibold">
                    {user?.firstName} {user?.lastName}
                  </h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    {user?.email || "No email provided"}
                  </p>
                </div>
              </div>
              <Separator />
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Member Since</p>
                    <p className="font-medium">
                      {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <Package className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Active Products</p>
                    <p className="font-medium">{activeSubscriptions.length}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Active Subscriptions
              </CardTitle>
              <CardDescription>
                Your current product subscriptions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {subsLoading ? (
                <div className="space-y-4">
                  {[...Array(2)].map((_, i) => (
                    <Skeleton key={i} className="h-20" />
                  ))}
                </div>
              ) : activeSubscriptions.length > 0 ? (
                <div className="space-y-4">
                  {activeSubscriptions.map((sub) => {
                    const product = productsData.find(p => p.slug === (sub as any).productSlug);
                    const pricing = product?.pricing.find(p => p.tier === sub.tier);
                    const Icon = product?.icon;

                    return (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                        data-testid={`subscription-${sub.id}`}
                      >
                        <div className="flex items-center gap-3">
                          {Icon && (
                            <div className={`p-2 rounded-lg ${product?.color} text-white`}>
                              <Icon className="h-5 w-5" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{product?.name || "Unknown Product"}</p>
                            <p className="text-sm text-muted-foreground capitalize">
                              {sub.tier} Plan
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">
                            {formatPrice(pricing?.monthlyFee || 0)}/mo
                          </p>
                          <Badge variant="secondary" className="text-xs">
                            <Check className="h-3 w-3 mr-1" />
                            Active
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                  <Separator />
                  <div className="flex items-center justify-between pt-2">
                    <p className="font-medium">Total Monthly</p>
                    <p className="text-xl font-bold text-primary">
                      {formatPrice(totalMonthly)}/mo
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No active subscriptions</p>
                  <Button variant="link" className="mt-2">
                    Browse Products
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Support Cases</CardTitle>
              <CardDescription>
                Your recent support requests
              </CardDescription>
            </CardHeader>
            <CardContent>
              {casesLoading ? (
                <Skeleton className="h-20" />
              ) : openCases.length > 0 ? (
                <div className="space-y-3">
                  {openCases.slice(0, 3).map((caseItem) => (
                    <div
                      key={caseItem.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{caseItem.subject}</p>
                        <p className="text-sm text-muted-foreground">
                          {caseItem.createdAt ? new Date(caseItem.createdAt).toLocaleDateString() : ""}
                        </p>
                      </div>
                      <Badge variant={caseItem.status === "open" ? "default" : "secondary"}>
                        {caseItem.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-4">
                  No open support cases
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start">
                <CreditCard className="h-4 w-4 mr-2" />
                Billing Settings
                <ExternalLink className="h-3 w-3 ml-auto" />
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <Package className="h-4 w-4 mr-2" />
                Manage Subscriptions
              </Button>
              <Separator />
              <Button
                variant="outline"
                className="w-full justify-start text-destructive hover:text-destructive"
                onClick={() => logout()}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Need Help?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Use our AI chatbot to get instant help or create a support case.
              </p>
              <Button className="w-full" variant="secondary">
                Open Support Chat
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
