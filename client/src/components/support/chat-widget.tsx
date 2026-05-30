import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, X, Send, Loader2, ShieldCheck } from "lucide-react";
import { format } from "date-fns";
import { useUser } from "@/hooks/use-user";

interface Message {
  id: number;
  message: string;
  isFromAdmin: boolean;
  createdAt: string;
  read: boolean;
}

export function SupportChatWidget() {
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<number>();

  if (!user || user.role === "superadmin") return null;

  const fetchMessages = async () => {
    try {
      const res = await fetch("/api/support", { credentials: "include" });
      if (res.ok) {
        const data: Message[] = await res.json();
        setMessages(data);
        const unread = data.filter(m => m.isFromAdmin && !m.read).length;
        setUnreadCount(unread);
      }
    } catch {}
  };

  const markRead = async () => {
    await fetch("/api/support/read", { method: "POST", credentials: "include" });
    setUnreadCount(0);
    setMessages(prev => prev.map(m => m.isFromAdmin ? { ...m, read: true } : m));
  };

  useEffect(() => {
    fetchMessages();
    pollRef.current = window.setInterval(fetchMessages, open ? 4000 : 30000);
    return () => clearInterval(pollRef.current);
  }, [open]);

  useEffect(() => {
    if (open) {
      markRead();
      setTimeout(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }, 100);
    }
  }, [open, messages.length]);

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || sending) return;
    setSending(true);
    setInput("");
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
        credentials: "include",
      });
      if (res.ok) await fetchMessages();
    } finally { setSending(false); }
  };

  return (
    <>
      {/* Chat Window */}
      {open && (
        <div className="fixed bottom-20 right-4 z-50 w-80 bg-background border border-border/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden" style={{ maxHeight: "420px" }}>
          {/* Header */}
          <div className="bg-primary px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">Hora Support</p>
              <p className="text-xs text-white/70">We typically reply within a few hours</p>
            </div>
            <button onClick={() => setOpen(false)} className="text-white/80 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-3" ref={scrollRef as any}>
            {messages.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-20" />
                <p className="text-xs">Start a conversation with support.</p>
                <p className="text-xs mt-1">Ask about features, billing, or any issues.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {messages.map(msg => (
                  <div key={msg.id} className={`flex ${msg.isFromAdmin ? "justify-start" : "justify-end"}`}>
                    <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-xs ${msg.isFromAdmin
                      ? "bg-muted text-foreground rounded-tl-sm"
                      : "bg-primary text-primary-foreground rounded-tr-sm"
                    }`}>
                      {msg.isFromAdmin && <p className="font-semibold text-primary text-[10px] mb-0.5">Hora Support</p>}
                      <p className="leading-relaxed">{msg.message}</p>
                      <p className={`text-[10px] mt-1 ${msg.isFromAdmin ? "text-muted-foreground" : "text-primary-foreground/70"}`}>
                        {format(new Date(msg.createdAt), "h:mm a")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Input */}
          <div className="border-t border-border/50 p-2 flex gap-2">
            <Input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSend()}
              placeholder="Type a message..."
              className="h-8 text-xs rounded-xl flex-1 border-border/50"
            />
            <Button size="icon" className="h-8 w-8 rounded-xl flex-shrink-0" onClick={handleSend} disabled={!input.trim() || sending}>
              {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            </Button>
          </div>
        </div>
      )}

      {/* FAB Button */}
      <button
        onClick={() => setOpen(o => !o)}
        className="fixed bottom-4 right-4 z-50 w-12 h-12 rounded-full bg-primary text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center"
        data-testid="button-support-chat"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
        {!open && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
    </>
  );
}
