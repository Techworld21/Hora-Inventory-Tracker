import { useStore, useUpdateStore } from "@/hooks/use-store";
import { useUser } from "@/hooks/use-user";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useTheme } from "@/lib/theme";
import { Building2, Moon, Sun, Shield, Info, Percent } from "lucide-react";
import { useState, useEffect } from "react";

export default function Settings() {
  const { data: store, isLoading } = useStore();
  const { user } = useUser();
  const { mutate: updateStore, isPending } = useUpdateStore();
  const { theme, toggle } = useTheme();
  const isAdmin = user?.role === "admin";

  const [form, setForm] = useState({ name: "", address: "", phone: "", email: "", taxRate: "10" });
  useEffect(() => {
    if (store) setForm({
      name: store.name || "",
      address: store.address || "",
      phone: store.phone || "",
      email: store.email || "",
      taxRate: String((store as any).taxRate ?? 10),
    });
  }, [store]);

  const handleSave = () => updateStore({ ...form, taxRate: parseFloat(form.taxRate) || 10 } as any);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your store profile and preferences.</p>
      </div>

      <Card className="rounded-2xl border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" /> Store Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Store Name</Label>
                  <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} disabled={!isAdmin} data-testid="input-store-name" />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} disabled={!isAdmin} />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} disabled={!isAdmin} />
                </div>
                <div className="space-y-1.5">
                  <Label>Address</Label>
                  <Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} disabled={!isAdmin} />
                </div>
              </div>

              <Separator />

              <div className="space-y-1.5 max-w-xs">
                <Label className="flex items-center gap-1.5"><Percent className="w-3.5 h-3.5" /> Tax Rate (%)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number" min="0" max="100" step="0.5"
                    value={form.taxRate}
                    onChange={e => setForm(f => ({ ...f, taxRate: e.target.value }))}
                    disabled={!isAdmin}
                    className="w-28"
                    data-testid="input-tax-rate"
                  />
                  <span className="text-sm text-muted-foreground">Applied to all sales at checkout</span>
                </div>
                <p className="text-xs text-muted-foreground">e.g. 10 = 10% tax on every sale</p>
              </div>

              {isAdmin ? (
                <Button onClick={handleSave} disabled={isPending} data-testid="button-save-settings">
                  {isPending ? "Saving..." : "Save Changes"}
                </Button>
              ) : (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Shield className="w-4 h-4" /> Only admins can edit store settings.
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {theme === "dark" ? <Moon className="w-5 h-5 text-primary" /> : <Sun className="w-5 h-5 text-primary" />} Appearance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Dark Mode</p>
              <p className="text-sm text-muted-foreground">Switch between light and dark themes.</p>
            </div>
            <Button variant="outline" onClick={toggle} className="gap-2" data-testid="button-dark-mode-toggle">
              {theme === "dark" ? <><Sun className="w-4 h-4" /> Light Mode</> : <><Moon className="w-4 h-4" /> Dark Mode</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Info className="w-5 h-5 text-primary" /> Your Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="font-medium">{user?.name}</p>
              <p className="text-sm text-muted-foreground">@{user?.username}</p>
            </div>
            <Badge variant={user?.role === "admin" ? "default" : "secondary"} className="capitalize">{user?.role}</Badge>
          </div>
          <Separator />
          <p className="text-sm text-muted-foreground">To change your password, contact your store admin.</p>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/50 shadow-sm bg-muted/30">
        <CardContent className="py-4 flex items-start gap-3">
          <Info className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />
          <div className="text-sm text-muted-foreground">
            <p className="font-medium text-foreground mb-0.5">Email Receipts</p>
            Add a <code className="bg-muted px-1 rounded text-xs">RESEND_API_KEY</code> to your environment secrets to enable emailing receipts directly from the Sales page.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
