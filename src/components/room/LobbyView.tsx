"use client";

import { useState } from "react";
import { CheckCircle2, Pencil, Trash2, Users } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { PLAYER_GENDERS, type PlayerGender, type PlayerPrivateView, type PublicRoomView } from "@/lib/types";

interface LobbyViewProps {
  room: PublicRoomView;
  me: PlayerPrivateView | null;
  isHost: boolean;
  joining: boolean;
  onJoin: (payload: {
    name: string;
    role: string;
    item: string;
    gender: PlayerGender;
    personality: string;
  }) => Promise<void>;
  onUpdateCharacter: (payload: {
    name: string;
    role: string;
    item: string;
    gender: PlayerGender;
    personality: string;
  }) => Promise<void>;
  onKickPlayer: (playerId: string) => Promise<void>;
}

export function LobbyView({
  room,
  me,
  isHost,
  joining,
  onJoin,
  onUpdateCharacter,
  onKickPlayer,
}: LobbyViewProps) {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [item, setItem] = useState("");
  const [gender, setGender] = useState<PlayerGender>("male");
  const [personality, setPersonality] = useState("");

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState("");
  const [editItem, setEditItem] = useState("");
  const [editGender, setEditGender] = useState<PlayerGender>("male");
  const [editPersonality, setEditPersonality] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const myPlayerRow = me ? room.players.find((p) => p.id === me.id) : undefined;
  const myPublicProfile = myPlayerRow?.public_personality ?? "";
  const myGender = myPlayerRow?.gender ?? me?.gender;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onJoin({ name, role, item, gender, personality });
  }

  function startEditing() {
    if (!me) return;
    setEditName(me.name);
    setEditRole(me.role);
    setEditItem(me.item);
    setEditGender(myGender ?? "male");
    setEditPersonality(myPublicProfile);
    setEditing(true);
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingEdit(true);
    try {
      await onUpdateCharacter({
        name: editName,
        role: editRole,
        item: editItem,
        gender: editGender,
        personality: editPersonality,
      });
      setEditing(false);
    } finally {
      setSavingEdit(false);
    }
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
                {t.charGenderLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {PLAYER_GENDERS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`rounded-xl border py-2 text-xs font-medium transition ${
                      gender === g
                        ? "border-emerald-500/70 bg-emerald-500/15 text-emerald-200"
                        : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {t.genders[g]}
                  </button>
                ))}
              </div>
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
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                {t.charPersonalityLabel}
              </label>
              <input
                value={personality}
                onChange={(e) => setPersonality(e.target.value)}
                placeholder={t.charPersonalityPlaceholder}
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
      ) : editing ? (
        <form
          onSubmit={handleEditSubmit}
          className="rounded-3xl border border-emerald-500/30 bg-zinc-900/50 p-6 backdrop-blur-xl"
        >
          <h2 className="mb-4 text-lg font-bold text-white">{t.editCharBtn}</h2>
          <div className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                {t.charNameLabel}
              </label>
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                {t.charGenderLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {PLAYER_GENDERS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setEditGender(g)}
                    className={`rounded-xl border py-1.5 text-xs font-medium transition ${
                      editGender === g
                        ? "border-emerald-500/70 bg-emerald-500/15 text-emerald-200"
                        : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {t.genders[g]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                {t.charRoleLabel}
              </label>
              <input
                required
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                {t.charItemLabel}
              </label>
              <input
                required
                value={editItem}
                onChange={(e) => setEditItem(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                {t.charPersonalityLabel}
              </label>
              <input
                value={editPersonality}
                onChange={(e) => setEditPersonality(e.target.value)}
                placeholder={t.charPersonalityPlaceholder}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={savingEdit}
                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {t.saveCharBtn}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/10"
              >
                {t.cancelBtn}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="flex flex-col justify-center rounded-3xl border border-emerald-500/30 bg-emerald-950/20 p-6 backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="font-bold">{t.joinedTitle}</h2>
            </div>
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
            >
              <Pencil className="h-3 w-3 text-amber-300" />
              <span>{t.editCharBtn}</span>
            </button>
          </div>
          <p className="text-sm text-zinc-300">
            {t.characterLabel} <span className="font-bold text-white">{me.name}</span> ({me.role})
            {myGender && (
              <span className="ml-2 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[11px] text-zinc-300">
                {t.genders[myGender]}
              </span>
            )}
          </p>
          <p className="mt-1 text-sm text-zinc-300">
            {t.itemLabel} <span className="font-semibold text-amber-300">{me.item}</span>
          </p>
          {myPublicProfile && (
            <p className="mt-1 text-xs text-zinc-400">
              {t.charPersonalityLabel}: <span className="text-zinc-200">{myPublicProfile}</span>
            </p>
          )}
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
                  {p.gender && (
                    <span className="ml-1.5 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-300">
                      {t.genders[p.gender]}
                    </span>
                  )}
                  <span className="ml-2 text-xs text-zinc-400">({p.role})</span>
                  {p.public_personality && (
                    <div className="mt-0.5 text-[11px] text-zinc-500">
                      {p.public_personality}
                    </div>
                  )}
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
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => onKickPlayer(p.id)}
                      title={t.kickPlayerLabel}
                      aria-label={t.kickPlayerLabel}
                      className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-1.5 text-rose-400 transition hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
