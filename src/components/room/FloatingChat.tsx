"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Languages, Lock, MessageCircle, Send, X } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { ChatMessage, PublicPlayerView } from "@/lib/types";

interface FloatingChatProps {
  publicMessages: ChatMessage[];
  directMessages: ChatMessage[];
  players: PublicPlayerView[];
  myName?: string;
  canSend: boolean;
  isSilenced?: boolean;
  onSend: (text: string, recipientName?: string | null) => Promise<void>;
  inline?: boolean;
  hasBottomBar?: boolean;
}

export function FloatingChat({
  publicMessages,
  directMessages,
  players,
  myName,
  canSend,
  isSilenced = false,
  onSend,
  inline = false,
  hasBottomBar = false,
}: FloatingChatProps) {
  const { t, lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [recipient, setRecipient] = useState<string>(""); // "" = Public
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [seenCount, setSeenCount] = useState(0);
  const [autoTranslate, setAutoTranslate] = useState(false);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translatingIds, setTranslatingIds] = useState<Record<string, boolean>>({});
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const allMessages = useMemo(() => {
    const merged = [...publicMessages, ...directMessages];
    return merged.sort((a, b) => a.created_at.localeCompare(b.created_at));
  }, [publicMessages, directMessages]);

  const unread = open ? 0 : Math.max(0, allMessages.length - seenCount);

  useEffect(() => {
    if (open) {
      setSeenCount(allMessages.length);
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [open, allMessages.length]);

  const translateMessage = useCallback(
    async (m: ChatMessage) => {
      const cacheKey = `${m.id}_${lang}`;
      if (translations[cacheKey] || translatingIds[cacheKey]) return;

      setTranslatingIds((prev) => ({ ...prev, [cacheKey]: true }));
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: m.text, targetLang: lang }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { translated?: string };
        if (data.translated) {
          setTranslations((prev) => ({ ...prev, [cacheKey]: data.translated! }));
        }
      } catch {
        // ignore transient errors
      } finally {
        setTranslatingIds((prev) => {
          const next = { ...prev };
          delete next[cacheKey];
          return next;
        });
      }
    },
    [lang, translations, translatingIds]
  );

  // Auto-translate incoming messages from others when autoTranslate is enabled
  useEffect(() => {
    if (!open || !autoTranslate) return;
    const recent = allMessages.slice(-15);
    for (const m of recent) {
      const isMine = Boolean(myName && m.sender_name === myName);
      if (isMine) continue;
      const cacheKey = `${m.id}_${lang}`;
      if (!translations[cacheKey] && !translatingIds[cacheKey]) {
        translateMessage(m);
      }
    }
  }, [open, autoTranslate, allMessages, myName, lang, translations, translatingIds, translateMessage]);

  const otherPlayers = players.filter((p) => p.name !== myName);

  const translateBtnLabel = lang === "en" ? "Translate" : lang === "zh" ? "翻译" : "แปล";
  const autoLabel = lang === "en" ? "Auto" : lang === "zh" ? "自动翻译" : "แปลอัตโนมัติ";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || sending) return;
    setSending(true);
    try {
      await onSend(cleaned, recipient || null);
      setDraft("");
    } finally {
      setSending(false);
    }
  }

  const showPanel = inline || open;

  return (
    <div
      data-testid={inline ? "desktop-inline-chat" : "mobile-floating-chat"}
      className={
        inline
          ? "w-full"
          : `fixed right-4 z-40 sm:right-6 ${
              hasBottomBar
                ? "bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:hidden"
                : "bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-6"
            }`
      }
    >
      {showPanel && (
        <div
          className={
            inline
              ? "flex h-[420px] w-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/60 backdrop-blur-xl"
              : "ui-pop-in mb-3 flex h-[450px] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#12121a]/95 shadow-2xl backdrop-blur-xl"
          }
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/[0.03] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="text-sm font-bold text-white">{t.chatTitle}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoTranslate((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                  autoTranslate
                    ? "border-indigo-400/60 bg-indigo-500/20 text-indigo-200"
                    : "border-white/10 bg-white/5 text-zinc-400 hover:text-zinc-200"
                }`}
                title={autoLabel}
              >
                <Languages className="h-3 w-3" aria-hidden="true" />
                <span>{autoLabel}</span>
              </button>
              {!inline && (
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                  aria-label="Close chat"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Recipient Bar (Public vs Whisper DM) */}
          {canSend && !isSilenced && otherPlayers.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-black/30 px-3 py-2">
              <button
                type="button"
                onClick={() => setRecipient("")}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  recipient === ""
                    ? "bg-emerald-600 text-white"
                    : "bg-white/5 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                # All
              </button>
              {otherPlayers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setRecipient(p.name)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    recipient === p.name
                      ? "bg-indigo-600 text-white"
                      : "bg-white/5 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Lock className="h-2.5 w-2.5" />
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
            {allMessages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-center text-xs text-zinc-500">
                {t.chatEmpty}
              </div>
            ) : (
              allMessages.map((m) => {
                const isMine = Boolean(myName && m.sender_name === myName);
                const isDm = Boolean(m.recipient_name);
                const cacheKey = `${m.id}_${lang}`;
                const translatedText = translations[cacheKey];
                const isTranslating = Boolean(translatingIds[cacheKey]);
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
                      {isDm && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-indigo-500/20 px-1.5 py-0.5 text-[9px] text-indigo-300">
                          <Lock className="h-2.5 w-2.5" />→ {m.recipient_name}
                        </span>
                      )}
                      <span>{timeStr}</span>
                      {!translatedText && (
                        <button
                          type="button"
                          disabled={isTranslating}
                          onClick={() => translateMessage(m)}
                          className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] text-zinc-400 transition hover:bg-white/10 hover:text-indigo-300 disabled:opacity-40"
                          title={translateBtnLabel}
                        >
                          <Languages className="h-2.5 w-2.5" />
                          <span>{isTranslating ? "..." : translateBtnLabel}</span>
                        </button>
                      )}
                    </div>
                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                        isDm
                          ? isMine
                            ? "bg-indigo-600 text-white"
                            : "border border-indigo-400/30 bg-indigo-950/60 text-indigo-100"
                          : isMine
                          ? "bg-emerald-600 text-white"
                          : "border border-white/10 bg-white/10 text-zinc-100"
                      }`}
                    >
                      <div>{m.text}</div>
                      {translatedText && translatedText !== m.text && (
                        <div className="mt-1.5 border-t border-white/15 pt-1 text-[11px] opacity-90">
                          <span className="mr-1 inline-block text-[9px] uppercase opacity-75">
                            [{lang}]
                          </span>
                          {translatedText}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          {isSilenced ? (
            <div className="border-t border-rose-500/30 bg-rose-950/30 px-3.5 py-2.5 text-center text-[11px] font-medium text-rose-200">
              {t.chatSilencedHint}
            </div>
          ) : (
            canSend && (
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 border-t border-white/10 bg-black/40 p-2.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={300}
                  placeholder={recipient ? `🔒 ${recipient}...` : t.chatPlaceholder}
                  className="w-full rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-500/60 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition disabled:opacity-40 ${
                    recipient ? "bg-indigo-600 hover:bg-indigo-500" : "bg-emerald-600 hover:bg-emerald-500"
                  }`}
                  aria-label={t.sendBtn}
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            )
          )}
        </div>
      )}

      {/* Floating Messenger Bubble Button */}
      {!inline && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="relative ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-rose-600 to-rose-500 text-white shadow-xl shadow-rose-600/30 transition hover:scale-105 active:scale-95"
          aria-label={t.tabChat}
        >
          {open ? <X className="h-6 w-6" aria-hidden="true" /> : <MessageCircle className="h-6 w-6" aria-hidden="true" />}
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[11px] font-bold text-white shadow">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
