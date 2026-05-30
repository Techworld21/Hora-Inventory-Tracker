import { useState } from "react";
import { usePurchaseOrders, useCreatePurchaseOrder, useReceivePurchaseOrder, useCancelPurchaseOrder } from "@/hooks/use-purchase-orders";
import { useSuppliers } from "@/hooks/use-suppliers";
import { useProducts } from "@/hooks/use-products";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Plus, Minus, ShoppingCart, CheckCircle, X, ClipboardList } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-900/30",
  received: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30",
  cancelled: "bg-muted text-muted-foreground",
};

export default function PurchaseOrders() {
  const { data: orders, isLoading } = usePurchaseOrders();
  const { data: suppliers } = useSuppliers();
  const { data: products } = useProducts();
  const { mutate: createOrder, isPending: creating } = useCreatePurchaseOrder();
  const { mutate: receiveOrder, isPending: receiving } = useReceivePurchaseOrder();
  const { mutate: cancelOrder } = useCancelPurchaseOrder();
  const { toast } = useToast();

  const [addOpen, setAddOpen] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<{ productId: number; productName: string; quantity: number; costPrice: string }[]>([]);

  const addItem = (productId: string) => {
    const product = products?.find(p => String(p.id) === productId);
    if (!product) return;
    if (items.find(i => i.productId === product.id)) return;
    setItems(prev => [...prev, { productId: product.id, productName: product.name, quantity: 1, costPrice: ((product.price * 0.7) / 100).toFixed(2) }]);
  };

  const updateItem = (idx: number, field: string, value: any) => {
    setItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const removeItem = (idx: number) => setItems(prev => prev.filter((_, i) => i !== idx));

  const totalCost = items.reduce((a, i) => a + (parseFloat(i.costPrice) || 0) * i.quantity, 0);

  const handleCreate = () => {
    if (!supplierId || items.length === 0) return;
    const supplier = suppliers?.find(s => String(s.id) === supplierId);
    if (!supplier) return;
    createOrder({ supplierId: supplier.id, supplierName: supplier.name, notes, items: items.map(i => ({ productId: i.productId, productName: i.productName, quantity: i.quantity, costPrice: parseFloat(i.costPrice) })) }, {
      onSuccess: () => { setAddOpen(false); setSupplierId(""); setNotes(""); setItems([]); }
    });
  };

  const handleReceive = (id: number) => {
    receiveOrder(id, { onSuccess: () => toast({ title: "Purchase order received", description: "Stock levels have been updated." }) });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Purchase Orders</h1>
          <p className="text-muted-foreground mt-1">Create and track restocking orders from suppliers.</p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-2" data-testid="button-create-po"><Plus className="w-4 h-4" /> New Order</Button>
      </div>

      <div className="grid gap-4">
        {isLoading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />) :
          orders?.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="font-medium text-foreground">No purchase orders</p>
              <p className="text-sm mt-1">Create your first order to restock inventory.</p>
            </div>
          ) : orders?.map((order: any) => (
            <Card key={order.id} className="rounded-xl border-border/50" data-testid={`card-order-${order.id}`}>
              <CardHeader className="py-3 px-4 border-b border-border/50">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-base">PO #{order.id}</CardTitle>
                    <Badge className={`text-xs capitalize ${statusColors[order.status]}`}>{order.status}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">{format(new Date(order.createdAt), "MMM d, yyyy")}</span>
                    {order.status === "pending" && (
                      <>
                        <Button size="sm" variant="outline" className="gap-1.5 text-xs h-7" onClick={() => handleReceive(order.id)} disabled={receiving}>
                          <CheckCircle className="w-3.5 h-3.5" /> Mark Received
                        </Button>
                        <Button size="sm" variant="ghost" className="gap-1.5 text-xs h-7 text-muted-foreground" onClick={() => cancelOrder(order.id)}>
                          <X className="w-3.5 h-3.5" /> Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium">{order.supplierName}</p>
                  <p className="text-sm font-bold">${(order.totalAmount / 100).toFixed(2)}</p>
                </div>
                <div className="space-y-1">
                  {order.items?.map((item: any) => (
                    <div key={item.id} className="flex justify-between text-xs text-muted-foreground">
                      <span>{item.productName} × {item.quantity}</span>
                      <span>${((item.costPrice * item.quantity) / 100).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                {order.notes && <p className="text-xs text-muted-foreground mt-2 italic">{order.notes}</p>}
              </CardContent>
            </Card>
          ))
        }
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>New Purchase Order</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Supplier *</Label>
              <Select value={supplierId} onValueChange={setSupplierId}>
                <SelectTrigger><SelectValue placeholder="Select supplier" /></SelectTrigger>
                <SelectContent>{suppliers?.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Add Products</Label>
              <Select onValueChange={addItem} value="">
                <SelectTrigger><SelectValue placeholder="Select a product to add..." /></SelectTrigger>
                <SelectContent>{products?.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            {items.length > 0 && (
              <div className="space-y-2 border border-border/50 rounded-lg p-3">
                {items.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="flex-1 text-sm truncate">{item.productName}</span>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => updateItem(idx, "quantity", Math.max(1, item.quantity - 1))}><Minus className="w-2.5 h-2.5" /></Button>
                      <span className="w-6 text-center text-xs">{item.quantity}</span>
                      <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => updateItem(idx, "quantity", item.quantity + 1)}><Plus className="w-2.5 h-2.5" /></Button>
                    </div>
                    <Input className="w-20 h-7 text-xs" type="number" step="0.01" min="0" placeholder="Cost" value={item.costPrice} onChange={e => updateItem(idx, "costPrice", e.target.value)} />
                    <button onClick={() => removeItem(idx)} className="text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
                <Separator />
                <div className="flex justify-between text-sm font-bold pt-1">
                  <span>Total Cost</span><span>${totalCost.toFixed(2)}</span>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Input placeholder="Delivery instructions, terms..." value={notes} onChange={e => setNotes(e.target.value)} />
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button className="flex-1 gap-2" onClick={handleCreate} disabled={creating || !supplierId || items.length === 0}>
                <ShoppingCart className="w-4 h-4" />{creating ? "Creating..." : "Create Order"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
