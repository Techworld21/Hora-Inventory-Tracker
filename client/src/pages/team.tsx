import { useState } from "react";
import { useTeam, useCreateTeamMember, useDeleteTeamMember, useUpdatePermissions } from "@/hooks/use-team";
import { useUser } from "@/hooks/use-user";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { UserPlus, Trash2, Shield, User, SlidersHorizontal, LayoutDashboard, ShoppingCart, Package, UserCircle, BarChart3 } from "lucide-react";
import { format } from "date-fns";

const PERMISSION_MODULES = [
  { key: "dashboard", label: "Dashboard", description: "View store overview and stats", icon: LayoutDashboard },
  { key: "sales", label: "Sales / POS", description: "Process transactions at the register", icon: ShoppingCart },
  { key: "inventory", label: "Inventory", description: "Manage products and stock levels", icon: Package },
  { key: "customers", label: "Customers", description: "View and manage customer records", icon: UserCircle },
  { key: "reports", label: "Reports", description: "Access revenue and sales analytics", icon: BarChart3 },
];

export default function Team() {
  const { data: team, isLoading } = useTeam();
  const { user: currentUser } = useUser();
  const { mutate: createMember, isPending: creating } = useCreateTeamMember();
  const { mutate: deleteMember } = useDeleteTeamMember();
  const { mutate: updatePermissions, isPending: savingPerms } = useUpdatePermissions();

  const [addOpen, setAddOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [permsMember, setPermsMember] = useState<any | null>(null);
  const [permsState, setPermsState] = useState<string[]>([]);
  const [form, setForm] = useState({ name: "", username: "", password: "", role: "agent" as "admin" | "agent" });

  const isAdmin = currentUser?.role === "admin";

  const handleAdd = () => {
    if (!form.name || !form.username || !form.password) return;
    createMember(form, {
      onSuccess: () => { setAddOpen(false); setForm({ name: "", username: "", password: "", role: "agent" }); }
    });
  };

  const openPerms = (member: any) => {
    setPermsMember(member);
    setPermsState(member.permissions ?? ["dashboard", "sales", "inventory", "customers"]);
  };

  const togglePerm = (key: string) => {
    setPermsState(prev => prev.includes(key) ? prev.filter(p => p !== key) : [...prev, key]);
  };

  const savePerms = () => {
    if (!permsMember) return;
    updatePermissions({ id: permsMember.id, permissions: permsState }, {
      onSuccess: () => setPermsMember(null),
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Team</h1>
          <p className="text-muted-foreground mt-1">Manage who has access to your store.</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setAddOpen(true)} className="gap-2" data-testid="button-add-member">
            <UserPlus className="w-4 h-4" /> Add Member
          </Button>
        )}
      </div>

      <div className="grid gap-3">
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)
          : team?.map((member: any) => (
            <Card key={member.id} className="rounded-xl border-border/50" data-testid={`card-member-${member.id}`}>
              <CardContent className="flex items-center gap-4 py-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold flex-shrink-0">
                  {member.name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium">{member.name}</p>
                    <Badge variant={member.role === "admin" ? "default" : "secondary"} className="capitalize text-xs">
                      {member.role === "admin" ? <><Shield className="w-3 h-3 mr-1" />Admin</> : <><User className="w-3 h-3 mr-1" />Agent</>}
                    </Badge>
                    {member.id === currentUser?.id && <Badge variant="outline" className="text-xs">You</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">@{member.username} · Joined {format(new Date(member.createdAt), "MMM d, yyyy")}</p>
                  {member.role === "agent" && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {PERMISSION_MODULES.filter(m => (member.permissions ?? []).includes(m.key)).map(m => (
                        <Badge key={m.key} variant="outline" className="text-[10px] h-4 px-1.5 gap-1 font-normal">
                          <m.icon className="w-2.5 h-2.5" />{m.label}
                        </Badge>
                      ))}
                      {(member.permissions ?? []).length === 0 && (
                        <span className="text-xs text-muted-foreground italic">No access</span>
                      )}
                    </div>
                  )}
                  {member.role === "admin" && (
                    <p className="text-xs text-muted-foreground mt-0.5">Full access to all modules</p>
                  )}
                </div>
                {isAdmin && member.id !== currentUser?.id && (
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {member.role === "agent" && (
                      <Button
                        variant="ghost" size="icon"
                        onClick={() => openPerms(member)}
                        className="text-muted-foreground"
                        title="Edit permissions"
                        data-testid={`button-perms-${member.id}`}
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost" size="icon"
                      onClick={() => setDeleteId(member.id)}
                      className="text-muted-foreground"
                      data-testid={`button-delete-member-${member.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        }
      </div>

      {/* Add Member Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Team Member</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input placeholder="Jane Smith" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Username</Label>
              <Input placeholder="janesmith" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Password</Label>
              <Input type="password" placeholder="At least 4 characters" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={form.role} onValueChange={(v: any) => setForm(f => ({ ...f, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="agent">Agent — Limited access</SelectItem>
                  <SelectItem value="admin">Admin — Full access</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full" onClick={handleAdd} disabled={creating || !form.name || !form.username || !form.password}>
              {creating ? "Adding..." : "Add Member"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Permissions Dialog */}
      <Dialog open={!!permsMember} onOpenChange={o => !o && setPermsMember(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Permissions — {permsMember?.name}</DialogTitle>
            <DialogDescription>Choose which sections this agent can access.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            {PERMISSION_MODULES.map(mod => {
              const enabled = permsState.includes(mod.key);
              return (
                <div
                  key={mod.key}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${enabled ? "border-primary/30 bg-primary/5" : "border-border/50 bg-muted/20"}`}
                >
                  <div className="flex items-center gap-3">
                    <mod.icon className={`w-4 h-4 flex-shrink-0 ${enabled ? "text-primary" : "text-muted-foreground"}`} />
                    <div>
                      <p className="text-sm font-medium">{mod.label}</p>
                      <p className="text-xs text-muted-foreground">{mod.description}</p>
                    </div>
                  </div>
                  <Switch
                    checked={enabled}
                    onCheckedChange={() => togglePerm(mod.key)}
                    data-testid={`switch-perm-${mod.key}`}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex gap-2 mt-4">
            <Button variant="outline" className="flex-1" onClick={() => setPermsMember(null)}>Cancel</Button>
            <Button className="flex-1" onClick={savePerms} disabled={savingPerms} data-testid="button-save-permissions">
              {savingPerms ? "Saving…" : "Save Permissions"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove team member?</AlertDialogTitle>
            <AlertDialogDescription>This will revoke their access to the store.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => { if (deleteId) deleteMember(deleteId); setDeleteId(null); }}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
