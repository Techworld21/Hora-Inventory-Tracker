import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useSales() {
  return useQuery({
    queryKey: [api.sales.list.path],
    queryFn: async () => {
      const res = await fetch(api.sales.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch sales");
      return res.json();
    },
  });
}

export function useReceipt(saleId: number | null) {
  return useQuery({
    queryKey: [api.sales.getReceipt.path, saleId],
    queryFn: async () => {
      if (!saleId) return null;
      const res = await fetch(buildUrl(api.sales.getReceipt.path, { id: saleId }), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch receipt");
      return res.json();
    },
    enabled: !!saleId,
  });
}

export function useCreateSale() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (data: {
      customerName?: string;
      customerId?: number;
      discountCode?: string;
      paymentMethod?: string;
      loyaltyPointsToRedeem?: number;
      items: { productId: number; quantity: number }[];
    }) => {
      const res = await fetch(api.sales.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [api.sales.list.path] });
      qc.invalidateQueries({ queryKey: [api.products.list.path] });
      qc.invalidateQueries({ queryKey: [api.customers.list.path] });
      qc.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
      qc.invalidateQueries({ queryKey: [api.dashboard.activities.path] });
      qc.invalidateQueries({ queryKey: ["/api/shifts/current"] });
    },
    onError: (e: Error) => toast({ title: "Sale failed", description: e.message, variant: "destructive" }),
  });
}

export function useEmailReceipt() {
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ saleId, email }: { saleId: number; email: string }) => {
      const res = await fetch(buildUrl(api.sales.emailReceipt.path, { id: saleId }), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
        credentials: "include",
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      return res.json();
    },
    onSuccess: (data) => {
      if (data.ok) toast({ title: "Receipt emailed!" });
      else toast({ title: "Email not configured", description: data.message, variant: "destructive" });
    },
    onError: (e: Error) => toast({ title: "Email failed", description: e.message, variant: "destructive" }),
  });
}
