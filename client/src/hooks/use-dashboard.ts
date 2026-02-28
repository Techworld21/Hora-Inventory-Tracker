import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useDashboardStats() {
  return useQuery({
    queryKey: [api.dashboard.stats.path],
    queryFn: async () => {
      const res = await fetch(api.dashboard.stats.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch dashboard stats");
      const data = await res.json();
      return api.dashboard.stats.responses[200].parse(data);
    },
  });
}

export function useDashboardActivities() {
  return useQuery({
    queryKey: [api.dashboard.activities.path],
    queryFn: async () => {
      const res = await fetch(api.dashboard.activities.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch recent activities");
      const data = await res.json();
      return api.dashboard.activities.responses[200].parse(data);
    },
  });
}
