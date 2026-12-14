"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Globe, HelpCircle, Home, Moon, Skull, Sun } from "lucide-react";
import { HowToPlayModal } from "@/components/HowToPlayModal";
import { Language, useLanguage } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

const LANG_OPTIONS: Array<{ code: Language; label: string }> = [
  { code: "th", label: "ไทย" },
  { code: "en", label: "EN" },
  { code: "zh", label: "中文" },
];

export function Navbar({
  showHomeLink = false,
  confirmLeave = false,
}: {
  showHomeLink?: boolean;
  confirmLeave?: boolean;
}) {
  const router = useRouter();
  const { lang, setLang, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  const howToLabel = lang === "en" ? "How to Play" : lang === "zh" ? "玩法" : "วิธีเล่น";

  useEffect(() => {
    if (!showLeaveModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowLeaveModal(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showLeaveModal]);

  function handleHomeClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!confirmLeave) return;
    e.preventDefault();
    setShowLeaveModal(true);
  }

  return (
    <>
      <nav className="sticky top-0 z-30 border-b border-white/10 bg-[#09090d]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
          <Link
            href="/"
            onClick={handleHomeClick}
            className="group flex min-w-0 items-center gap-2 text-white transition hover:opacity-90 sm:gap-2.5"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 transition group-hover:border-rose-400/50">
              <Skull className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <div className="truncate font-serif text-sm font-semibold tracking-wide text-white sm:text-lg">
                Who is a <span className="text-rose-400">Murder?</span>
              </div>
              <div className="hidden text-[10px] tracking-widest text-zinc-500 uppercase sm:block">
                Mystery Party
              </div>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* How to Play Button */}
            <button
              type="button"
              onClick={() => setShowHowToPlay(true)}
              aria-label={howToLabel}
              className="inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/10 active:scale-95"
            >
              <HelpCircle className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <span className="hidden whitespace-nowrap sm:inline">{howToLabel}</span>
            </button>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300 transition hover:border-white/20 hover:bg-white/10 active:scale-95"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-300" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              )}
            </button>

            {/* Language Switcher */}
            <div className="inline-flex items-center rounded-xl border border-white/10 bg-white/5 p-0.5">
              <Globe className="mx-1.5 hidden h-3.5 w-3.5 text-zinc-400 sm:block" aria-hidden="true" />
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLang(opt.code)}
                  className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                    lang === opt.code
                      ? "bg-rose-600 text-white shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {showHomeLink && (
              <Link
                href="/"
                onClick={handleHomeClick}
                aria-label={t.home}
                className="inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/10 active:scale-95 sm:px-3"
              >
                <Home className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span className="hidden whitespace-nowrap sm:inline">{t.home}</span>
              </Link>
            )}
          </div>
        </div>
      </nav>

      <HowToPlayModal open={showHowToPlay} onClose={() => setShowHowToPlay(false)} />

      {showLeaveModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
          onClick={() => setShowLeaveModal(false)}
        >
          <div
            className="ui-pop-in w-full max-w-sm rounded-3xl border border-white/15 bg-[#12121a] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center gap-2.5 text-amber-300">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-bold text-white">{t.leaveConfirmTitle}</h3>
            </div>
            <p className="text-xs leading-relaxed text-zinc-300">{t.leaveConfirmDesc}</p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setShowLeaveModal(false)}
                className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/10"
              >
                {t.leaveConfirmStay}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLeaveModal(false);
                  router.push("/");
                }}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-500"
              >
                {t.leaveConfirmExit}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
