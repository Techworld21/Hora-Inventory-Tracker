import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";

export function usePurchaseOrders() {
  return useQuery<any[]>({ queryKey: ["/api/purchase-orders"] });
}

export function useCreatePurchaseOrder() {
  return useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/purchase-orders", data).then(r => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/purchase-orders"] }),
  });
}

export function useReceivePurchaseOrder() {
  return useMutation({
    mutationFn: (id: number) => apiRequest("PATCH", `/api/purchase-orders/${id}/receive`).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/purchase-orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/audit-log"] });
    },
  });
}

export function useCancelPurchaseOrder() {
  return useMutation({
    mutationFn: (id: number) => apiRequest("PATCH", `/api/purchase-orders/${id}/cancel`).then(r => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/purchase-orders"] }),
  });
}
