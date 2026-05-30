import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme";
import { Layout } from "@/components/layout";
import { useUser } from "@/hooks/use-user";
import { Loader2 } from "lucide-react";

import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Inventory from "@/pages/inventory";
import Sales from "@/pages/sales";
import Reports from "@/pages/reports";
import Team from "@/pages/team";
import Customers from "@/pages/customers";
import Settings from "@/pages/settings";
import Login from "@/pages/login";
import Register from "@/pages/register";
import ForgotPassword from "@/pages/forgot-password";
import Expenses from "@/pages/expenses";
import Suppliers from "@/pages/suppliers";
import PurchaseOrders from "@/pages/purchase-orders";
import Shifts from "@/pages/shifts";
import AuditLog from "@/pages/audit-log";
import SuperAdmin from "@/pages/super-admin";
import SuperAdminSetup from "@/pages/super-admin-setup";

function Router() {
  const { user, isLoading } = useUser();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Public setup page — always accessible
  if (typeof window !== "undefined" && window.location.pathname === "/super-admin/setup") {
    return <SuperAdminSetup />;
  }

  if (!user) {
    return (
      <Switch>
        <Route path="/super-admin/setup" component={SuperAdminSetup} />
        <Route path="/register" component={Register} />
        <Route path="/forgot-password" component={ForgotPassword} />
        <Route component={Login} />
      </Switch>
    );
  }

  // Super admin — completely different layout
  if (user.role === "superadmin") {
    return (
      <Switch>
        <Route path="/super-admin" component={SuperAdmin} />
        <Route path="/super-admin/setup" component={SuperAdminSetup} />
        <Route component={() => { window.location.replace("/super-admin"); return null; }} />
      </Switch>
    );
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/inventory" component={Inventory} />
        <Route path="/sales" component={Sales} />
        <Route path="/customers" component={Customers} />
        <Route path="/reports" component={Reports} />
        <Route path="/team" component={Team} />
        <Route path="/settings" component={Settings} />
        <Route path="/expenses" component={Expenses} />
        <Route path="/suppliers" component={Suppliers} />
        <Route path="/purchase-orders" component={PurchaseOrders} />
        <Route path="/shifts" component={Shifts} />
        <Route path="/audit-log" component={AuditLog} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider delayDuration={300}>
          <Router />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
