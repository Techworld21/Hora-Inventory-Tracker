import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Expense } from "@shared/schema";

export function useExpenses() {
  return useQuery<Expense[]>({ queryKey: ["/api/expenses"] });
}

export function useCreateExpense() {
  return useMutation({
    mutationFn: (data: { description: string; amount: number; category: string; date?: string }) =>
      apiRequest("POST", "/api/expenses", data).then(r => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/expenses"] }),
  });
}

export function useDeleteExpense() {
  return useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/expenses/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/expenses"] }),
  });
}
