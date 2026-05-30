import { Link, useLocation } from "wouter";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard, Package, ShoppingCart, BarChart3, Users, Settings,
  PackageOpen, LogOut, UserCircle, AlertTriangle, Receipt, Building2,
  ClipboardList, Clock, Activity, TrendingDown,
} from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation as useWouterLocation } from "wouter";
import { api } from "@shared/routes";
import { Badge } from "@/components/ui/badge";
import { useDashboardStats } from "@/hooks/use-dashboard";

const coreItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard, key: "dashboard" },
  { title: "Inventory", url: "/inventory", icon: Package, key: "inventory" },
  { title: "Sales", url: "/sales", icon: ShoppingCart, key: "sales" },
  { title: "Customers", url: "/customers", icon: UserCircle, key: "customers" },
  { title: "Reports", url: "/reports", icon: BarChart3, key: "reports" },
];

const adminItems = [
  { title: "Expenses", url: "/expenses", icon: TrendingDown, key: "expenses" },
  { title: "Suppliers", url: "/suppliers", icon: Building2, key: "suppliers" },
  { title: "Purchase Orders", url: "/purchase-orders", icon: ClipboardList, key: "purchase-orders" },
  { title: "Shifts", url: "/shifts", icon: Clock, key: "shifts" },
  { title: "Audit Log", url: "/audit-log", icon: Activity, key: "audit-log" },
  { title: "Team", url: "/team", icon: Users, key: "team" },
  { title: "Settings", url: "/settings", icon: Settings, key: "settings" },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { user } = useUser();
  const qc = useQueryClient();
  const [, setLocation] = useWouterLocation();
  const { data: stats } = useDashboardStats();
  const lowStockCount = stats?.lowStockCount || 0;

  const isAdmin = user?.role === "admin";
  const permissions = user?.permissions ?? ["dashboard", "sales", "inventory", "customers"];

  const visibleCoreItems = isAdmin
    ? coreItems
    : coreItems.filter(item => permissions.includes(item.key));

  const handleLogout = async () => {
    await fetch(api.auth.logout.path, { method: "POST", credentials: "include" });
    qc.setQueryData([api.auth.me.path], null);
    qc.clear();
    setLocation("/login");
  };

  const NavItem = ({ item }: { item: typeof coreItems[0] }) => {
    const isActive = location === item.url || (item.url !== "/" && location.startsWith(item.url));
    return (
      <SidebarMenuItem>
        <SidebarMenuButton asChild isActive={isActive}
          className={`mb-0.5 rounded-lg h-9 ${isActive ? "bg-primary text-primary-foreground font-medium" : "text-sidebar-foreground"}`}>
          <Link href={item.url} className="flex items-center gap-3 px-3">
            <item.icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-primary-foreground" : "text-muted-foreground"}`} />
            <span className="flex-1 text-sm">{item.title}</span>
            {item.url === "/inventory" && lowStockCount > 0 && (
              <Badge className={`text-[10px] h-5 px-1.5 ${isActive ? "bg-white/20 text-white" : "bg-amber-500/15 text-amber-600 border-amber-200"}`} variant="outline">
                {lowStockCount}
              </Badge>
            )}
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return (
    <Sidebar className="border-r border-border/50">
      <SidebarHeader className="h-14 flex items-center px-5 border-b border-border/50">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-lg text-primary">
          <div className="bg-primary/10 p-1.5 rounded-lg">
            <PackageOpen className="w-5 h-5 text-primary" />
          </div>
          Hora
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-3">
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 px-3">Main</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleCoreItems.map(item => <NavItem key={item.url} item={item} />)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {isAdmin && (
          <SidebarGroup className="mt-4">
            <SidebarGroupLabel className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 px-3">Operations</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map(item => <NavItem key={item.url} item={item} />)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {lowStockCount > 0 && (
          <div className="mt-4 mx-1 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <div>
                <p className="text-xs font-semibold">{lowStockCount} item{lowStockCount !== 1 ? "s" : ""} low on stock</p>
                <Link href="/inventory" className="text-xs underline underline-offset-2">View inventory →</Link>
              </div>
            </div>
          </div>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-border/50 p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm flex-shrink-0">
            {user?.name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <Badge variant="secondary" className="text-[10px] h-4 mt-0.5 capitalize">{user?.role}</Badge>
          </div>
          <button onClick={handleLogout} className="text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors" title="Logout">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
