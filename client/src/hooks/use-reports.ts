import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useTopSelling() {
  return useQuery({
    queryKey: [api.reports.topSelling.path],
    queryFn: async () => {
      const res = await fetch(api.reports.topSelling.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch top-selling data");
      return res.json() as Promise<{ productName: string; totalQty: number; totalRevenue: number }[]>;
    },
  });
}
