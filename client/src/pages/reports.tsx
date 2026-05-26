import { useDashboardStats } from "@/hooks/use-dashboard";
import { useProducts } from "@/hooks/use-products";
import { useSales } from "@/hooks/use-sales";
import { useTopSelling } from "@/hooks/use-reports";
import { useDiscounts, useCreateDiscount, useDeleteDiscount } from "@/hooks/use-discounts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Download, TrendingUp, AlertTriangle, ShoppingCart, Trophy, Tag, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";

export default function Reports() {
  const { data: stats } = useDashboardStats();
  const { data: products } = useProducts();
  const { data: sales } = useSales();
  const { data: topSelling } = useTopSelling();
  const { data: discounts } = useDiscounts();
  const { mutate: createDiscount, isPending: creatingDiscount } = useCreateDiscount();
  const { mutate: deleteDiscount } = useDeleteDiscount();

  const [discountOpen, setDiscountOpen] = useState(false);
  const [discountForm, setDiscountForm] = useState({ code: "", type: "percentage" as "percentage" | "fixed", value: "" });

  const lowStockItems = products?.filter((p: any) => p.stockLevel < 10) || [];

  // Revenue by day
  const salesByDay: Record<string, number> = {};
  (sales || []).slice(0, 30).forEach((s: any) => {
    const day = format(new Date(s.createdAt), "MMM d");
    salesByDay[day] = (salesByDay[day] || 0) + s.totalAmount;
  });
  const chartData = Object.entries(salesByDay).map(([name, value]) => ({ name, value: value / 100 })).reverse().slice(0, 7);

  const exportSalesCSV = () => {
    if (!sales) return;
    const headers = ["Sale #", "Customer", "Items", "Discount", "Total ($)", "Date"];
    const rows = (sales as any[]).map(s => [s.id, s.customerName, s.itemCount, s.discountCode || "", (s.totalAmount / 100).toFixed(2), format(new Date(s.createdAt), "yyyy-MM-dd HH:mm")]);
    const csv = [headers, ...rows].map(r => r.map((c: any) => `"${c}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `sales-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  };

  const exportInventoryCSV = () => {
    if (!products) return;
    const headers = ["Name", "SKU", "Barcode", "Category", "Stock", "Price ($)", "Supplier"];
    const rows = (products as any[]).map(p => [p.name, p.sku, p.barcode || "", p.category, p.stockLevel, (p.price / 100).toFixed(2), p.supplier]);
    const csv = [headers, ...rows].map(r => r.map((c: any) => `"${c}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `inventory-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  };

  const handleAddDiscount = () => {
    const val = parseFloat(discountForm.value);
    if (!discountForm.code || isNaN(val) || val <= 0) return;
    createDiscount(
      { code: discountForm.code, type: discountForm.type, value: discountForm.type === "fixed" ? Math.round(val * 100) : Math.round(val) },
      { onSuccess: () => { setDiscountOpen(false); setDiscountForm({ code: "", type: "percentage", value: "" }); } }
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
          <p className="text-muted-foreground mt-1">Analytics, sales history, discount codes, and data exports.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={exportSalesCSV} className="gap-2" data-testid="button-export-sales">
            <Download className="w-4 h-4" /> Sales CSV
          </Button>
          <Button variant="outline" onClick={exportInventoryCSV} className="gap-2" data-testid="button-export-inventory">
            <Download className="w-4 h-4" /> Inventory CSV
          </Button>
        </div>
      </div>

      {/* Revenue Chart */}
      <Card className="rounded-2xl border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="w-5 h-5 text-primary" /> Revenue Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-muted-foreground text-sm">
              <div className="text-center"><ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-20" /><p>Make your first sale to see revenue data</p></div>
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} tickFormatter={v => `$${v}`} />
                  <Tooltip formatter={(v: number) => [`$${v.toFixed(2)}`, "Revenue"]} contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }} />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex flex-wrap gap-6 mt-4 pt-4 border-t border-border/50">
            <div><p className="text-xs text-muted-foreground">Total Revenue</p><p className="font-bold">${((stats?.totalRevenue || 0) / 100).toFixed(2)}</p></div>
            <div><p className="text-xs text-muted-foreground">Total Sales</p><p className="font-bold">{stats?.salesCount || 0}</p></div>
            <div><p className="text-xs text-muted-foreground">Avg. Sale</p><p className="font-bold">{stats?.salesCount ? `$${((stats.totalRevenue / stats.salesCount) / 100).toFixed(2)}` : "$0.00"}</p></div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Selling */}
        <Card className="rounded-2xl border-border/50 shadow-sm">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Trophy className="w-5 h-5 text-amber-500" /> Top Selling Products</CardTitle></CardHeader>
          <CardContent className="p-0">
            {!topSelling?.length ? (
              <p className="text-muted-foreground text-sm p-6">No sales data yet.</p>
            ) : (
              <div className="divide-y divide-border/50">
                {topSelling.map((item: any, i: number) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-3">
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">{item.totalQty} units sold</p>
                    </div>
                    <p className="text-sm font-bold">${(item.totalRevenue / 100).toFixed(2)}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Low Stock */}
        <Card className="rounded-2xl border-border/50 shadow-sm">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><AlertTriangle className="w-5 h-5 text-amber-500" /> Low Stock Alert</CardTitle></CardHeader>
          <CardContent className="p-0">
            {lowStockItems.length === 0 ? (
              <p className="text-muted-foreground text-sm p-6">All items are well stocked.</p>
            ) : (
              <div className="divide-y divide-border/50">
                {lowStockItems.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.sku}</p>
                    </div>
                    <Badge variant="outline" className={p.stockLevel === 0 ? "bg-destructive/10 text-destructive border-destructive/20" : "bg-amber-500/10 text-amber-600 border-amber-200"}>
                      {p.stockLevel === 0 ? "Out of Stock" : `${p.stockLevel} left`}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Discount Codes */}
      <Card className="rounded-2xl border-border/50 shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base"><Tag className="w-5 h-5 text-primary" /> Discount Codes</CardTitle>
            <Button size="sm" onClick={() => setDiscountOpen(true)} className="gap-1.5" data-testid="button-add-discount">
              <Plus className="w-4 h-4" /> New Code
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {!discounts?.length ? (
            <p className="text-muted-foreground text-sm p-6">No discount codes yet. Create one to use in POS.</p>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Type</TableHead><TableHead>Value</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {discounts.map((d: any) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-mono font-bold">{d.code}</TableCell>
                    <TableCell className="text-muted-foreground capitalize">{d.type}</TableCell>
                    <TableCell>{d.type === "percentage" ? `${d.value}%` : `$${(d.value / 100).toFixed(2)}`}</TableCell>
                    <TableCell><Badge variant={d.active ? "default" : "secondary"}>{d.active ? "Active" : "Inactive"}</Badge></TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => deleteDiscount(d.id)} className="h-8 w-8 text-muted-foreground">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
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
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><ShoppingCart className="w-5 h-5 text-primary" /> Sales History</CardTitle></CardHeader>
        <CardContent className="p-0">
          {!sales?.length ? (
            <p className="text-muted-foreground text-sm p-6">No sales yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Sale #</TableHead><TableHead>Customer</TableHead><TableHead>Items</TableHead><TableHead>Discount</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(sales as any[]).map(s => (
                    <TableRow key={s.id}>
                      <TableCell className="font-mono text-sm">#{s.id}</TableCell>
                      <TableCell className="text-sm">{s.customerName}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">{s.itemCount}</TableCell>
                      <TableCell>{s.discountCode ? <Badge variant="outline" className="font-mono text-xs">{s.discountCode}</Badge> : <span className="text-muted-foreground text-sm">—</span>}</TableCell>
                      <TableCell className="text-right font-bold text-sm">${(s.totalAmount / 100).toFixed(2)}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">{format(new Date(s.createdAt), "MMM d, h:mm a")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Discount Dialog */}
      <Dialog open={discountOpen} onOpenChange={setDiscountOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Create Discount Code</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Code</Label>
              <Input placeholder="e.g. SUMMER20" value={discountForm.code} onChange={e => setDiscountForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} className="font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={discountForm.type} onValueChange={(v: any) => setDiscountForm(f => ({ ...f, type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage (e.g. 10%)</SelectItem>
                  <SelectItem value="fixed">Fixed amount (e.g. $5.00)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Value {discountForm.type === "percentage" ? "(%)" : "($)"}</Label>
              <Input type="number" min="1" placeholder={discountForm.type === "percentage" ? "10" : "5.00"} value={discountForm.value} onChange={e => setDiscountForm(f => ({ ...f, value: e.target.value }))} />
            </div>
            <Button className="w-full" onClick={handleAddDiscount} disabled={creatingDiscount || !discountForm.code || !discountForm.value}>
              {creatingDiscount ? "Creating..." : "Create Code"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
