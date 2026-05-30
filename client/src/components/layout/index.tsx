import { ReactNode, useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { TopHeader } from "./top-header";
import { CmdPalette } from "@/components/cmd-palette";
import { SupportChatWidget } from "@/components/support/chat-widget";
import { useUser } from "@/hooks/use-user";

export function Layout({ children }: { children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const { user } = useUser();

  if (user?.role === "superadmin") {
    return <>{children}</>;
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background selection:bg-primary/20">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <TopHeader onOpenSearch={() => setSearchOpen(true)} />
          <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl">
              {children}
            </div>
          </main>
        </div>
      </div>
      <CmdPalette />
      <SupportChatWidget />
    </SidebarProvider>
  );
}
