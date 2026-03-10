import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationBell } from "@/components/notification-bell";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ChatbotWidget } from "@/components/chatbot-widget";
import { useAuth } from "@/hooks/use-auth";
import { OrgProvider } from "@/hooks/use-org";
import { Skeleton } from "@/components/ui/skeleton";
import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import ProductDetail from "@/pages/product-detail";
import AccountPage from "@/pages/account";
import SupportPage from "@/pages/support";
import WebsiteBuilderPage from "@/pages/website-builder";
import WebsiteBuilderEditor from "@/pages/website-builder-editor";
import AdminDashboard from "@/pages/admin";
import LeadsPage from "@/pages/leads";
import AnalyticsPage from "@/pages/analytics";
import AppointmentsPage from "@/pages/appointments";
import EmailMarketingPage from "@/pages/email-marketing";
import ReviewsPage from "@/pages/reviews";
import CustomDomainsPage from "@/pages/custom-domains";
import CreateOrganizationPage from "@/pages/org-new";
import OrgSettingsPage from "@/pages/org-settings";
import BrandingPage from "@/pages/branding";
import ContentCalendarPage from "@/pages/content-calendar";
import UsagePage from "@/pages/usage";

function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between gap-4 p-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-2">
              <NotificationBell />
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 overflow-auto overscroll-contain">
            {children}
          </main>
        </div>
        <ChatbotWidget />
      </div>
    </SidebarProvider>
  );
}

function AuthenticatedRouter() {
  return (
    <AuthenticatedLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/products/:slug" component={ProductDetail} />
        <Route path="/website-builder" component={WebsiteBuilderPage} />
        <Route path="/website-builder/:id" component={WebsiteBuilderEditor} />
        <Route path="/leads" component={LeadsPage} />
        <Route path="/analytics" component={AnalyticsPage} />
        <Route path="/appointments" component={AppointmentsPage} />
        <Route path="/email-marketing" component={EmailMarketingPage} />
        <Route path="/reviews" component={ReviewsPage} />
        <Route path="/content-calendar" component={ContentCalendarPage} />
        <Route path="/custom-domains" component={CustomDomainsPage} />
        <Route path="/usage" component={UsagePage} />
        <Route path="/org/new" component={CreateOrganizationPage} />
        <Route path="/org/settings" component={OrgSettingsPage} />
        <Route path="/branding" component={BrandingPage} />
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/account" component={AccountPage} />
        <Route path="/support" component={SupportPage} />
        <Route component={NotFound} />
      </Switch>
    </AuthenticatedLayout>
  );
}

function AppRouter() {
  const { user, isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="space-y-4 text-center">
          <Skeleton className="h-12 w-12 rounded-full mx-auto" />
          <Skeleton className="h-4 w-32 mx-auto" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  return <AuthenticatedRouter />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="agentive-theme">
        <TooltipProvider>
          <OrgProvider>
            <Toaster />
            <AppRouter />
          </OrgProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
