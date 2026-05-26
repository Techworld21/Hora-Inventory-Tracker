import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useDiscounts() {
  return useQuery({
    queryKey: [api.discounts.list.path],
    queryFn: async () => {
      const res = await fetch(api.discounts.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch discounts");
      return res.json();
    },
  });
}

export function useValidateDiscount() {
  return async (code: string): Promise<{ valid: boolean; discount: any | null }> => {
    const res = await fetch(`${api.discounts.validate.path}?code=${encodeURIComponent(code)}`, { credentials: "include" });
    if (!res.ok) return { valid: false, discount: null };
    return res.json();
  };
}

export function useCreateDiscount() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (data: { code: string; type: "percentage" | "fixed"; value: number }) => {
      const res = await fetch(api.discounts.create.path, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data), credentials: "include",
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: [api.discounts.list.path] }); toast({ title: "Discount code created!" }); },
    onError: (e: Error) => toast({ title: "Failed", description: e.message, variant: "destructive" }),
  });
}

export function useDeleteDiscount() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (id: number) => {
      await fetch(buildUrl(api.discounts.delete.path, { id }), { method: "DELETE", credentials: "include" });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: [api.discounts.list.path] }); toast({ title: "Discount removed" }); },
    onError: (e: Error) => toast({ title: "Failed", description: e.message, variant: "destructive" }),
  });
}
