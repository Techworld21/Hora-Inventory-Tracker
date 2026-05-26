import { useState } from "react";
import { useProducts } from "@/hooks/use-products";
import { useCreateSale, useReceipt } from "@/hooks/use-sales";
import { ReceiptModal } from "@/components/sales/receipt-modal";
import type { Product } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, Plus, Minus, Trash2, ShoppingCart, Receipt, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface CartItem { product: Product; quantity: number; }

export default function Sales() {
  const { data: products, isLoading } = useProducts();
  const { mutateAsync: createSale, isPending } = useCreateSale();

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [receiptSaleId, setReceiptSaleId] = useState<number | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const { data: receipt } = useReceipt(receiptSaleId);

  const filtered = products?.filter(p =>
    p.stockLevel > 0 &&
    (p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()))
  );

  const addToCart = (product: Product) => {
    setCart(c => {
      const existing = c.find(i => i.product.id === product.id);
      if (existing) return c.map(i => i.product.id === product.id ? { ...i, quantity: Math.min(i.quantity + 1, product.stockLevel) } : i);
      return [...c, { product, quantity: 1 }];
    });
  };

  const updateQty = (id: number, qty: number) => {
    setCart(c => qty <= 0 ? c.filter(i => i.product.id !== id) : c.map(i => i.product.id === id ? { ...i, quantity: qty } : i));
  };

  const removeFromCart = (id: number) => setCart(c => c.filter(i => i.product.id !== id));

  const subtotal = cart.reduce((acc, i) => acc + (i.product.price * i.quantity), 0);
  const tax = Math.round(subtotal * 0.1);
  const total = subtotal + tax;

  const handleCompleteSale = async () => {
    if (cart.length === 0) return;
    try {
      const sale = await createSale({
        customerName: customerName || undefined,
        items: cart.map(i => ({ productId: i.product.id, quantity: i.quantity })),
      });
      setReceiptSaleId(sale.id);
      setReceiptOpen(true);
      setCart([]);
      setCustomerName("");
    } catch {}
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Point of Sale</h1>
        <p className="text-muted-foreground mt-1">Create a sale and issue a receipt.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Product Grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {isLoading ? Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            )) : filtered?.map(product => (
              <button
                key={product.id}
                onClick={() => addToCart(product)}
                data-testid={`card-product-${product.id}`}
                className="bg-card border border-border/50 rounded-xl p-3 text-left hover-elevate transition-all space-y-1 cursor-pointer"
              >
                <p className="font-medium text-sm line-clamp-2">{product.name}</p>
                <p className="text-xs text-muted-foreground">{product.sku}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="font-bold text-sm text-primary">${(product.price / 100).toFixed(2)}</span>
                  <Badge variant="outline" className="text-xs">{product.stockLevel} left</Badge>
                </div>
              </button>
            ))}
            {!isLoading && filtered?.length === 0 && (
              <div className="col-span-full text-center py-8 text-muted-foreground">No in-stock products found</div>
            )}
          </div>
        </div>

        {/* Cart */}
        <Card className="rounded-2xl border-border/50 shadow-sm flex flex-col max-h-[600px]">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-primary" />
              Cart {cart.length > 0 && <Badge className="ml-auto">{cart.reduce((a, i) => a + i.quantity, 0)}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col flex-1 overflow-hidden p-0">
            <div className="p-4 border-b border-border/50">
              <Input
                placeholder="Customer name (optional)"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                className="rounded-xl"
                data-testid="input-customer-name"
              />
            </div>
            <ScrollArea className="flex-1 p-4">
              {cart.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-20" />
                  <p className="text-sm">Add products to start a sale</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map(item => (
                    <div key={item.product.id} className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{item.product.name}</p>
                        <p className="text-xs text-muted-foreground">${(item.product.price / 100).toFixed(2)} each</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => updateQty(item.product.id, item.quantity - 1)}>
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => updateQty(item.product.id, item.quantity + 1)}>
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>
                      <span className="text-sm font-bold w-16 text-right">${((item.product.price * item.quantity) / 100).toFixed(2)}</span>
                      <button onClick={() => removeFromCart(item.product.id)} className="text-muted-foreground hover-elevate rounded p-1">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
            <div className="border-t border-border/50 p-4 space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Subtotal</span><span>${(subtotal / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Tax (10%)</span><span>${(tax / 100).toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-base">
                <span>Total</span><span>${(total / 100).toFixed(2)}</span>
              </div>
              <Button
                className="w-full gap-2 mt-1 h-11"
                onClick={handleCompleteSale}
                disabled={cart.length === 0 || isPending}
                data-testid="button-complete-sale"
              >
                <Receipt className="w-4 h-4" />
                {isPending ? "Processing..." : "Complete Sale & Issue Receipt"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ReceiptModal receipt={receipt} open={receiptOpen} onOpenChange={setReceiptOpen} />
    </div>
  );
}
