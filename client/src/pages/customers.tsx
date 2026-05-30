import { useState } from "react";
import { useCustomers, useCreateCustomer, useDeleteCustomer } from "@/hooks/use-customers";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { UserPlus, Trash2, Search, Mail, Phone, ShoppingBag, Star } from "lucide-react";
import { format } from "date-fns";

export default function Customers() {
  const { data: customers, isLoading } = useCustomers();
  const { mutate: createCustomer, isPending: creating } = useCreateCustomer();
  const { mutate: deleteCustomer } = useDeleteCustomer();

  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });

  const filtered = customers?.filter((c: any) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase()) ||
    c.phone?.includes(search)
  );

  const handleAdd = () => {
    if (!form.name) return;
    createCustomer(form, {
      onSuccess: () => { setAddOpen(false); setForm({ name: "", email: "", phone: "" }); }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
          <p className="text-muted-foreground mt-1">Track your repeat buyers, loyalty points, and purchase history.</p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-2" data-testid="button-add-customer">
          <UserPlus className="w-4 h-4" /> Add Customer
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search by name, email or phone..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 rounded-xl" />
      </div>

      <div className="grid gap-3">
        {isLoading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />) :
          filtered?.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="font-medium text-foreground">No customers yet</p>
              <p className="text-sm mt-1">Add customers to track purchase history and loyalty.</p>
            </div>
          ) : filtered?.map((customer: any) => (
            <Card key={customer.id} className="rounded-xl border-border/50 hover:shadow-sm transition-all" data-testid={`card-customer-${customer.id}`}>
              <CardContent className="flex items-center gap-4 py-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg flex-shrink-0">
                  {customer.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold">{customer.name}</p>
                    {customer.visitCount > 0 && (
                      <Badge variant="secondary" className="text-xs">{customer.visitCount} visit{customer.visitCount !== 1 ? "s" : ""}</Badge>
                    )}
                    {customer.loyaltyPoints > 0 && (
                      <Badge className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 border-0 gap-1">
                        <Star className="w-3 h-3" />{customer.loyaltyPoints} pts
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 mt-1 text-sm text-muted-foreground">
                    {customer.email && <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{customer.email}</span>}
                    {customer.phone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{customer.phone}</span>}
                  </div>
                </div>
                <div className="text-right flex-shrink-0 hidden sm:block">
                  <p className="font-bold text-sm">${(customer.totalSpent / 100).toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground">total spent</p>
                  {customer.loyaltyPoints > 0 && (
                    <p className="text-xs text-amber-600 mt-0.5">${(customer.loyaltyPoints / 100).toFixed(2)} redeemable</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-0.5">Since {format(new Date(customer.createdAt), "MMM yyyy")}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setDeleteId(customer.id)} className="text-muted-foreground" data-testid={`button-delete-customer-${customer.id}`}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </CardContent>
            </Card>
          ))
        }
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Customer</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input placeholder="Alice Johnson" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" placeholder="alice@example.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input placeholder="+1 555-0100" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1"><Star className="w-3 h-3 text-amber-500" /> Customers earn 1 loyalty point per $1 spent. 100 points = $1 off.</p>
            <Button className="w-full" onClick={handleAdd} disabled={creating || !form.name}>
              {creating ? "Adding..." : "Add Customer"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove customer?</AlertDialogTitle>
            <AlertDialogDescription>Their purchase history will be preserved on existing sales records.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => { if (deleteId) deleteCustomer(deleteId); setDeleteId(null); }}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
