import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useStore() {
  return useQuery({
    queryKey: [api.store.get.path],
    queryFn: async () => {
      const res = await fetch(api.store.get.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch store");
      return res.json();
    },
  });
}

export function useUpdateStore() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (data: { name?: string; address?: string; phone?: string; email?: string }) => {
      const res = await fetch(api.store.update.path, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data), credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update store");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [api.store.get.path] });
      toast({ title: "Store settings saved!" });
    },
    onError: (e: Error) => toast({ title: "Failed", description: e.message, variant: "destructive" }),
  });
}
