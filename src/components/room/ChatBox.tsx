"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquare, Send } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { ChatMessage } from "@/lib/types";

interface ChatBoxProps {
  messages: ChatMessage[];
  myName?: string;
  canSend: boolean;
  onSend: (text: string) => Promise<void>;
}

export function ChatBox({ messages, myName, canSend, onSend }: ChatBoxProps) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || sending) return;
    setSending(true);
    try {
      await onSend(cleaned);
      setDraft("");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="rounded-3xl border border-white/10 bg-zinc-900/60 p-5 backdrop-blur-xl">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
        <MessageSquare className="h-4 w-4 text-emerald-400" />
        <span>
          {t.chatTitle} ({messages.length})
        </span>
      </div>

      <div className="h-72 space-y-2.5 overflow-y-auto rounded-2xl border border-white/5 bg-black/40 p-3.5">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-zinc-500">
            {t.chatEmpty}
          </div>
        ) : (
          messages.map((m) => {
            const isMine = myName && m.sender_name === myName;
            const timeStr = new Date(m.created_at).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
              >
                <div className="mb-0.5 flex items-center gap-1.5 text-[10px] text-zinc-400">
                  <span className="font-semibold text-zinc-300">{m.sender_name}</span>
                  <span>{timeStr}</span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed sm:text-sm ${
                    isMine
                      ? "bg-emerald-600/90 text-white"
                      : "border border-white/10 bg-white/5 text-zinc-100"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {canSend && (
        <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={300}
            placeholder={t.chatPlaceholder}
            className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-500/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{t.sendBtn}</span>
          </button>
        </form>
      )}
    </section>
  );
}
