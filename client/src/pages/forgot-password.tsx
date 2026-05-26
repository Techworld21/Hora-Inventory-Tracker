import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { CheckCircle2, ArrowLeft } from "lucide-react";

const verifySchema = z.object({
  username: z.string().min(1, "Username is required"),
  storeName: z.string().min(1, "Store name is required"),
});

const resetSchema = z.object({
  newPassword: z.string().min(4, "Password must be at least 4 characters"),
  confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export default function ForgotPassword() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState<"verify" | "reset" | "done">("verify");
  const [identity, setIdentity] = useState<{ username: string; storeName: string } | null>(null);

  const verifyForm = useForm<z.infer<typeof verifySchema>>({
    resolver: zodResolver(verifySchema),
    defaultValues: { username: "", storeName: "" },
  });

  const resetForm = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  async function onVerify(data: z.infer<typeof verifySchema>) {
    try {
      await apiRequest("POST", "/api/auth/reset-password", {
        username: data.username,
        storeName: data.storeName,
        newPassword: "VERIFY_ONLY_PLACEHOLDER_WILL_NOT_SAVE",
      });
    } catch (e: any) {
      const msg: string = e?.message ?? "";
      if (msg.includes("Store name does not match")) {
        verifyForm.setError("storeName", { message: "Store name does not match this account" });
        return;
      }
      if (msg.includes("User not found")) {
        verifyForm.setError("username", { message: "No account found with this username" });
        return;
      }
    }
    setIdentity(data);
    setStep("reset");
  }

  async function onReset(data: z.infer<typeof resetSchema>) {
    if (!identity) return;
    try {
      await apiRequest("POST", "/api/auth/reset-password", {
        username: identity.username,
        storeName: identity.storeName,
        newPassword: data.newPassword,
      });
      setStep("done");
    } catch (e: any) {
      toast({ title: "Reset failed", description: e?.message ?? "Something went wrong", variant: "destructive" });
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-md mx-4">
        <CardHeader>
          <CardTitle className="text-2xl text-center">
            {step === "done" ? "Password Reset" : "Forgot Password"}
          </CardTitle>
          <CardDescription className="text-center">
            {step === "verify" && "Enter your username and store name to verify your identity."}
            {step === "reset" && "Choose a new password for your account."}
            {step === "done" && "Your password has been updated successfully."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === "verify" && (
            <Form {...verifyForm}>
              <form onSubmit={verifyForm.handleSubmit(onVerify)} className="space-y-4">
                <FormField
                  control={verifyForm.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input data-testid="input-username" placeholder="Your username" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={verifyForm.control}
                  name="storeName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Store Name</FormLabel>
                      <FormControl>
                        <Input data-testid="input-store-name" placeholder="Your store name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full"
                  data-testid="button-verify-identity"
                  disabled={verifyForm.formState.isSubmitting}
                >
                  {verifyForm.formState.isSubmitting ? "Verifying…" : "Verify Identity"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => setLocation("/login")}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" /> Back to Login
                </Button>
              </form>
            </Form>
          )}

          {step === "reset" && (
            <Form {...resetForm}>
              <form onSubmit={resetForm.handleSubmit(onReset)} className="space-y-4">
                <FormField
                  control={resetForm.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>New Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          data-testid="input-new-password"
                          placeholder="At least 4 characters"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={resetForm.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          data-testid="input-confirm-password"
                          placeholder="Repeat new password"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full"
                  data-testid="button-set-password"
                  disabled={resetForm.formState.isSubmitting}
                >
                  {resetForm.formState.isSubmitting ? "Saving…" : "Set New Password"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => setStep("verify")}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" /> Back
                </Button>
              </form>
            </Form>
          )}

          {step === "done" && (
            <div className="flex flex-col items-center gap-4 py-4">
              <CheckCircle2 className="w-14 h-14 text-green-500" />
              <p className="text-center text-muted-foreground">
                You can now log in with your new password.
              </p>
              <Button
                className="w-full"
                data-testid="button-go-to-login"
                onClick={() => setLocation("/login")}
              >
                Go to Login
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
