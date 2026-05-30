import { useState } from "react";
import { useCurrentShift, useShifts, useOpenShift, useCloseShift } from "@/hooks/use-shifts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Clock, PlayCircle, StopCircle, DollarSign, ShoppingBag, CalendarClock } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function Shifts() {
  const { data: current, isLoading: currentLoading } = useCurrentShift();
  const { data: shifts, isLoading: shiftsLoading } = useShifts();
  const { mutate: openShift, isPending: opening } = useOpenShift();
  const { mutate: closeShift, isPending: closing } = useCloseShift();
  const { toast } = useToast();

  const [openDialog, setOpenDialog] = useState(false);
  const [closeDialog, setCloseDialog] = useState(false);
  const [openingFloat, setOpeningFloat] = useState("");
  const [closingFloat, setClosingFloat] = useState("");
  const [notes, setNotes] = useState("");

  const handleOpen = () => {
    openShift({ openingFloat: parseFloat(openingFloat) || 0 }, {
      onSuccess: () => { setOpenDialog(false); setOpeningFloat(""); toast({ title: "Shift opened successfully" }); }
    });
  };
  const handleClose = () => {
    closeShift({ closingFloat: parseFloat(closingFloat) || 0, notes }, {
      onSuccess: () => { setCloseDialog(false); setClosingFloat(""); setNotes(""); toast({ title: "Shift closed", description: "Summary saved." }); }
    });
  };

  const expectedCash = current ? (current.openingFloat + current.salesTotal) / 100 : 0;
  const closingAmt = parseFloat(closingFloat) || 0;
  const variance = closingAmt - expectedCash;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Shifts</h1>
          <p className="text-muted-foreground mt-1">Manage cash register sessions and daily summaries.</p>
        </div>
        {!currentLoading && (
          current ? (
            <Button variant="destructive" onClick={() => setCloseDialog(true)} className="gap-2">
              <StopCircle className="w-4 h-4" /> Close Shift
            </Button>
          ) : (
            <Button onClick={() => setOpenDialog(true)} className="gap-2">
              <PlayCircle className="w-4 h-4" /> Open Shift
            </Button>
          )
        )}
      </div>

      {currentLoading ? <Skeleton className="h-32 rounded-2xl" /> : current ? (
        <Card className="rounded-2xl border-primary/30 shadow-sm bg-primary/5">
          <CardHeader className="py-4 px-5">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="w-4 h-4 text-primary animate-pulse" />
              Shift in Progress
              <Badge className="ml-auto bg-emerald-500 text-white text-xs">OPEN</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Cashier</p>
                <p className="font-semibold text-sm">{current.userName}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Opened</p>
                <p className="font-semibold text-sm">{formatDistanceToNow(new Date(current.openedAt), { addSuffix: true })}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Opening Float</p>
                <p className="font-semibold text-sm">${(current.openingFloat / 100).toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Sales So Far</p>
                <p className="font-semibold text-sm">${(current.salesTotal / 100).toFixed(2)} ({current.salesCount} sales)</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="rounded-2xl border-border/50 bg-muted/30">
          <CardContent className="py-8 text-center text-muted-foreground">
            <CalendarClock className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium text-foreground">No shift open</p>
            <p className="text-sm">Open a shift to start tracking cash register sessions.</p>
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="text-lg font-semibold mb-3">Shift History</h2>
        <div className="grid gap-3">
          {shiftsLoading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />) :
            shifts?.filter(s => s.status === "closed").length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No closed shifts yet.</p>
            ) : shifts?.filter(s => s.status === "closed").map(shift => {
              const exp = (shift.openingFloat + shift.salesTotal) / 100;
              const actual = (shift.closingFloat ?? 0) / 100;
              const vari = actual - exp;
              return (
                <Card key={shift.id} className="rounded-xl border-border/50">
                  <CardContent className="py-4 px-4">
                    <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">Shift #{shift.id}</span>
                        <Badge variant="secondary" className="text-xs">{shift.userName}</Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">{format(new Date(shift.openedAt), "MMM d, yyyy h:mm a")}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                      <div className="flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">Opening</p><p className="font-medium">${(shift.openingFloat / 100).toFixed(2)}</p></div></div>
                      <div className="flex items-center gap-1.5"><ShoppingBag className="w-3.5 h-3.5 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">Sales</p><p className="font-medium">${(shift.salesTotal / 100).toFixed(2)} ({shift.salesCount})</p></div></div>
                      <div className="flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">Closing</p><p className="font-medium">${actual.toFixed(2)}</p></div></div>
                      <div><p className="text-xs text-muted-foreground">Variance</p><p className={`font-medium ${vari < 0 ? "text-destructive" : vari > 0 ? "text-emerald-600" : ""}`}>{vari >= 0 ? "+" : ""}${vari.toFixed(2)}</p></div>
                    </div>
                    {shift.notes && <p className="text-xs text-muted-foreground mt-2 italic">{shift.notes}</p>}
                  </CardContent>
                </Card>
              );
            })
          }
        </div>
      </div>

      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Open Shift</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Opening Float ($)</Label>
              <Input type="number" step="0.01" min="0" placeholder="0.00" value={openingFloat} onChange={e => setOpeningFloat(e.target.value)} data-testid="input-opening-float" />
              <p className="text-xs text-muted-foreground">Cash in the drawer at start of shift.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setOpenDialog(false)}>Cancel</Button>
              <Button className="flex-1 gap-2" onClick={handleOpen} disabled={opening}><PlayCircle className="w-4 h-4" />{opening ? "Opening..." : "Open Shift"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={closeDialog} onOpenChange={setCloseDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Close Shift</DialogTitle></DialogHeader>
          {current && (
            <div className="space-y-4 mt-2">
              <div className="bg-muted/50 rounded-lg p-3 text-sm space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Opening float</span><span>${(current.openingFloat / 100).toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Sales total</span><span>+${(current.salesTotal / 100).toFixed(2)}</span></div>
                <Separator />
                <div className="flex justify-between font-medium"><span>Expected cash</span><span>${expectedCash.toFixed(2)}</span></div>
              </div>
              <div className="space-y-1.5">
                <Label>Actual Cash in Drawer ($)</Label>
                <Input type="number" step="0.01" min="0" placeholder="0.00" value={closingFloat} onChange={e => setClosingFloat(e.target.value)} data-testid="input-closing-float" />
                {closingFloat && <p className={`text-xs font-medium ${variance < 0 ? "text-destructive" : variance > 0 ? "text-emerald-600" : "text-muted-foreground"}`}>Variance: {variance >= 0 ? "+" : ""}${variance.toFixed(2)}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Textarea placeholder="End-of-shift notes..." value={notes} onChange={e => setNotes(e.target.value)} className="resize-none h-20" />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setCloseDialog(false)}>Cancel</Button>
                <Button variant="destructive" className="flex-1 gap-2" onClick={handleClose} disabled={closing}><StopCircle className="w-4 h-4" />{closing ? "Closing..." : "Close Shift"}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
