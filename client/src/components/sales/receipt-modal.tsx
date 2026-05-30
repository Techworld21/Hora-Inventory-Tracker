import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { Printer, Mail, X } from "lucide-react";
import { format } from "date-fns";
import { useEmailReceipt } from "@/hooks/use-sales";
import type { SaleWithItems } from "@shared/schema";

interface Props {
  receipt: SaleWithItems | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onPrint?: () => void;
}

export function ReceiptModal({ receipt, open, onOpenChange, onPrint }: Props) {
  const [emailMode, setEmailMode] = useState(false);
  const [email, setEmail] = useState("");
  const { mutate: emailReceipt, isPending } = useEmailReceipt();

  if (!receipt) return null;
  const { sale, items, store } = receipt;
  const subtotal = sale.totalAmount - sale.taxAmount;

  const handlePrint = onPrint ?? (() => window.print());

  const handleEmail = () => {
    if (!email) return;
    emailReceipt({ saleId: sale.id, email });
    setEmailMode(false);
    setEmail("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Receipt #{sale.id}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-sm" id="receipt-printable">
          {/* Store Header */}
          <div className="text-center space-y-0.5">
            <p className="font-bold text-base">{store?.name}</p>
            {store?.address && <p className="text-muted-foreground">{store.address}</p>}
            {store?.phone && <p className="text-muted-foreground">{store.phone}</p>}
          </div>
          <Separator />
          <div className="flex justify-between text-muted-foreground">
            <span>Date: {format(new Date(sale.createdAt), "dd MMM yyyy, h:mm a")}</span>
            <span>#{sale.id}</span>
          </div>
          <p><span className="text-muted-foreground">Customer:</span> {sale.customerName}</p>
          <Separator />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-0">Item</TableHead>
                <TableHead className="text-center">Qty</TableHead>
                <TableHead className="text-right pr-0">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, i) => (
                <TableRow key={i}>
                  <TableCell className="pl-0 py-1.5">{item.productName}</TableCell>
                  <TableCell className="text-center py-1.5">{item.quantity}</TableCell>
                  <TableCell className="text-right pr-0 py-1.5">${((item.price * item.quantity) / 100).toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Separator />
          <div className="space-y-1">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span><span>${(subtotal / 100).toFixed(2)}</span>
            </div>
            {(sale as any).discountAmount > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Discount</span><span>-${((sale as any).discountAmount / 100).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>Tax</span><span>${(sale.taxAmount / 100).toFixed(2)}</span>
            </div>
            {(sale as any).loyaltyPointsEarned > 0 && (
              <div className="flex justify-between text-amber-600 text-xs">
                <span>Loyalty pts earned</span><span>+{(sale as any).loyaltyPointsEarned} pts</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base">
              <span>Total</span><span>${(sale.totalAmount / 100).toFixed(2)}</span>
            </div>
          </div>
          <Separator />
          <p className="text-center text-muted-foreground text-xs">Thank you for your purchase!</p>
        </div>

        {emailMode ? (
          <div className="flex gap-2 mt-2">
            <Input placeholder="customer@email.com" value={email} onChange={e => setEmail(e.target.value)} className="flex-1" />
            <Button onClick={handleEmail} disabled={isPending || !email}>Send</Button>
            <Button variant="ghost" size="icon" onClick={() => setEmailMode(false)}><X className="w-4 h-4" /></Button>
          </div>
        ) : (
          <div className="flex gap-2 mt-2">
            <Button variant="outline" className="flex-1 gap-2" onClick={() => setEmailMode(true)}>
              <Mail className="w-4 h-4" /> Email
            </Button>
            <Button className="flex-1 gap-2" onClick={handlePrint}>
              <Printer className="w-4 h-4" /> Print
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
