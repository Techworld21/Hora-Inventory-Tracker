import { useState, useRef, useEffect, useCallback } from "react";
import { useProducts } from "@/hooks/use-products";
import { useCreateSale, useReceipt } from "@/hooks/use-sales";
import { useCustomers } from "@/hooks/use-customers";
import { useCreateReturn } from "@/hooks/use-returns";
import { useValidateDiscount } from "@/hooks/use-discounts";
import { ReceiptModal } from "@/components/sales/receipt-modal";
import type { Product } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Search, Plus, Minus, X, ShoppingCart, Receipt, Tag, CheckCircle2, Barcode,
  CameraIcon, CreditCard, Banknote, Smartphone, Star, RotateCcw, Printer
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useSales } from "@/hooks/use-sales";
import { format } from "date-fns";

interface CartItem { product: Product; quantity: number; }

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "mobile", label: "Mobile Money", icon: Smartphone },
];

export default function Sales() {
  const { data: products, isLoading } = useProducts();
  const { data: customers } = useCustomers();
  const { data: salesHistory } = useSales();
  const { mutateAsync: createSale, isPending } = useCreateSale();
  const { mutate: createReturn, isPending: returning } = useCreateReturn();
  const validateDiscount = useValidateDiscount();
  const { toast } = useToast();

  const [tab, setTab] = useState<"pos" | "history">("pos");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerId, setCustomerId] = useState<number | undefined>();
  const [discountCode, setDiscountCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<any>(null);
  const [discountLoading, setDiscountLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [redeemPoints, setRedeemPoints] = useState(false);
  const [pointsToRedeem, setPointsToRedeem] = useState(0);
  const [receiptSaleId, setReceiptSaleId] = useState<number | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnSale, setReturnSale] = useState<any>(null);
  const [returnReason, setReturnReason] = useState("");
  const [returnItems, setReturnItems] = useState<any[]>([]);
  const { data: receipt } = useReceipt(receiptSaleId);
  const searchRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanIntervalRef = useRef<number>();

  const selectedCustomer = customers?.find((c: any) => c.id === customerId);
  const availablePoints = selectedCustomer?.loyaltyPoints ?? 0;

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
  const loyaltyDiscount = redeemPoints ? Math.min(pointsToRedeem, Math.max(0, subtotal - discountAmount)) : 0;
  const totalDiscount = discountAmount + loyaltyDiscount;
  const taxBase = subtotal - totalDiscount;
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
    if (val === "__walkin__") { setCustomerId(undefined); setCustomerName(""); setRedeemPoints(false); setPointsToRedeem(0); return; }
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
        paymentMethod,
        loyaltyPointsToRedeem: redeemPoints ? pointsToRedeem : 0,
        items: cart.map(i => ({ productId: i.product.id, quantity: i.quantity })),
      });
      setReceiptSaleId(sale.id);
      setReceiptOpen(true);
      setCart([]); setCustomerName(""); setCustomerId(undefined);
      setDiscountCode(""); setAppliedDiscount(null);
      setRedeemPoints(false); setPointsToRedeem(0);
    } catch {}
  };

  // Camera barcode scanner
  const startScanner = async () => {
    setScannerOpen(true);
  };

  const stopScanner = useCallback(() => {
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach(t => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setScannerOpen(false);
  }, []);

  useEffect(() => {
    if (!scannerOpen) return;
    let active = true;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!active) { stream.getTracks().forEach(t => t.stop()); return; }
        if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }
        if ("BarcodeDetector" in window) {
          const detector = new (window as any).BarcodeDetector({ formats: ["ean_13", "ean_8", "code_128", "code_39", "upc_a", "upc_e", "qr_code"] });
          scanIntervalRef.current = window.setInterval(async () => {
            if (!videoRef.current || videoRef.current.readyState < 2) return;
            try {
              const barcodes = await detector.detect(videoRef.current);
              if (barcodes.length > 0) {
                const val = barcodes[0].rawValue;
                const product = products?.find(p => p.barcode === val && p.stockLevel > 0);
                if (product) { addToCart(product); stopScanner(); toast({ title: `Added: ${product.name}` }); }
                else { toast({ title: `Barcode: ${val}`, description: "Product not found", variant: "destructive" }); }
              }
            } catch {}
          }, 400);
        }
      } catch { toast({ title: "Camera access denied", variant: "destructive" }); setScannerOpen(false); }
    })();
    return () => { active = false; };
  }, [scannerOpen]);

  // PDF invoice print
  const handlePrint = () => {
    if (!receipt) return;
    const w = window.open("", "_blank");
    if (!w) return;
    const { sale, items, store } = receipt;
    w.document.write(`<html><head><title>Invoice #${sale.id}</title><style>body{font-family:monospace;padding:20px;max-width:400px}h2{margin:0}table{width:100%;border-collapse:collapse}td,th{padding:4px 0;text-align:left}th{border-bottom:1px solid #ccc}.right{text-align:right}.total{font-weight:bold;font-size:1.1em}</style></head><body>
      <h2>${store?.name || "Store"}</h2><p>${store?.address || ""}</p><hr>
      <p><b>Invoice #${sale.id}</b><br>Date: ${format(new Date(sale.createdAt), "MMM d, yyyy h:mm a")}<br>Customer: ${sale.customerName}<br>Payment: ${sale.paymentMethod || "cash"}</p><hr>
      <table><thead><tr><th>Item</th><th>Qty</th><th class="right">Price</th></tr></thead><tbody>
      ${items.map((i: any) => `<tr><td>${i.productName}</td><td>${i.quantity}</td><td class="right">$${((i.price * i.quantity) / 100).toFixed(2)}</td></tr>`).join("")}
      </tbody></table><hr>
      ${sale.discountAmount > 0 ? `<p>Discount: -$${(sale.discountAmount / 100).toFixed(2)}</p>` : ""}
      ${sale.taxAmount > 0 ? `<p>Tax: $${(sale.taxAmount / 100).toFixed(2)}</p>` : ""}
      <p class="total">Total: $${(sale.totalAmount / 100).toFixed(2)}</p>
      ${sale.loyaltyPointsEarned > 0 ? `<p>Points earned: ${sale.loyaltyPointsEarned} pts</p>` : ""}
      <p style="text-align:center;margin-top:20px">Thank you!</p>
    </body></html>`);
    w.document.close();
    w.focus();
    w.print();
  };

  // Return flow
  const openReturn = (sale: any) => {
    setReturnSale(sale);
    setReturnItems([]);
    setReturnReason("");
    setReturnOpen(true);
  };

  const handleCreateReturn = () => {
    if (!returnSale || returnItems.length === 0 || !returnReason) return;
    createReturn({ saleId: returnSale.id, reason: returnReason, items: returnItems }, {
      onSuccess: () => { setReturnOpen(false); toast({ title: "Return processed", description: "Stock has been restored." }); }
    });
  };

  const statusColors: Record<string, string> = {
    completed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30",
    refunded: "bg-orange-100 text-orange-700 dark:bg-orange-900/30",
    cancelled: "bg-muted text-muted-foreground",
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-500 pb-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Point of Sale</h1>
          <p className="text-muted-foreground mt-1">Create sales and manage your cash register.</p>
        </div>
        <div className="flex gap-2">
          <Button variant={tab === "pos" ? "default" : "outline"} size="sm" onClick={() => setTab("pos")} className="gap-1.5"><ShoppingCart className="w-3.5 h-3.5" />POS</Button>
          <Button variant={tab === "history" ? "default" : "outline"} size="sm" onClick={() => setTab("history")} className="gap-1.5"><Receipt className="w-3.5 h-3.5" />History</Button>
        </div>
      </div>

      {tab === "history" ? (
        <div className="grid gap-3">
          {!salesHistory ? <Skeleton className="h-24 rounded-xl" /> : salesHistory.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground"><Receipt className="w-10 h-10 mx-auto mb-3 opacity-20" /><p>No sales yet</p></div>
          ) : salesHistory.map((sale: any) => (
            <Card key={sale.id} className="rounded-xl border-border/50">
              <CardContent className="flex items-center gap-4 py-3 px-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">Sale #{sale.id}</span>
                    <Badge className={`text-xs capitalize ${statusColors[sale.status] || ""}`}>{sale.status}</Badge>
                    <Badge variant="outline" className="text-xs capitalize">{sale.paymentMethod || "cash"}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{sale.customerName} · {format(new Date(sale.createdAt), "MMM d, h:mm a")}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-sm">${(sale.totalAmount / 100).toFixed(2)}</p>
                  {sale.loyaltyPointsEarned > 0 && <p className="text-xs text-amber-600">+{sale.loyaltyPointsEarned} pts</p>}
                </div>
                {sale.status === "completed" && (
                  <Button variant="outline" size="sm" className="gap-1.5 text-xs h-7 flex-shrink-0" onClick={() => openReturn(sale)}>
                    <RotateCcw className="w-3 h-3" />Return
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Product Grid */}
          <div className="lg:col-span-3 space-y-3">
            <div className="relative flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Barcode className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  ref={searchRef}
                  placeholder="Search or scan barcode..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  className="pl-9 pr-9 rounded-xl"
                  data-testid="input-product-search"
                  autoFocus
                />
              </div>
              <Button variant="outline" size="icon" className="rounded-xl flex-shrink-0" onClick={startScanner} title="Camera barcode scanner" data-testid="button-camera-scanner">
                <CameraIcon className="w-4 h-4" />
              </Button>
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
                      <div className="min-w-0">
                        <p className="font-medium text-sm line-clamp-2 leading-tight">{product.name}</p>
                        {product.variant && <p className="text-[10px] text-muted-foreground">{product.variant}</p>}
                      </div>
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

          {/* Cart */}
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
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}{c.loyaltyPoints > 0 ? ` (${c.loyaltyPoints} pts)` : ""}</SelectItem>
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

                {/* Loyalty Points */}
                {customerId && availablePoints > 0 && (
                  <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/20 rounded-lg px-3 py-2">
                    <Checkbox id="redeem" checked={redeemPoints} onCheckedChange={(v) => { setRedeemPoints(!!v); if (!v) setPointsToRedeem(0); }} />
                    <label htmlFor="redeem" className="text-xs text-amber-700 dark:text-amber-400 flex-1 cursor-pointer">
                      <span className="flex items-center gap-1"><Star className="w-3 h-3" />Redeem {availablePoints} pts (${(availablePoints / 100).toFixed(2)} off)</span>
                    </label>
                    {redeemPoints && (
                      <Input
                        type="number" min="1" max={availablePoints} step="1"
                        value={pointsToRedeem || ""}
                        onChange={e => setPointsToRedeem(Math.min(availablePoints, parseInt(e.target.value) || 0))}
                        className="h-7 w-20 text-xs"
                        placeholder={String(availablePoints)}
                      />
                    )}
                  </div>
                )}

                {/* Payment Method */}
                <div className="flex gap-1">
                  {PAYMENT_METHODS.map(({ value, label, icon: Icon }) => (
                    <button
                      key={value}
                      onClick={() => setPaymentMethod(value)}
                      className={`flex-1 flex items-center justify-center gap-1 h-8 rounded-lg text-xs border transition-all ${paymentMethod === value ? "bg-primary text-primary-foreground border-primary" : "border-border/50 text-muted-foreground hover:border-primary/40"}`}
                      data-testid={`button-payment-${value}`}
                    >
                      <Icon className="w-3 h-3" />{label}
                    </button>
                  ))}
                </div>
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
                          {item.product.variant && <p className="text-[10px] text-muted-foreground">{item.product.variant}</p>}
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
                    <span className="flex-1 font-medium text-xs">{appliedDiscount.code} — {appliedDiscount.type === "percentage" ? `${appliedDiscount.value}% off` : `$${(appliedDiscount.value / 100).toFixed(2)} off`}</span>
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
                    <Button size="sm" variant="outline" className="h-8 text-xs px-3" onClick={handleApplyDiscount} disabled={discountLoading || !discountCode}>Apply</Button>
                  </div>
                )}
              </div>

              {/* Totals */}
              <div className="border-t border-border/50 px-3 py-3 space-y-1.5">
                <div className="flex justify-between text-xs text-muted-foreground"><span>Subtotal</span><span>${(subtotal / 100).toFixed(2)}</span></div>
                {discountAmount > 0 && <div className="flex justify-between text-xs text-emerald-600"><span>Discount</span><span>-${(discountAmount / 100).toFixed(2)}</span></div>}
                {loyaltyDiscount > 0 && <div className="flex justify-between text-xs text-amber-600"><span>Loyalty ({pointsToRedeem} pts)</span><span>-${(loyaltyDiscount / 100).toFixed(2)}</span></div>}
                <div className="flex justify-between text-xs text-muted-foreground"><span>Tax</span><span>${(tax / 100).toFixed(2)}</span></div>
                <Separator className="my-1" />
                <div className="flex justify-between font-bold"><span>Total</span><span>${(total / 100).toFixed(2)}</span></div>
                {customerId && cart.length > 0 && <p className="text-xs text-amber-600 text-center flex items-center justify-center gap-1"><Star className="w-3 h-3" />Will earn ~{Math.floor(total / 100)} loyalty pts</p>}
                <Button className="w-full gap-2 mt-2 h-10 text-sm" onClick={handleCompleteSale} disabled={cart.length === 0 || isPending} data-testid="button-complete-sale">
                  <Receipt className="w-4 h-4" />{isPending ? "Processing..." : "Complete Sale"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <ReceiptModal
        receipt={receipt}
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
        onPrint={handlePrint}
      />

      {/* Camera Scanner Dialog */}
      <Dialog open={scannerOpen} onOpenChange={o => { if (!o) stopScanner(); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><CameraIcon className="w-4 h-4" />Camera Scanner</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="relative bg-black rounded-lg overflow-hidden" style={{ aspectRatio: "4/3" }}>
              <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="border-2 border-primary w-3/4 h-1/2 rounded-lg opacity-70" />
              </div>
            </div>
            {"BarcodeDetector" in window
              ? <p className="text-xs text-center text-muted-foreground">Point camera at a barcode to scan</p>
              : <p className="text-xs text-center text-destructive">BarcodeDetector not supported in this browser. Try Chrome on Android.</p>
            }
            <Button variant="outline" className="w-full" onClick={stopScanner}>Cancel</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Return Dialog */}
      <Dialog open={returnOpen} onOpenChange={setReturnOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><RotateCcw className="w-4 h-4" />Process Return</DialogTitle></DialogHeader>
          {returnSale && (
            <div className="space-y-4 mt-2">
              <p className="text-sm text-muted-foreground">Sale #{returnSale.id} — {returnSale.customerName}</p>
              <div className="space-y-1.5">
                <Label>Return Reason *</Label>
                <Textarea placeholder="Defective, wrong item, customer changed mind..." value={returnReason} onChange={e => setReturnReason(e.target.value)} className="resize-none h-20" />
              </div>
              <div className="space-y-2">
                <Label>Items to Return</Label>
                <p className="text-xs text-muted-foreground">For this demo, returning all items from the sale.</p>
                <div className="bg-muted/30 rounded-lg p-3 text-sm">
                  <p className="text-muted-foreground">Total refund: <span className="font-bold text-foreground">${(returnSale.totalAmount / 100).toFixed(2)}</span></p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setReturnOpen(false)}>Cancel</Button>
                <Button variant="destructive" className="flex-1 gap-2" disabled={!returnReason || returning}
                  onClick={() => {
                    createReturn({
                      saleId: returnSale.id,
                      reason: returnReason,
                      items: [{ productId: 0, productName: "Full Return", quantity: 1, priceAtReturn: returnSale.totalAmount }],
                    }, { onSuccess: () => { setReturnOpen(false); toast({ title: "Return processed" }); } });
                  }}>
                  <RotateCcw className="w-4 h-4" />{returning ? "Processing..." : "Process Return"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
