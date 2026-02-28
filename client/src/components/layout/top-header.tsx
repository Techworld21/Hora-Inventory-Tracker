import { Search, Bell, User } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function TopHeader() {
  return (
    <header className="h-16 border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-40 flex items-center justify-between px-4 sm:px-6 shadow-sm">
      <div className="flex items-center gap-4 flex-1">
        <SidebarTrigger className="md:hidden" />
        
        <div className="relative max-w-md w-full hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search inventory (Cmd+K)" 
            className="pl-9 bg-muted/40 border-transparent focus-visible:bg-background focus-visible:ring-primary/20 transition-all rounded-xl h-10"
          />
        </div>
      </div>
      
      <div className="flex items-center gap-2 sm:gap-3">
        <Button variant="ghost" size="icon" className="text-muted-foreground rounded-full hover:bg-muted hover:text-foreground transition-colors">
          <Bell className="w-5 h-5" />
        </Button>
        <div className="w-px h-8 bg-border/50 mx-1 hidden sm:block"></div>
        <Button variant="ghost" className="rounded-full gap-2 pl-2 pr-3 hidden sm:flex hover:bg-muted transition-colors">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm">
            JD
          </div>
          <span className="text-sm font-medium">John Doe</span>
        </Button>
        <Button variant="ghost" size="icon" className="sm:hidden text-muted-foreground rounded-full">
          <User className="w-5 h-5" />
        </Button>
      </div>
    </header>
  );
}
