import { useState, useRef } from "react";
import { useProducts } from "@/hooks/use-products";
import { ProductDialog } from "@/components/products/product-dialog";
import { DeleteDialog } from "@/components/products/delete-dialog";
import { RestockDialog } from "@/components/products/restock-dialog";
import type { Product } from "@shared/schema";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, MoreHorizontal, Edit2, Trash2, PackagePlus, Upload, Download } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { api } from "@shared/routes";
import { format } from "date-fns";

export default function Inventory() {
  const { data: products, isLoading } = useProducts();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [restockOpen, setRestockOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const csvRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const filtered = products?.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase()) ||
    (p.barcode && p.barcode.includes(search))
  );

  const formatPrice = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  const getStatus = (stock: number) => {
    if (stock === 0) return { label: "Out of Stock", class: "bg-destructive/15 text-destructive border-destructive/20" };
    if (stock <= 10) return { label: "Low Stock", class: "bg-amber-500/15 text-amber-600 border-amber-200 dark:border-amber-800" };
    return { label: "In Stock", class: "bg-emerald-500/15 text-emerald-600 border-emerald-200 dark:border-emerald-800" };
  };

  const exportCSV = () => {
    if (!products) return;
    const headers = ["Name", "SKU", "Barcode", "Category", "Stock", "Price ($)", "Supplier", "Status"];
    const rows = products.map(p => [p.name, p.sku, p.barcode || "", p.category, p.stockLevel, (p.price / 100).toFixed(2), p.supplier, getStatus(p.stockLevel).label]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `inventory-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  };

  const handleCSVImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.trim().split("\n");
    const headers = lines[0].toLowerCase().replace(/"/g, "").split(",");
    const idx = (h: string) => headers.findIndex(x => x.trim() === h);

    const items = lines.slice(1).map(line => {
      const cols = line.split(",").map(c => c.replace(/"/g, "").trim());
      return {
        name: cols[idx("name")] || cols[0] || "Unknown",
        sku: cols[idx("sku")] || cols[1] || `SKU-${Date.now()}`,
        barcode: cols[idx("barcode")] || "",
        imageUrl: cols[idx("imageurl")] || cols[idx("image_url")] || "",
        category: cols[idx("category")] || cols[2] || "Other",
        stockLevel: parseInt(cols[idx("stock")] || cols[idx("stocklevel")] || cols[4] || "0") || 0,
        price: Math.round(parseFloat(cols[idx("price ($)")] || cols[idx("price")] || cols[5] || "0") * 100) || 0,
        supplier: cols[idx("supplier")] || cols[6] || "",
      };
    }).filter(i => i.name && i.name !== "Unknown");

    if (items.length === 0) { toast({ title: "No valid rows found in CSV", variant: "destructive" }); return; }

    try {
      const res = await fetch(api.products.bulkImport.path, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products: items }), credentials: "include",
      });
      const result = await res.json();
      toast({ title: `Imported ${result.imported} products${result.failed ? `, ${result.failed} failed` : ""}` });
      window.location.reload();
    } catch { toast({ title: "Import failed", variant: "destructive" }); }
    if (csvRef.current) csvRef.current.value = "";
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
          <p className="text-muted-foreground mt-1">Manage your products and stock levels.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <input ref={csvRef} type="file" accept=".csv" className="hidden" onChange={handleCSVImport} />
          <Button variant="outline" onClick={() => csvRef.current?.click()} className="gap-2" data-testid="button-import-csv">
            <Upload className="w-4 h-4" /> Import CSV
          </Button>
          <Button variant="outline" onClick={exportCSV} className="gap-2" data-testid="button-export-csv">
            <Download className="w-4 h-4" /> Export
          </Button>
          <Button onClick={() => { setSelectedProduct(null); setDialogOpen(true); }} className="gap-2" data-testid="button-add-product">
            <Plus className="w-4 h-4" /> Add Product
          </Button>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-muted/10">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search name, SKU, barcode..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="pl-9 rounded-xl"
              data-testid="input-inventory-search"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-semibold w-8"></TableHead>
                <TableHead className="font-semibold">Product</TableHead>
                <TableHead className="font-semibold hidden md:table-cell">SKU / Barcode</TableHead>
                <TableHead className="font-semibold hidden sm:table-cell">Category</TableHead>
                <TableHead className="font-semibold text-right">Stock</TableHead>
                <TableHead className="font-semibold text-right hidden sm:table-cell">Price</TableHead>
                <TableHead className="font-semibold text-center">Status</TableHead>
                <TableHead className="w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((_, j) => <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>)}
                </TableRow>
              )) : filtered?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-48 text-center text-muted-foreground">
                    <Plus className="w-8 h-8 mx-auto mb-2 opacity-20" />
                    <p>No products found. Try a different search or add a new product.</p>
                  </TableCell>
                </TableRow>
              ) : filtered?.map(product => {
                const status = getStatus(product.stockLevel);
                return (
                  <TableRow key={product.id} className="group hover:bg-muted/30 transition-colors" data-testid={`row-product-${product.id}`}>
                    <TableCell className="pl-4">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt={product.name} className="w-8 h-8 rounded-lg object-cover" />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-muted-foreground text-xs font-bold">
                          {product.name.charAt(0)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium py-4">{product.name}</TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                      <div>{product.sku}</div>
                      {product.barcode && <div className="text-xs opacity-60">{product.barcode}</div>}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground">{product.category}</TableCell>
                    <TableCell className="text-right font-medium">{product.stockLevel}</TableCell>
                    <TableCell className="text-right text-muted-foreground hidden sm:table-cell">{formatPrice(product.price)}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className={`font-medium border ${status.class}`}>{status.label}</Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0 rounded-lg opacity-0 group-hover:opacity-100">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44 rounded-xl">
                          <DropdownMenuItem onClick={() => { setSelectedProduct(product); setDialogOpen(true); }} className="gap-2 cursor-pointer">
                            <Edit2 className="w-4 h-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setSelectedProduct(product); setRestockOpen(true); }} className="gap-2 cursor-pointer">
                            <PackagePlus className="w-4 h-4" /> Restock
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => { setSelectedProduct(product); setDeleteOpen(true); }} className="gap-2 cursor-pointer text-destructive focus:text-destructive">
                            <Trash2 className="w-4 h-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <div className="p-4 border-t border-border/50 bg-muted/10 flex items-center justify-between text-sm text-muted-foreground">
          <span>Showing <strong>{filtered?.length || 0}</strong> of <strong>{products?.length || 0}</strong> items</span>
          <span className="text-xs">Tip: search by barcode for quick lookup</span>
        </div>
      </div>

      <ProductDialog open={dialogOpen} onOpenChange={setDialogOpen} product={selectedProduct} />
      <DeleteDialog open={deleteOpen} onOpenChange={setDeleteOpen} product={selectedProduct} />
      <RestockDialog open={restockOpen} onOpenChange={setRestockOpen} product={selectedProduct} />
    </div>
  );
}
