import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useUser } from "@/hooks/use-user";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { PackageOpen, Zap } from "lucide-react";
import logoPath from "@assets/hora-logo.png";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export default function Login() {
  const { login } = useUser();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  async function onSubmit(data: z.infer<typeof loginSchema>) {
    try {
      await login(data);
      setLocation("/");
    } catch (e) {
      toast({ title: "Login failed", description: "Check your username and password.", variant: "destructive" });
    }
  }

  const demoLogin = async () => {
    form.setValue("username", "admin");
    form.setValue("password", "admin123");
    try {
      await login({ username: "admin", password: "admin123" });
      setLocation("/");
    } catch {
      toast({ title: "Demo login failed", variant: "destructive" });
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-primary/5 via-background to-background">
      <div className="w-full max-w-sm mx-4">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8 gap-3">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center shadow-sm">
            <img
              src={logoPath}
              alt="Hora"
              className="w-12 h-12 object-contain"
              onError={e => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
                (e.currentTarget.parentElement!.querySelector(".fallback-icon") as HTMLElement)?.classList.remove("hidden");
              }}
            />
            <PackageOpen className="w-8 h-8 text-primary fallback-icon hidden" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight">Hora</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Inventory management for growing businesses</p>
          </div>
        </div>

        <Card className="rounded-2xl border-border/50 shadow-lg">
          <CardContent className="pt-6 pb-6 px-6">
            {/* Demo Login Button */}
            <Button
              variant="outline"
              className="w-full mb-4 gap-2 border-primary/30 text-primary hover:bg-primary/5 font-medium"
              onClick={demoLogin}
              data-testid="button-demo-login"
            >
              <Zap className="w-4 h-4" />
              Try Demo (Admin)
            </Button>

            <div className="flex items-center gap-3 mb-4">
              <Separator className="flex-1" />
              <span className="text-xs text-muted-foreground">or sign in</span>
              <Separator className="flex-1" />
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input autoComplete="username" className="rounded-lg" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input type="password" autoComplete="current-password" className="rounded-lg" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full rounded-lg" data-testid="button-login">
                  Sign In
                </Button>
                <div className="flex justify-between items-center text-sm text-muted-foreground pt-1">
                  <span>New store? <Button variant="link" className="p-0 h-auto text-primary" onClick={() => setLocation("/register")}>Register</Button></span>
                  <Button variant="link" className="p-0 h-auto text-muted-foreground" onClick={() => setLocation("/forgot-password")}>Forgot password?</Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Demo: <code className="bg-muted px-1 rounded">admin / admin123</code> · <code className="bg-muted px-1 rounded">agent1 / agent123</code>
        </p>
      </div>
    </div>
  );
}
