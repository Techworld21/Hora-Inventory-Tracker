import { useDashboardStats } from "@/hooks/use-dashboard";
import { useProducts } from "@/hooks/use-products";
import { useSales } from "@/hooks/use-sales";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Download, TrendingUp, AlertTriangle, ShoppingCart } from "lucide-react";
import { format } from "date-fns";

export default function Reports() {
  const { data: stats } = useDashboardStats();
  const { data: products } = useProducts();
  const { data: sales } = useSales();

  const lowStockItems = products?.filter(p => p.stockLevel < 10) || [];

  // Revenue by day (last 7 sales grouped by day)
  const salesByDay: Record<string, number> = {};
  (sales || []).slice(0, 30).forEach((s: any) => {
    const day = format(new Date(s.createdAt), "MMM d");
    salesByDay[day] = (salesByDay[day] || 0) + s.totalAmount;
  });
  const chartData = Object.entries(salesByDay).map(([name, value]) => ({ name, value: value / 100 })).reverse().slice(0, 7);

  const exportCSV = () => {
    if (!products) return;
    const headers = ["Name", "SKU", "Category", "Stock Level", "Unit Price ($)", "Supplier", "Status"];
    const rows = products.map(p => [
      p.name, p.sku, p.category, p.stockLevel, (p.price / 100).toFixed(2), p.supplier,
      p.stockLevel === 0 ? "Out of Stock" : p.stockLevel < 10 ? "Low Stock" : "In Stock",
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `hora-inventory-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
          <p className="text-muted-foreground mt-1">Analytics, sales history, and data exports.</p>
        </div>
        <Button onClick={exportCSV} className="gap-2" data-testid="button-export-csv">
          <Download className="w-4 h-4" /> Export Inventory CSV
        </Button>
      </div>

      {/* Revenue Chart */}
      <Card className="rounded-2xl border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" /> Revenue Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-20" />
                <p>No sales data yet. Make your first sale!</p>
              </div>
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} tickFormatter={v => `$${v}`} />
                  <Tooltip formatter={(v: number) => [`$${v.toFixed(2)}`, "Revenue"]} contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }} />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex gap-6 mt-4 pt-4 border-t border-border/50">
            <div>
              <p className="text-xs text-muted-foreground">Total Revenue</p>
              <p className="font-bold text-lg">${((stats?.totalRevenue || 0) / 100).toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Sales</p>
              <p className="font-bold text-lg">{stats?.salesCount || 0}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Avg. Sale</p>
              <p className="font-bold text-lg">
                {stats?.salesCount ? `$${((stats.totalRevenue / stats.salesCount) / 100).toFixed(2)}` : "$0.00"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Low Stock */}
      <Card className="rounded-2xl border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" /> Low Stock Alert
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {lowStockItems.length === 0 ? (
            <p className="text-muted-foreground text-sm p-6">All items are well stocked.</p>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>Product</TableHead><TableHead>SKU</TableHead><TableHead className="text-right">Stock</TableHead><TableHead className="text-center">Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {lowStockItems.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-muted-foreground">{p.sku}</TableCell>
                    <TableCell className="text-right font-bold">{p.stockLevel}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className={p.stockLevel === 0 ? "bg-destructive/10 text-destructive border-destructive/20" : "bg-amber-500/10 text-amber-600 border-amber-200"}>
                        {p.stockLevel === 0 ? "Out of Stock" : "Low Stock"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Sales History */}
      <Card className="rounded-2xl border-border/50 shadow-sm">
        <CardHeader><CardTitle className="flex items-center gap-2"><ShoppingCart className="w-5 h-5 text-primary" /> Sales History</CardTitle></CardHeader>
        <CardContent className="p-0">
          {!sales?.length ? (
            <p className="text-muted-foreground text-sm p-6">No sales yet.</p>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>Sale #</TableHead><TableHead>Customer</TableHead><TableHead>Items</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
              <TableBody>
                {sales.map((s: any) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-sm">#{s.id}</TableCell>
                    <TableCell>{s.customerName}</TableCell>
                    <TableCell className="text-muted-foreground">{s.itemCount} items</TableCell>
                    <TableCell className="text-right font-bold">${(s.totalAmount / 100).toFixed(2)}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{format(new Date(s.createdAt), "MMM d, h:mm a")}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
