import { Link, useLocation } from "wouter";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter,
} from "@/components/ui/sidebar";
import { LayoutDashboard, Package, ShoppingCart, BarChart3, Users, Settings, PackageOpen, LogOut } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation as useWouterLocation } from "wouter";
import { api } from "@shared/routes";
import { Badge } from "@/components/ui/badge";

const adminItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Inventory", url: "/inventory", icon: Package },
  { title: "Sales", url: "/sales", icon: ShoppingCart },
  { title: "Reports", url: "/reports", icon: BarChart3 },
  { title: "Team", url: "/team", icon: Users },
  { title: "Settings", url: "/settings", icon: Settings },
];

const agentItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Sales", url: "/sales", icon: ShoppingCart },
  { title: "Inventory", url: "/inventory", icon: Package },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { user } = useUser();
  const qc = useQueryClient();
  const [, setLocation] = useWouterLocation();

  const items = user?.role === "admin" ? adminItems : agentItems;

  const handleLogout = async () => {
    await fetch(api.auth.logout.path, { method: "POST", credentials: "include" });
    qc.setQueryData([api.auth.me.path], null);
    qc.clear();
    setLocation("/login");
  };

  return (
    <Sidebar className="border-r border-border/50">
      <SidebarHeader className="h-16 flex items-center px-6 border-b border-border/50">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-lg text-primary">
          <div className="bg-primary/10 p-1.5 rounded-lg">
            <PackageOpen className="w-5 h-5 text-primary" />
          </div>
          Hora
        </Link>
      </SidebarHeader>
      <SidebarContent className="px-3 py-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Menu
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const isActive = location === item.url || (item.url !== "/" && location.startsWith(item.url));
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={isActive} className={`mb-1 rounded-lg h-10 ${isActive ? "bg-primary text-primary-foreground font-medium" : "text-sidebar-foreground"}`}>
                      <Link href={item.url} className="flex items-center gap-3 px-3">
                        <item.icon className={`w-4 h-4 ${isActive ? "text-primary-foreground" : "text-muted-foreground"}`} />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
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
          <button onClick={handleLogout} className="text-muted-foreground hover-elevate p-1 rounded-md" title="Logout">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
