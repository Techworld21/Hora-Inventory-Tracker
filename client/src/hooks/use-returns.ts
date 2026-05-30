import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";

export function useReturns() {
  return useQuery<any[]>({ queryKey: ["/api/returns"] });
}

export function useCreateReturn() {
  return useMutation({
    mutationFn: ({ saleId, ...data }: { saleId: number; reason: string; items: any[] }) =>
      apiRequest("POST", `/api/sales/${saleId}/return`, data).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/returns"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sales"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/audit-log"] });
    },
  });
}
