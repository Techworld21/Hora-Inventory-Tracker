import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  CommandDialog, Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { LayoutDashboard, Package, ShoppingCart, BarChart3, Users, Settings } from "lucide-react";

const commands = [
  { label: "Dashboard", url: "/", icon: LayoutDashboard },
  { label: "Inventory", url: "/inventory", icon: Package },
  { label: "Sales / POS", url: "/sales", icon: ShoppingCart },
  { label: "Reports", url: "/reports", icon: BarChart3 },
  { label: "Team", url: "/team", icon: Users },
  { label: "Settings", url: "/settings", icon: Settings },
];

export function CmdPalette() {
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || e.key === "/") {
        e.preventDefault();
        setOpen(o => !o);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const run = (url: string) => { setLocation(url); setOpen(false); };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search pages & actions..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigation">
          {commands.map(cmd => (
            <CommandItem key={cmd.url} onSelect={() => run(cmd.url)} className="gap-2 cursor-pointer">
              <cmd.icon className="w-4 h-4 text-muted-foreground" />
              {cmd.label}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
