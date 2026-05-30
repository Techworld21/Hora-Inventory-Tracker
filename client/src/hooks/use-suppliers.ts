import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Supplier } from "@shared/schema";

export function useSuppliers() {
  return useQuery<Supplier[]>({ queryKey: ["/api/suppliers"] });
}

export function useCreateSupplier() {
  return useMutation({
    mutationFn: (data: Partial<Supplier>) => apiRequest("POST", "/api/suppliers", data).then(r => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] }),
  });
}

export function useUpdateSupplier() {
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number } & Partial<Supplier>) => apiRequest("PUT", `/api/suppliers/${id}`, data).then(r => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] }),
  });
}

export function useDeleteSupplier() {
  return useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/suppliers/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] }),
  });
}
