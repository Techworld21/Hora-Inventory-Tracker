import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Activity, PackagePlus, ShoppingCart, Trash2, Edit2, RotateCcw, ClipboardList, TrendingDown } from "lucide-react";
import { format } from "date-fns";
import type { Activity as ActivityType } from "@shared/schema";

const actionMeta: Record<string, { icon: any; color: string }> = {
  Sale: { icon: ShoppingCart, color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30" },
  Return: { icon: RotateCcw, color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30" },
  Restocked: { icon: PackagePlus, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30" },
  Added: { icon: PackagePlus, color: "bg-primary/10 text-primary" },
  Updated: { icon: Edit2, color: "bg-muted text-muted-foreground" },
  Deleted: { icon: Trash2, color: "bg-destructive/10 text-destructive" },
  "Purchase Order": { icon: ClipboardList, color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30" },
  Received: { icon: PackagePlus, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30" },
};

const ALL_ACTIONS = ["All", "Sale", "Return", "Restocked", "Added", "Updated", "Deleted", "Purchase Order", "Received"];

export default function AuditLog() {
  const { data: activities, isLoading } = useQuery<ActivityType[]>({ queryKey: ["/api/audit-log"] });
  const [search, setSearch] = useState("");
  const [filterAction, setFilterAction] = useState("All");

  const filtered = activities?.filter(a => {
    const matchesSearch = a.details.toLowerCase().includes(search.toLowerCase()) || a.action.toLowerCase().includes(search.toLowerCase());
    const matchesAction = filterAction === "All" || a.action === filterAction;
    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Audit Log</h1>
        <p className="text-muted-foreground mt-1">Full history of every stock and sales action in your store.</p>
      </div>

      <div className="flex gap-3 flex-col sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search activities..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 rounded-xl" />
        </div>
        <Select value={filterAction} onValueChange={setFilterAction}>
          <SelectTrigger className="w-full sm:w-40 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>{ALL_ACTIONS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        {isLoading ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />) :
          filtered?.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Activity className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="font-medium text-foreground">No activities found</p>
              <p className="text-sm mt-1">Actions will appear here as they happen.</p>
            </div>
          ) : filtered?.map(activity => {
            const meta = actionMeta[activity.action] || { icon: Activity, color: "bg-muted text-muted-foreground" };
            const Icon = meta.icon;
            return (
              <Card key={activity.id} className="rounded-xl border-border/50">
                <CardContent className="flex items-center gap-3 py-3 px-4">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${meta.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{activity.details}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(activity.createdAt), "MMM d, yyyy h:mm a")}</p>
                  </div>
                  <Badge variant="outline" className={`text-xs flex-shrink-0 ${meta.color}`}>{activity.action}</Badge>
                </CardContent>
              </Card>
            );
          })
        }
      </div>

      {filtered && filtered.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">{filtered.length} event{filtered.length !== 1 ? "s" : ""} shown</p>
      )}
    </div>
  );
}
