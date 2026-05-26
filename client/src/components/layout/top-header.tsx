import { Search, Bell, LogOut, Sun, Moon, ChevronDown } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";
import { useUser } from "@/hooks/use-user";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { api } from "@shared/routes";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function TopHeader({ onOpenSearch }: { onOpenSearch?: () => void }) {
  const { theme, toggle } = useTheme();
  const { user } = useUser();
  const qc = useQueryClient();
  const [, setLocation] = useLocation();

  const handleLogout = async () => {
    await fetch(api.auth.logout.path, { method: "POST", credentials: "include" });
    qc.setQueryData([api.auth.me.path], null);
    qc.clear();
    setLocation("/login");
  };

  const initials = user?.name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?";

  return (
    <header className="h-16 border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-40 flex items-center justify-between px-4 sm:px-6 shadow-sm">
      <div className="flex items-center gap-4 flex-1">
        <SidebarTrigger className="md:hidden" />
        <button
          onClick={onOpenSearch}
          className="relative max-w-md w-full hidden sm:flex items-center gap-2 bg-muted/40 border border-border/0 focus-within:border-border hover:bg-muted/60 transition-all rounded-xl h-10 px-3 text-left text-sm text-muted-foreground cursor-pointer"
          data-testid="button-search"
        >
          <Search className="w-4 h-4 flex-shrink-0" />
          <span className="flex-1">Search pages... </span>
          <kbd className="hidden sm:inline-flex h-5 items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px]">
            <span className="text-xs">⌘</span>K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Button variant="ghost" size="icon" onClick={toggle} className="rounded-full" data-testid="button-theme-toggle">
          {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </Button>
        <Button variant="ghost" size="icon" className="text-muted-foreground rounded-full">
          <Bell className="w-5 h-5" />
        </Button>
        <div className="w-px h-8 bg-border/50 mx-1 hidden sm:block" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="rounded-full gap-2 pl-2 pr-3 hidden sm:flex" data-testid="button-user-menu">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                {initials}
              </div>
              <span className="text-sm font-medium">{user?.name}</span>
              <ChevronDown className="w-3 h-3 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <div className="px-2 py-1.5">
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="gap-2 text-destructive focus:text-destructive cursor-pointer">
              <LogOut className="w-4 h-4" /> Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
