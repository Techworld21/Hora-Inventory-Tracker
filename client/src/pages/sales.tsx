import { useState, useRef, useEffect } from "react";
import { useProducts } from "@/hooks/use-products";
import { useCreateSale, useReceipt } from "@/hooks/use-sales";
import { useCustomers } from "@/hooks/use-customers";
import { useValidateDiscount } from "@/hooks/use-discounts";
import { ReceiptModal } from "@/components/sales/receipt-modal";
import type { Product } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, Minus, X, ShoppingCart, Receipt, Tag, CheckCircle2, AlertCircle, Barcode } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

interface CartItem { product: Product; quantity: number; }

export default function Sales() {
  const { data: products, isLoading } = useProducts();
  const { data: customers } = useCustomers();
  const { mutateAsync: createSale, isPending } = useCreateSale();
  const validateDiscount = useValidateDiscount();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerId, setCustomerId] = useState<number | undefined>();
  const [discountCode, setDiscountCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<any>(null);
  const [discountLoading, setDiscountLoading] = useState(false);
  const [receiptSaleId, setReceiptSaleId] = useState<number | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const { data: receipt } = useReceipt(receiptSaleId);
  const searchRef = useRef<HTMLInputElement>(null);

  // Barcode scanner: if scan enters a barcode + Enter
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && search) {
      const byBarcode = products?.find(p => p.barcode === search && p.stockLevel > 0);
      if (byBarcode) { addToCart(byBarcode); setSearch(""); e.preventDefault(); }
    }
  };

  const filtered = products?.filter(p =>
    p.stockLevel > 0 &&
    (p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      (p.barcode && p.barcode.includes(search)))
  );

  const addToCart = (product: Product) => {
    setCart(c => {
      const ex = c.find(i => i.product.id === product.id);
      if (ex) return c.map(i => i.product.id === product.id ? { ...i, quantity: Math.min(i.quantity + 1, product.stockLevel) } : i);
      return [...c, { product, quantity: 1 }];
    });
    setSearch("");
  };

  const updateQty = (id: number, qty: number) => {
    setCart(c => qty <= 0 ? c.filter(i => i.product.id !== id) : c.map(i => i.product.id === id ? { ...i, quantity: qty } : i));
  };

  const subtotal = cart.reduce((acc, i) => acc + i.product.price * i.quantity, 0);
  const discountAmount = appliedDiscount
    ? (appliedDiscount.type === "percentage" ? Math.round(subtotal * appliedDiscount.value / 100) : Math.min(appliedDiscount.value, subtotal))
    : 0;
  const taxBase = subtotal - discountAmount;
  const tax = Math.round(taxBase * 0.1);
  const total = taxBase + tax;

  const handleApplyDiscount = async () => {
    if (!discountCode.trim()) return;
    setDiscountLoading(true);
    try {
      const result = await validateDiscount(discountCode);
      if (result.valid && result.discount) {
        setAppliedDiscount(result.discount);
        toast({ title: `Discount applied: ${result.discount.type === "percentage" ? `${result.discount.value}% off` : `$${(result.discount.value / 100).toFixed(2)} off`}` });
      } else {
        toast({ title: "Invalid discount code", variant: "destructive" });
      }
    } finally { setDiscountLoading(false); }
  };

  const handleCustomerSelect = (val: string) => {
    if (val === "__walkin__") { setCustomerId(undefined); setCustomerName(""); return; }
    const c = customers?.find((c: any) => String(c.id) === val);
    if (c) { setCustomerId(c.id); setCustomerName(c.name); }
  };

  const handleCompleteSale = async () => {
    if (cart.length === 0) return;
    try {
      const sale = await createSale({
        customerName: customerName || undefined,
        customerId,
        discountCode: appliedDiscount ? discountCode : undefined,
        items: cart.map(i => ({ productId: i.product.id, quantity: i.quantity })),
      });
      setReceiptSaleId(sale.id);
      setReceiptOpen(true);
      setCart([]); setCustomerName(""); setCustomerId(undefined);
      setDiscountCode(""); setAppliedDiscount(null);
    } catch {}
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-500 pb-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Point of Sale</h1>
        <p className="text-muted-foreground mt-1">Create a sale and issue a receipt instantly.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Product Grid — 3/5 */}
        <div className="lg:col-span-3 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Barcode className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              ref={searchRef}
              placeholder="Search or scan barcode (press Enter to add)..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="pl-9 pr-9 rounded-xl"
              data-testid="input-product-search"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {isLoading ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />) :
              filtered?.map(product => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  data-testid={`card-product-${product.id}`}
                  className="bg-card border border-border/50 rounded-xl p-3 text-left hover:shadow-md hover:border-primary/30 transition-all space-y-1 cursor-pointer active:scale-95"
                >
                  <div className="flex items-start gap-2">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.name} className="w-8 h-8 rounded-md object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
                        {product.name.charAt(0)}
                      </div>
                    )}
                    <p className="font-medium text-sm line-clamp-2 leading-tight">{product.name}</p>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="font-bold text-sm text-primary">${(product.price / 100).toFixed(2)}</span>
                    <Badge variant="outline" className="text-[10px] h-4">{product.stockLevel} left</Badge>
                  </div>
                </button>
              ))
            }
            {!isLoading && filtered?.length === 0 && (
              <div className="col-span-full text-center py-8 text-muted-foreground">No in-stock products found</div>
            )}
          </div>
        </div>

        {/* Cart — 2/5 */}
        <Card className="lg:col-span-2 rounded-2xl border-border/50 shadow-sm flex flex-col" style={{ maxHeight: "calc(100vh - 140px)" }}>
          <CardHeader className="border-b border-border/50 py-3 px-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShoppingCart className="w-4 h-4 text-primary" />
              Cart
              {cart.length > 0 && <Badge className="ml-auto text-xs">{cart.reduce((a, i) => a + i.quantity, 0)}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col flex-1 overflow-hidden p-0">
            {/* Customer */}
            <div className="p-3 border-b border-border/50 space-y-2">
              <Select onValueChange={handleCustomerSelect} defaultValue="__walkin__">
                <SelectTrigger className="rounded-lg text-sm h-9">
                  <SelectValue placeholder="Walk-in Customer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__walkin__">Walk-in Customer</SelectItem>
                  {customers?.map((c: any) => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!customerId && (
                <Input
                  placeholder="Or type customer name..."
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className="h-9 rounded-lg text-sm"
                  data-testid="input-customer-name"
                />
              )}
            </div>

            {/* Cart Items */}
            <ScrollArea className="flex-1 px-3 py-2">
              {cart.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-20" />
                  <p className="text-sm">Click products to add them</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {cart.map(item => (
                    <div key={item.product.id} className="flex items-center gap-2 py-1">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{item.product.name}</p>
                        <p className="text-xs text-muted-foreground">${(item.product.price / 100).toFixed(2)}</p>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => updateQty(item.product.id, item.quantity - 1)}><Minus className="w-2.5 h-2.5" /></Button>
                        <span className="w-5 text-center text-xs font-medium">{item.quantity}</span>
                        <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => updateQty(item.product.id, item.quantity + 1)}><Plus className="w-2.5 h-2.5" /></Button>
                      </div>
                      <span className="text-xs font-bold w-14 text-right">${((item.product.price * item.quantity) / 100).toFixed(2)}</span>
                      <button onClick={() => updateQty(item.product.id, 0)} className="text-muted-foreground hover:text-foreground"><X className="w-3 h-3" /></button>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            {/* Discount Code */}
            <div className="px-3 py-2 border-t border-border/50">
              {appliedDiscount ? (
                <div className="flex items-center gap-2 text-sm text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 rounded-lg px-3 py-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span className="flex-1 font-medium">{appliedDiscount.code} — {appliedDiscount.type === "percentage" ? `${appliedDiscount.value}% off` : `$${(appliedDiscount.value / 100).toFixed(2)} off`}</span>
                  <button onClick={() => { setAppliedDiscount(null); setDiscountCode(""); }}><X className="w-3.5 h-3.5" /></button>
                </div>
              ) : (
                <div className="flex gap-1.5">
                  <div className="relative flex-1">
                    <Tag className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Discount code"
                      value={discountCode}
                      onChange={e => setDiscountCode(e.target.value.toUpperCase())}
                      onKeyDown={e => e.key === "Enter" && handleApplyDiscount()}
                      className="pl-8 h-8 text-xs rounded-lg font-mono"
                      data-testid="input-discount-code"
                    />
                  </div>
                  <Button size="sm" variant="outline" className="h-8 text-xs px-3" onClick={handleApplyDiscount} disabled={discountLoading || !discountCode}>
                    Apply
                  </Button>
                </div>
              )}
            </div>

            {/* Totals */}
            <div className="border-t border-border/50 px-3 py-3 space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Subtotal</span><span>${(subtotal / 100).toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-xs text-emerald-600">
                  <span>Discount</span><span>-${(discountAmount / 100).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Tax (10%)</span><span>${(tax / 100).toFixed(2)}</span>
              </div>
              <Separator className="my-1" />
              <div className="flex justify-between font-bold">
                <span>Total</span><span>${(total / 100).toFixed(2)}</span>
              </div>
              <Button
                className="w-full gap-2 mt-2 h-10 text-sm"
                onClick={handleCompleteSale}
                disabled={cart.length === 0 || isPending}
                data-testid="button-complete-sale"
              >
                <Receipt className="w-4 h-4" />
                {isPending ? "Processing..." : "Complete Sale"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ReceiptModal receipt={receipt} open={receiptOpen} onOpenChange={setReceiptOpen} />
    </div>
  );
}
