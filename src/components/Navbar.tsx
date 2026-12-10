"use client";

import Link from "next/link";
import { Globe, Home, Moon, Skull, Sun } from "lucide-react";
import { Language, useLanguage } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

const LANG_OPTIONS: Array<{ code: Language; label: string }> = [
  { code: "th", label: "ไทย" },
  { code: "en", label: "EN" },
  { code: "zh", label: "中文" },
];

export function Navbar({ showHomeLink = false }: { showHomeLink?: boolean }) {
  const { lang, setLang, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  return (
    <nav className="sticky top-0 z-30 border-b border-white/10 bg-[#09090d]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-white transition hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 transition group-hover:border-rose-400/50">
            <Skull className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <div className="font-serif text-base font-semibold tracking-wide text-white sm:text-lg">
              Who is a <span className="text-rose-400">Murder?</span>
            </div>
            <div className="text-[10px] tracking-widest text-zinc-500 uppercase">
              Mystery Party
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300 transition hover:border-white/20 hover:bg-white/10"
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5 text-amber-300" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-indigo-500" />
            )}
          </button>

          {/* Language Switcher */}
          <div className="inline-flex items-center rounded-xl border border-white/10 bg-white/5 p-0.5">
            <Globe className="mx-1.5 h-3.5 w-3.5 text-zinc-400" />
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLang(opt.code)}
                className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/10"
            >
              <Home className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">{t.home}</span>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
