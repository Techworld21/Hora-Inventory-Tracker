import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PackageOpen, ShieldCheck, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function SuperAdminSetup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [checking, setChecking] = useState(true);
  const [exists, setExists] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", name: "" });

  useEffect(() => {
    fetch("/api/super-admin/setup-status").then(r => r.json()).then(d => {
      setExists(d.exists);
      setChecking(false);
    });
  }, []);

  const handleSetup = async () => {
    if (!form.username || !form.password || !form.name) return;
    setLoading(true);
    try {
      const res = await fetch("/api/super-admin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      toast({ title: "Platform admin created! Logging you in..." });
      setTimeout(() => setLocation("/super-admin"), 1000);
    } catch (e: any) {
      toast({ title: "Setup failed", description: e.message, variant: "destructive" });
    } finally { setLoading(false); }
  };

  if (checking) return (
    <div className="flex items-center justify-center min-h-screen"><Loader2 className="w-6 h-6 animate-spin" /></div>
  );

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-primary/5 via-background to-background">
      <div className="w-full max-w-sm mx-4">
        <div className="flex flex-col items-center mb-8 gap-3">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <ShieldCheck className="w-9 h-9 text-primary" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold">Hora Platform Admin</h1>
            <p className="text-sm text-muted-foreground mt-1">One-time super admin setup</p>
          </div>
        </div>

        {exists ? (
          <Card className="rounded-2xl border-border/50 text-center p-6">
            <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
            <p className="font-semibold">Platform admin already exists</p>
            <p className="text-sm text-muted-foreground mt-1 mb-4">Log in with your admin credentials on the main login page.</p>
            <Button className="w-full" onClick={() => setLocation("/")}>Go to Login</Button>
          </Card>
        ) : (
          <Card className="rounded-2xl border-border/50 shadow-lg">
            <CardHeader>
              <CardTitle className="text-lg">Create Platform Admin</CardTitle>
              <CardDescription>This account can see all stores and reply to support. This can only be done once.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input placeholder="e.g. Alex Owner" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Username</Label>
                <Input placeholder="e.g. superadmin" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Password</Label>
                <Input type="password" placeholder="Min 6 characters" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
              </div>
              <Button className="w-full gap-2" onClick={handleSetup} disabled={loading || !form.name || !form.username || form.password.length < 6}>
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Creating...</> : <><ShieldCheck className="w-4 h-4" />Create Platform Admin</>}
              </Button>
              <p className="text-xs text-center text-muted-foreground">After creating, log in at the main login page with these credentials.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
