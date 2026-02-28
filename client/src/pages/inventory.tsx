import { useState } from "react";
import { useProducts } from "@/hooks/use-products";
import { ProductDialog } from "@/components/products/product-dialog";
import { DeleteDialog } from "@/components/products/delete-dialog";
import type { Product } from "@shared/schema";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, MoreHorizontal, Edit2, Trash2, Filter } from "lucide-react";
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

export default function Inventory() {
  const { data: products, isLoading } = useProducts();
  const [search, setSearch] = useState("");
  
  // Dialog States
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Derived filtered products
  const filteredProducts = products?.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.sku.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  const formatPrice = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  const getStatusColor = (stockLevel: number, dbStatus: string) => {
    if (stockLevel === 0) return "bg-destructive/15 text-destructive hover:bg-destructive/20 border-destructive/20";
    if (stockLevel <= 10) return "bg-warning/15 text-warning-foreground hover:bg-warning/20 border-warning/20";
    return "bg-success/15 text-success-foreground hover:bg-success/20 border-success/20";
  };

  const getStatusLabel = (stockLevel: number) => {
    if (stockLevel === 0) return "Out of Stock";
    if (stockLevel <= 10) return "Low Stock";
    return "In Stock";
  };

  const openEdit = (product: Product) => {
    setSelectedProduct(product);
    setDialogOpen(true);
  };

  const openCreate = () => {
    setSelectedProduct(null);
    setDialogOpen(true);
  };

  const openDelete = (product: Product) => {
    setSelectedProduct(product);
    setDeleteOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
          <p className="text-muted-foreground mt-1">Manage your products and stock levels.</p>
        </div>
        <Button onClick={openCreate} className="rounded-xl shadow-md hover:shadow-lg transition-all h-10 px-5">
          <Plus className="w-4 h-4 mr-2" /> Add New Item
        </Button>
      </div>

      <div className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-border/50 flex flex-col sm:flex-row gap-3 items-center justify-between bg-muted/10">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search products, SKUs..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-background rounded-xl border-border/50 focus-visible:ring-primary/20"
            />
          </div>
          <Button variant="outline" className="w-full sm:w-auto rounded-xl gap-2 text-muted-foreground bg-background">
            <Filter className="w-4 h-4" /> Filter
          </Button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-semibold">Product Details</TableHead>
                <TableHead className="font-semibold">SKU</TableHead>
                <TableHead className="font-semibold">Category</TableHead>
                <TableHead className="font-semibold text-right">Stock</TableHead>
                <TableHead className="font-semibold text-right">Unit Price</TableHead>
                <TableHead className="font-semibold text-center">Status</TableHead>
                <TableHead className="w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-12 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 mx-auto rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8 rounded-md" /></TableCell>
                  </TableRow>
                ))
              ) : filteredProducts?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <Package className="w-10 h-10 mb-3 opacity-20" />
                      <p className="font-medium text-foreground">No products found</p>
                      <p className="text-sm mt-1">Try adjusting your search or add a new product.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredProducts?.map((product) => (
                  <TableRow key={product.id} className="group hover:bg-muted/30 transition-colors">
                    <TableCell className="font-medium text-foreground py-4">
                      {product.name}
                      <div className="text-xs text-muted-foreground font-normal sm:hidden mt-1">SKU: {product.sku}</div>
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden sm:table-cell">{product.sku}</TableCell>
                    <TableCell className="text-muted-foreground">{product.category}</TableCell>
                    <TableCell className="text-right font-medium">{product.stockLevel}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{formatPrice(product.price)}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className={`font-medium border ${getStatusColor(product.stockLevel, product.status)}`}>
                        {getStatusLabel(product.stockLevel)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40 rounded-xl border-border/50 shadow-md">
                          <DropdownMenuItem onClick={() => openEdit(product)} className="cursor-pointer gap-2 rounded-lg">
                            <Edit2 className="w-4 h-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openDelete(product)} className="cursor-pointer gap-2 text-destructive focus:text-destructive focus:bg-destructive/10 rounded-lg">
                            <Trash2 className="w-4 h-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        
        {/* Pagination mock */}
        <div className="p-4 border-t border-border/50 bg-muted/10 flex items-center justify-between text-sm text-muted-foreground">
          <div>Showing <strong>{filteredProducts?.length || 0}</strong> items</div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled className="rounded-lg h-8">Previous</Button>
            <Button variant="outline" size="sm" disabled className="rounded-lg h-8">Next</Button>
          </div>
        </div>
      </div>

      <ProductDialog 
        open={dialogOpen} 
        onOpenChange={setDialogOpen} 
        product={selectedProduct} 
      />

      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        product={selectedProduct}
      />
    </div>
  );
}
