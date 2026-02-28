import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";

interface Receipt {
  sale: {
    id: number;
    customerName: string;
    totalAmount: number;
    taxAmount: number;
    createdAt: string;
  };
  items: {
    productName: string;
    quantity: number;
    price: number;
  }[];
  store: {
    name: string;
    address: string;
    phone: string;
  };
}

export function ReceiptModal({ receipt, open, onOpenChange }: { receipt: Receipt, open: boolean, onOpenChange: (open: boolean) => void }) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md print:shadow-none print:border-none">
        <div id="receipt-content" className="p-4 space-y-4">
          <div className="text-center">
            <h2 className="text-xl font-bold">{receipt.store.name}</h2>
            <p className="text-sm text-muted-foreground">{receipt.store.address}</p>
            <p className="text-sm text-muted-foreground">{receipt.store.phone}</p>
          </div>
          
          <div className="border-t border-b py-2 space-y-1">
            <div className="flex justify-between text-sm">
              <span>Receipt #: {receipt.sale.id}</span>
              <span>{format(new Date(receipt.sale.createdAt), "dd/MM/yyyy HH:mm")}</span>
            </div>
            <p className="text-sm">Customer: {receipt.sale.customerName}</p>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {receipt.items.map((item, i) => (
                <TableRow key={i}>
                  <TableCell>{item.productName}</TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">${(item.price / 100).toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="space-y-1 border-t pt-2">
            <div className="flex justify-between text-sm">
              <span>Subtotal:</span>
              <span>${((receipt.sale.totalAmount - receipt.sale.taxAmount) / 100).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Tax (10%):</span>
              <span>${(receipt.sale.taxAmount / 100).toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg">
              <span>Total:</span>
              <span>${(receipt.sale.totalAmount / 100).toFixed(2)}</span>
            </div>
          </div>

          <div className="text-center text-xs text-muted-foreground pt-4 print:hidden">
            <p>Thank you for your business!</p>
          </div>
        </div>

        <div className="flex gap-2 justify-end print:hidden">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button onClick={handlePrint}>Print Receipt</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
