import { useState } from "react";
import { useExpenses, useCreateExpense, useDeleteExpense } from "@/hooks/use-expenses";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, Receipt, TrendingDown } from "lucide-react";
import { format } from "date-fns";

const CATEGORIES = ["General", "Rent", "Utilities", "Salaries", "Supplies", "Marketing", "Maintenance", "Transport", "Other"];

const categoryColors: Record<string, string> = {
  Rent: "bg-blue-100 text-blue-700 dark:bg-blue-900/30",
  Utilities: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30",
  Salaries: "bg-purple-100 text-purple-700 dark:bg-purple-900/30",
  Supplies: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30",
  Marketing: "bg-pink-100 text-pink-700 dark:bg-pink-900/30",
  Maintenance: "bg-orange-100 text-orange-700 dark:bg-orange-900/30",
  Transport: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30",
};

export default function Expenses() {
  const { data: expenses, isLoading } = useExpenses();
  const { mutate: createExpense, isPending: creating } = useCreateExpense();
  const { mutate: deleteExpense } = useDeleteExpense();

  const [addOpen, setAddOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({ description: "", amount: "", category: "General", date: format(new Date(), "yyyy-MM-dd") });

  const total = expenses?.reduce((a, e) => a + e.amount, 0) ?? 0;

  const grouped = expenses?.reduce((acc: Record<string, number>, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {});

  const handleAdd = () => {
    if (!form.description || !form.amount) return;
    createExpense({ description: form.description, amount: parseFloat(form.amount), category: form.category, date: form.date }, {
      onSuccess: () => { setAddOpen(false); setForm({ description: "", amount: "", category: "General", date: format(new Date(), "yyyy-MM-dd") }); }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Expenses</h1>
          <p className="text-muted-foreground mt-1">Track operating costs and see your net profit picture.</p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-2" data-testid="button-add-expense">
          <Plus className="w-4 h-4" /> Add Expense
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="rounded-2xl border-border/50 shadow-sm sm:col-span-1">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center"><TrendingDown className="w-5 h-5 text-destructive" /></div>
              <div>
                <p className="text-sm text-muted-foreground">Total Expenses</p>
                <p className="text-2xl font-bold">${(total / 100).toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        {grouped && Object.entries(grouped).slice(0, 2).map(([cat, amt]) => (
          <Card key={cat} className="rounded-2xl border-border/50 shadow-sm">
            <CardContent className="pt-5 pb-4">
              <p className="text-sm text-muted-foreground">{cat}</p>
              <p className="text-2xl font-bold">${((amt as number) / 100).toFixed(2)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-3">
        {isLoading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />) :
          expenses?.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Receipt className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="font-medium text-foreground">No expenses yet</p>
              <p className="text-sm mt-1">Log your first expense to track business costs.</p>
            </div>
          ) : expenses?.map((expense) => (
            <Card key={expense.id} className="rounded-xl border-border/50" data-testid={`card-expense-${expense.id}`}>
              <CardContent className="flex items-center gap-4 py-3 px-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{expense.description}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(expense.date), "MMM d, yyyy")}</p>
                </div>
                <Badge className={`text-xs ${categoryColors[expense.category] || "bg-muted text-muted-foreground"}`}>{expense.category}</Badge>
                <p className="font-bold text-sm w-20 text-right">${(expense.amount / 100).toFixed(2)}</p>
                <Button variant="ghost" size="icon" className="text-muted-foreground h-8 w-8" onClick={() => setDeleteId(expense.id)}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </CardContent>
            </Card>
          ))
        }
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Description *</Label>
              <Input placeholder="Office supplies" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} data-testid="input-expense-description" />
            </div>
            <div className="space-y-1.5">
              <Label>Amount ($) *</Label>
              <Input type="number" step="0.01" min="0" placeholder="0.00" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} data-testid="input-expense-amount" />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <Button className="w-full" onClick={handleAdd} disabled={creating || !form.description || !form.amount} data-testid="button-save-expense">
              {creating ? "Saving..." : "Add Expense"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete expense?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => { if (deleteId) deleteExpense(deleteId); setDeleteId(null); }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
