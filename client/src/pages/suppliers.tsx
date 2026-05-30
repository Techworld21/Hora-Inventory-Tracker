import { useState } from "react";
import { useSuppliers, useCreateSupplier, useUpdateSupplier, useDeleteSupplier } from "@/hooks/use-suppliers";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, Search, Mail, Phone, MapPin, Edit2, Building2 } from "lucide-react";
import type { Supplier } from "@shared/schema";

const emptyForm = { name: "", email: "", phone: "", address: "", notes: "" };

export default function Suppliers() {
  const { data: suppliers, isLoading } = useSuppliers();
  const { mutate: createSupplier, isPending: creating } = useCreateSupplier();
  const { mutate: updateSupplier, isPending: updating } = useUpdateSupplier();
  const { mutate: deleteSupplier } = useDeleteSupplier();

  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const filtered = suppliers?.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.email?.includes(search));

  const openAdd = () => { setForm(emptyForm); setAddOpen(true); };
  const openEdit = (s: Supplier) => { setForm({ name: s.name, email: s.email || "", phone: s.phone || "", address: s.address || "", notes: s.notes || "" }); setEditSupplier(s); };

  const handleSave = () => {
    if (!form.name) return;
    if (editSupplier) {
      updateSupplier({ id: editSupplier.id, ...form }, { onSuccess: () => setEditSupplier(null) });
    } else {
      createSupplier(form, { onSuccess: () => { setAddOpen(false); setForm(emptyForm); } });
    }
  };

  const f = (k: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(v => ({ ...v, [k]: e.target.value }));

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Suppliers</h1>
          <p className="text-muted-foreground mt-1">Manage your product suppliers and vendor contacts.</p>
        </div>
        <Button onClick={openAdd} className="gap-2" data-testid="button-add-supplier"><Plus className="w-4 h-4" /> Add Supplier</Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search suppliers..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 rounded-xl" />
      </div>

      <div className="grid gap-3">
        {isLoading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />) :
          filtered?.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Building2 className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="font-medium text-foreground">No suppliers yet</p>
              <p className="text-sm mt-1">Add suppliers to track your vendors.</p>
            </div>
          ) : filtered?.map(supplier => (
            <Card key={supplier.id} className="rounded-xl border-border/50 hover:shadow-sm transition-all" data-testid={`card-supplier-${supplier.id}`}>
              <CardContent className="flex items-start gap-4 py-4">
                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg flex-shrink-0">
                  {supplier.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">{supplier.name}</p>
                  <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
                    {supplier.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{supplier.email}</span>}
                    {supplier.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{supplier.phone}</span>}
                    {supplier.address && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{supplier.address}</span>}
                  </div>
                  {supplier.notes && <p className="text-xs text-muted-foreground mt-1 italic">{supplier.notes}</p>}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(supplier)}><Edit2 className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => setDeleteId(supplier.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </CardContent>
            </Card>
          ))
        }
      </div>

      {[
        { open: addOpen, onOpenChange: setAddOpen, title: "Add Supplier", onClose: () => { setAddOpen(false); setForm(emptyForm); } },
        { open: !!editSupplier, onOpenChange: (o: boolean) => !o && setEditSupplier(null), title: "Edit Supplier", onClose: () => setEditSupplier(null) },
      ].map(({ open, onOpenChange, title, onClose }) => (
        <Dialog key={title} open={open} onOpenChange={onOpenChange}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <div className="space-y-1.5"><Label>Name *</Label><Input placeholder="Acme Supply Co." value={form.name} onChange={f("name")} /></div>
              <div className="space-y-1.5"><Label>Email</Label><Input type="email" placeholder="orders@acme.com" value={form.email} onChange={f("email")} /></div>
              <div className="space-y-1.5"><Label>Phone</Label><Input placeholder="+1 555-0000" value={form.phone} onChange={f("phone")} /></div>
              <div className="space-y-1.5"><Label>Address</Label><Input placeholder="123 Supplier St" value={form.address} onChange={f("address")} /></div>
              <div className="space-y-1.5"><Label>Notes</Label><Textarea placeholder="Payment terms, lead time..." value={form.notes} onChange={f("notes")} className="resize-none h-20" /></div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
                <Button className="flex-1" onClick={handleSave} disabled={creating || updating || !form.name}>{creating || updating ? "Saving..." : "Save"}</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      ))}

      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remove supplier?</AlertDialogTitle><AlertDialogDescription>This will not affect existing purchase orders.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => { if (deleteId) deleteSupplier(deleteId); setDeleteId(null); }}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
