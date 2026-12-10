"use client";

import { useState } from "react";
import { CheckCircle2, Users } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { PlayerPrivateView, PublicRoomView } from "@/lib/types";

interface LobbyViewProps {
  room: PublicRoomView;
  me: PlayerPrivateView | null;
  joining: boolean;
  onJoin: (payload: { name: string; role: string; item: string }) => Promise<void>;
}

export function LobbyView({ room, me, joining, onJoin }: LobbyViewProps) {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [item, setItem] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onJoin({ name, role, item });
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {!me ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-white/10 bg-zinc-900/50 p-6 backdrop-blur-xl"
        >
          <h2 className="mb-4 text-lg font-bold text-white">{t.createCharTitle}</h2>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                {t.charNameLabel}
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.charNamePlaceholder}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                {t.charRoleLabel}
              </label>
              <input
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder={t.charRolePlaceholder}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                {t.charItemLabel}
              </label>
              <input
                required
                value={item}
                onChange={(e) => setItem(e.target.value)}
                placeholder={t.charItemPlaceholder}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={joining}
              className="w-full rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {joining ? t.joiningBtn : t.joinRoomBtn}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col justify-center rounded-3xl border border-emerald-500/30 bg-emerald-950/20 p-6 backdrop-blur-xl">
          <div className="mb-3 flex items-center gap-2 text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
            <h2 className="font-bold">{t.joinedTitle}</h2>
          </div>
          <p className="text-sm text-zinc-300">
            {t.characterLabel} <span className="font-bold text-white">{me.name}</span> ({me.role})
          </p>
          <p className="mt-1 text-sm text-zinc-300">
            {t.itemLabel} <span className="font-semibold text-amber-300">{me.item}</span>
          </p>
          <p className="mt-4 text-xs text-zinc-400">{t.waitHostHint}</p>
        </div>
      )}

      <div className="rounded-3xl border border-white/10 bg-zinc-900/50 p-6 backdrop-blur-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Users className="h-5 w-5 text-zinc-400" />
            {t.playersInRoom} ({room.players.length})
          </h2>
        </div>
        {room.players.length === 0 ? (
          <p className="text-sm text-zinc-500">{t.noPlayersYet}</p>
        ) : (
          <ul className="space-y-2">
            {room.players.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between rounded-2xl border border-white/5 bg-black/30 px-4 py-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-white">{p.name}</span>
                  <span className="ml-2 text-xs text-zinc-400">({p.role})</span>
                </div>
                <div className="flex items-center gap-2">
                  {p.score > 0 && (
                    <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                      {p.score} {t.pts}
                    </span>
                  )}
                  <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-amber-200">
                    {p.item}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
