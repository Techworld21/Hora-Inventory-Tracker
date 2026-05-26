import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PackagePlus } from "lucide-react";
import type { Product } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  product: Product | null;
}

export function RestockDialog({ open, onOpenChange, product }: Props) {
  const [quantity, setQuantity] = useState("10");
  const [isPending, setIsPending] = useState(false);
  const { toast } = useToast();
  const qc = useQueryClient();

  const handleRestock = async () => {
    if (!product || !quantity) return;
    const qty = parseInt(quantity);
    if (isNaN(qty) || qty <= 0) return;
    setIsPending(true);
    try {
      const res = await fetch(buildUrl(api.products.restock.path, { id: product.id }), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: qty }),
        credentials: "include",
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      qc.invalidateQueries({ queryKey: [api.products.list.path] });
      qc.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
      qc.invalidateQueries({ queryKey: [api.dashboard.activities.path] });
      toast({ title: `Restocked +${qty} units`, description: `${product.name} now has ${product.stockLevel + qty} in stock.` });
      onOpenChange(false);
      setQuantity("10");
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setIsPending(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-primary" /> Restock Product
          </DialogTitle>
          <DialogDescription>
            Add stock to <strong>{product?.name}</strong>. Current stock: <strong>{product?.stockLevel}</strong>.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label>Quantity to Add</Label>
            <Input
              type="number" min="1" value={quantity}
              onChange={e => setQuantity(e.target.value)}
              placeholder="e.g. 50"
              data-testid="input-restock-quantity"
            />
          </div>
          {quantity && parseInt(quantity) > 0 && (
            <p className="text-sm text-muted-foreground">
              New stock level: <strong className="text-foreground">{(product?.stockLevel || 0) + parseInt(quantity)}</strong>
            </p>
          )}
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleRestock} disabled={isPending || !quantity || parseInt(quantity) <= 0} data-testid="button-confirm-restock">
              {isPending ? "Restocking..." : "Confirm Restock"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
