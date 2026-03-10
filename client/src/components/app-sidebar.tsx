import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useOrg } from "@/hooks/use-org";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LayoutDashboard,
  FileText,
  Share2,
  ShoppingCart,
  Users,
  MessageSquare,
  Bot,
  Settings,
  LogOut,
  User,
  ChevronUp,
  CreditCard,
  HelpCircle,
  Globe,
  ShieldCheck,
  UserCheck,
  BarChart3,
  Calendar,
  CalendarDays,
  Mail,
  Star,
  Building2,
  ChevronsUpDown,
  Plus,
  Check,
  Zap,
  Paintbrush,
  Link2,
} from "lucide-react";
import { productsData } from "@/lib/products-data";
import { useQuery } from "@tanstack/react-query";

const mainNavItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Website Builder", url: "/website-builder", icon: Globe },
  { title: "Content Calendar", url: "/content-calendar", icon: CalendarDays },
  { title: "Leads", url: "/leads", icon: UserCheck },
  { title: "Analytics", url: "/analytics", icon: BarChart3 },
  { title: "Appointments", url: "/appointments", icon: Calendar },
  { title: "Email Marketing", url: "/email-marketing", icon: Mail },
  { title: "Reviews", url: "/reviews", icon: Star },
  { title: "Custom Domains", url: "/custom-domains", icon: Link2 },
  { title: "Branding", url: "/branding", icon: Paintbrush },
  { title: "Usage & Limits", url: "/usage", icon: Zap },
];

const productIcons: Record<string, typeof FileText> = {
  "content-creation": FileText,
  "social-media": Share2,
  "ecommerce-marketplace": ShoppingCart,
  "lead-generator": Users,
  "review-automation": MessageSquare,
  "support-chatbot": Bot,
};

export function AppSidebar() {
  const [location, navigate] = useLocation();
  const { user, logout } = useAuth();
  const { orgs, currentOrg, switchOrg } = useOrg();

  const { data: adminStatus } = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/status"],
  });

  return (
    <Sidebar>
      <SidebarHeader className="p-4 space-y-3">
        <Link href="/dashboard">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-sidebar-primary rounded-lg">
              <Bot className="h-5 w-5 text-sidebar-primary-foreground" />
            </div>
            <div>
              <span className="font-semibold text-sidebar-foreground">Agentive</span>
              <p className="text-xs text-sidebar-foreground/70">Business Automation</p>
            </div>
          </div>
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex items-center gap-2 w-full p-2 rounded-md hover-elevate text-left"
              data-testid="button-org-switcher"
            >
              <Building2 className="h-4 w-4 shrink-0 text-sidebar-foreground/70" />
              <span className="flex-1 text-sm font-medium text-sidebar-foreground truncate">
                {currentOrg?.name || "Select Organization"}
              </span>
              <ChevronsUpDown className="h-3 w-3 shrink-0 text-sidebar-foreground/70" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel>Organizations</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {orgs.map((org) => (
              <DropdownMenuItem
                key={org.id}
                onClick={() => switchOrg(org.id)}
                data-testid={`org-switch-${org.slug}`}
              >
                <Building2 className="h-4 w-4 mr-2" />
                <span className="flex-1 truncate">{org.name}</span>
                {currentOrg?.id === org.id && <Check className="h-4 w-4 ml-2" />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => navigate("/org/new")}
              data-testid="button-create-org"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Organization
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/70">Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = location === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild data-active={isActive}>
                      <Link href={item.url} data-testid={`nav-${item.title.toLowerCase()}`}>
                        <Icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/70">Products</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {productsData.map((product) => {
                const Icon = productIcons[product.type] || FileText;
                const isActive = location === `/products/${product.slug}`;
                return (
                  <SidebarMenuItem key={product.id}>
                    <SidebarMenuButton asChild data-active={isActive}>
                      <Link 
                        href={`/products/${product.slug}`}
                        data-testid={`nav-product-${product.slug}`}
                      >
                        <Icon className="h-4 w-4" />
                        <span className="truncate">{product.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/70">Organization</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild data-active={location === "/org/settings"}>
                  <Link href="/org/settings" data-testid="nav-org-settings">
                    <Settings className="h-4 w-4" />
                    <span>Organization Settings</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/70">Support</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild data-active={location === "/support"}>
                  <Link href="/support" data-testid="nav-support">
                    <HelpCircle className="h-4 w-4" />
                    <span>Help Center</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {adminStatus?.isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-sidebar-foreground/70">Administration</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild data-active={location === "/admin"}>
                    <Link href="/admin" data-testid="nav-admin">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Admin Dashboard</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button 
              className="flex items-center gap-3 w-full p-2 rounded-lg hover:bg-sidebar-accent transition-colors"
              data-testid="button-user-menu"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src={user?.profileImageUrl || undefined} alt={user?.firstName || "User"} />
                <AvatarFallback className="text-xs bg-sidebar-accent text-sidebar-accent-foreground">
                  {user?.firstName?.[0] || user?.email?.[0] || "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left overflow-hidden">
                <p className="text-sm font-medium text-sidebar-foreground truncate">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-sidebar-foreground/70 truncate">
                  {user?.email}
                </p>
              </div>
              <ChevronUp className="h-4 w-4 text-sidebar-foreground/70" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <Link href="/account">
              <DropdownMenuItem data-testid="menu-account">
                <User className="h-4 w-4 mr-2" />
                Account Settings
              </DropdownMenuItem>
            </Link>
            <DropdownMenuItem data-testid="menu-billing">
              <CreditCard className="h-4 w-4 mr-2" />
              Billing
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => logout()}
              className="text-destructive focus:text-destructive"
              data-testid="menu-logout"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
