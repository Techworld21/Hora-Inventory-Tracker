import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@/hooks/use-user";
import { useQueryClient as useQC } from "@tanstack/react-query";
import {
  Store, Users, ShoppingCart, DollarSign, MessageCircle, Send,
  Building2, ShieldCheck, LogOut, TrendingUp, Package, Star, Loader2,
  RefreshCw, Circle,
} from "lucide-react";
import { format } from "date-fns";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

function StatCard({ icon: Icon, label, value, sub, color = "primary" }: any) {
  return (
    <Card className="rounded-2xl border-border/50">
      <CardContent className="flex items-center gap-4 pt-5 pb-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 bg-${color}/10`}>
          <Icon className={`w-5 h-5 text-${color}`} />
        </div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
          {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function SuperAdmin() {
  const { user } = useUser();
  const qc = useQC();
  const { toast } = useToast();
  const [tab, setTab] = useState<"overview" | "stores" | "support">("overview");
  const [selectedStore, setSelectedStore] = useState<any>(null);
  const [replyInput, setReplyInput] = useState("");
  const [sending, setSending] = useState(false);
  const [threadMessages, setThreadMessages] = useState<any[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/super-admin/platform-stats"],
    queryFn: async () => {
      const r = await fetch("/api/super-admin/platform-stats", { credentials: "include" });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    refetchInterval: 30000,
  });

  const { data: storeList, isLoading: storesLoading } = useQuery({
    queryKey: ["/api/super-admin/stores"],
    queryFn: async () => {
      const r = await fetch("/api/super-admin/stores", { credentials: "include" });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    refetchInterval: 30000,
  });

  const { data: supportThreads, isLoading: supportLoading, refetch: refetchSupport } = useQuery({
    queryKey: ["/api/super-admin/support"],
    queryFn: async () => {
      const r = await fetch("/api/super-admin/support", { credentials: "include" });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    refetchInterval: tab === "support" ? 5000 : 30000,
  });

  const loadThread = async (storeId: number) => {
    setLoadingThread(true);
    try {
      const r = await fetch(`/api/super-admin/support/${storeId}/messages`, { credentials: "include" });
      if (r.ok) setThreadMessages(await r.json());
    } finally { setLoadingThread(false); }
  };

  useEffect(() => {
    if (selectedStore) {
      loadThread(selectedStore.id);
      const interval = setInterval(() => loadThread(selectedStore.id), 5000);
      return () => clearInterval(interval);
    }
  }, [selectedStore?.id]);

  const handleReply = async () => {
    if (!replyInput.trim() || !selectedStore || sending) return;
    setSending(true);
    try {
      const r = await fetch(`/api/super-admin/support/${selectedStore.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: replyInput }),
        credentials: "include",
      });
      if (r.ok) { setReplyInput(""); await loadThread(selectedStore.id); refetchSupport(); }
    } finally { setSending(false); }
  };

  const handleLogout = async () => {
    await fetch(api.auth.logout.path, { method: "POST", credentials: "include" });
    qc.setQueryData([api.auth.me.path], null);
    qc.clear();
    window.location.href = "/";
  };

  const totalUnread = supportThreads?.reduce((a: number, t: any) => a + (t.unreadCount || 0), 0) || 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Top Nav */}
      <header className="border-b border-border/50 bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-primary" />
            </div>
            <div>
              <span className="font-bold text-base">Hora Platform</span>
              <Badge variant="secondary" className="ml-2 text-xs">Super Admin</Badge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground hidden sm:block">{user?.name}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1.5 text-muted-foreground">
              <LogOut className="w-4 h-4" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Page Title */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Platform Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Monitor all stores, revenue, and support requests in one place.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {statsLoading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />) : <>
            <StatCard icon={Building2} label="Total Stores" value={stats?.totalStores ?? 0} color="primary" />
            <StatCard icon={Users} label="Total Users" value={stats?.totalUsers ?? 0} color="blue-500" />
            <StatCard icon={ShoppingCart} label="Total Sales" value={stats?.totalSales ?? 0} color="emerald-500" />
            <StatCard icon={DollarSign} label="Platform Revenue" value={`$${((stats?.totalRevenue ?? 0) / 100).toFixed(0)}`} sub="across all stores" color="amber-500" />
          </>}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-muted/40 p-1 rounded-xl w-fit">
          {[
            { key: "overview", label: "Overview", icon: TrendingUp },
            { key: "stores", label: "Stores", icon: Building2, badge: storeList?.length },
            { key: "support", label: "Support", icon: MessageCircle, badge: totalUnread || undefined },
          ].map(({ key, label, icon: Icon, badge }) => (
            <button
              key={key}
              onClick={() => setTab(key as any)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === key ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {badge !== undefined && badge > 0 && (
                <Badge className="text-[10px] h-4 px-1.5 bg-red-500 text-white border-0">{badge}</Badge>
              )}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {tab === "overview" && (
          <div className="grid gap-4">
            <Card className="rounded-2xl border-border/50">
              <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><Building2 className="w-4 h-4 text-primary" />Recent Stores</CardTitle></CardHeader>
              <CardContent>
                {storesLoading ? <Skeleton className="h-32" /> : (
                  <div className="divide-y divide-border/50">
                    {storeList?.slice(0, 5).map((s: any) => (
                      <div key={s.id} className="flex items-center gap-3 py-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                          {s.name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{s.name}</p>
                          <p className="text-xs text-muted-foreground">Joined {format(new Date(s.createdAt), "MMM d, yyyy")}</p>
                        </div>
                        <div className="text-right hidden sm:block">
                          <p className="text-sm font-bold">${(s.revenue / 100).toFixed(0)}</p>
                          <p className="text-xs text-muted-foreground">{s.salesCount} sales</p>
                        </div>
                        <div className="flex gap-1.5">
                          <Badge variant="outline" className="text-xs">{s.userCount} users</Badge>
                          <Badge variant="outline" className="text-xs">{s.productCount} products</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Stores Tab */}
        {tab === "stores" && (
          <div className="grid gap-3">
            {storesLoading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />) :
              storeList?.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                  <Building2 className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p>No stores registered yet</p>
                </div>
              ) : storeList?.map((s: any) => (
                <Card key={s.id} className="rounded-xl border-border/50 hover:shadow-sm transition-all">
                  <CardContent className="flex items-center gap-4 py-3 px-4">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold flex-shrink-0">
                      {s.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold">{s.name}</p>
                        <Badge variant="outline" className="text-xs">{s.email || "no email"}</Badge>
                      </div>
                      <div className="flex gap-3 mt-0.5 text-xs text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1"><Users className="w-3 h-3" />{s.userCount} users</span>
                        <span className="flex items-center gap-1"><Package className="w-3 h-3" />{s.productCount} products</span>
                        <span className="flex items-center gap-1"><ShoppingCart className="w-3 h-3" />{s.salesCount} sales</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-bold text-sm">${(s.revenue / 100).toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">revenue</p>
                      <p className="text-xs text-muted-foreground">Since {format(new Date(s.createdAt), "MMM yyyy")}</p>
                    </div>
                  </CardContent>
                </Card>
              ))
            }
          </div>
        )}

        {/* Support Tab */}
        {tab === "support" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" style={{ minHeight: "500px" }}>
            {/* Thread List */}
            <Card className="rounded-2xl border-border/50 lg:col-span-1">
              <CardHeader className="py-3 px-4 border-b border-border/50">
                <CardTitle className="text-sm flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-primary" />Support Threads
                </CardTitle>
              </CardHeader>
              <ScrollArea className="h-96 lg:h-[500px]">
                {supportLoading ? <div className="p-4"><Skeleton className="h-16" /></div> :
                  supportThreads?.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground px-4">
                      <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-20" />
                      <p className="text-sm">No support messages yet</p>
                    </div>
                  ) : supportThreads?.map((t: any) => (
                    <button
                      key={t.storeId}
                      onClick={() => { setSelectedStore(t.store); loadThread(t.storeId); }}
                      className={`w-full text-left px-4 py-3 border-b border-border/50 hover:bg-muted/30 transition-colors ${selectedStore?.id === t.storeId ? "bg-primary/5 border-l-2 border-l-primary" : ""}`}
                    >
                      <div className="flex items-start gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs flex-shrink-0 mt-0.5">
                          {t.store?.name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-medium truncate">{t.store?.name}</p>
                            {t.unreadCount > 0 && <Badge className="text-[10px] h-4 px-1 bg-red-500 text-white border-0 flex-shrink-0">{t.unreadCount}</Badge>}
                          </div>
                          {t.lastMessage && (
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                              {t.lastMessage.isFromAdmin ? "You: " : ""}{t.lastMessage.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </button>
                  ))
                }
              </ScrollArea>
            </Card>

            {/* Chat Thread */}
            <Card className="rounded-2xl border-border/50 lg:col-span-2 flex flex-col">
              {!selectedStore ? (
                <div className="flex-1 flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <MessageCircle className="w-10 h-10 mx-auto mb-2 opacity-20" />
                    <p className="text-sm">Select a store to view their messages</p>
                  </div>
                </div>
              ) : (
                <>
                  <CardHeader className="py-3 px-4 border-b border-border/50 flex-shrink-0">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                        {selectedStore.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{selectedStore.name}</p>
                        <p className="text-xs text-muted-foreground">{selectedStore.email || "No email"}</p>
                      </div>
                    </div>
                  </CardHeader>
                  <ScrollArea className="flex-1 p-4">
                    {loadingThread ? (
                      <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin" /></div>
                    ) : threadMessages.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground text-sm">No messages yet</div>
                    ) : (
                      <div className="space-y-3">
                        {threadMessages.map((msg: any) => (
                          <div key={msg.id} className={`flex ${msg.isFromAdmin ? "justify-end" : "justify-start"}`}>
                            <div className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm ${msg.isFromAdmin
                              ? "bg-primary text-primary-foreground rounded-tr-sm"
                              : "bg-muted text-foreground rounded-tl-sm"
                            }`}>
                              {!msg.isFromAdmin && <p className="font-semibold text-xs text-primary mb-0.5">{selectedStore.name}</p>}
                              <p>{msg.message}</p>
                              <p className={`text-[10px] mt-1 ${msg.isFromAdmin ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                                {format(new Date(msg.createdAt), "MMM d, h:mm a")}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                  <div className="border-t border-border/50 p-3 flex gap-2 flex-shrink-0">
                    <Input
                      value={replyInput}
                      onChange={e => setReplyInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleReply()}
                      placeholder="Type a reply..."
                      className="flex-1 rounded-xl text-sm"
                    />
                    <Button className="gap-1.5 rounded-xl" onClick={handleReply} disabled={!replyInput.trim() || sending}>
                      {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      Reply
                    </Button>
                  </div>
                </>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
