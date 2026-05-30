import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Shift } from "@shared/schema";

export function useCurrentShift() {
  return useQuery<Shift | null>({ queryKey: ["/api/shifts/current"] });
}

export function useShifts() {
  return useQuery<Shift[]>({ queryKey: ["/api/shifts"] });
}

export function useOpenShift() {
  return useMutation({
    mutationFn: (data: { openingFloat: number }) => apiRequest("POST", "/api/shifts/open", data).then(r => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/shifts"] }),
  });
}

export function useCloseShift() {
  return useMutation({
    mutationFn: (data: { closingFloat: number; notes?: string }) => apiRequest("POST", "/api/shifts/close", data).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/current"] });
    },
  });
}
