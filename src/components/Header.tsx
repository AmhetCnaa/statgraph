import { BookOpen, Code2, Crown, Film, Fingerprint, Layers, Menu, Music, Sparkles, Swords } from 'lucide-react';
import type { Lang } from '../i18n';
import type { ModuleId } from '../types/studio';

interface HeaderProps {
  activeModule: ModuleId;
  onSelectModule: (module: ModuleId) => void;
  lang: Lang;
  onToggleLang: () => void;
  onOpenDrawer: () => void;
  onOpenPalette: () => void;
  onOpenWrapped: () => void;
  isPro: boolean;
  onOpenPro: () => void;
  mobileView: 'report' | 'poster';
  onSelectMobileView: (view: 'report' | 'poster') => void;
}

const MODULES: { id: ModuleId; label: string; short: string; icon: typeof Swords }[] = [
  { id: 'chess', label: 'Chess.com', short: 'Chess', icon: Swords },
  { id: 'lichess', label: 'Lichess', short: 'Lichess', icon: Crown },
  { id: 'letterboxd', label: 'Letterboxd', short: 'Film', icon: Film },
  { id: 'goodreads', label: 'Goodreads', short: 'Books', icon: BookOpen },
  { id: 'spotify', label: 'Spotify', short: 'Music', icon: Music },
  { id: 'github', label: 'GitHub', short: 'GitHub', icon: Code2 },
  { id: 'passport', label: 'Passport', short: 'ID', icon: Fingerprint },
];

export function Header({
  activeModule,
  onSelectModule,
  lang,
  onToggleLang,
  onOpenDrawer,
  onOpenPalette,
  onOpenWrapped,
  isPro,
  onOpenPro,
  mobileView,
  onSelectMobileView,
}: HeaderProps) {
  const activeIdx = Math.max(
    0,
    MODULES.findIndex((m) => m.id === activeModule)
  );

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#09090B]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3 px-4 py-3 sm:px-8 sm:py-3.5">
          {/* Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-zinc-900">
              <span className="h-2 w-2 rounded-full bg-zinc-100" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[13.5px] font-semibold tracking-[0.08em] text-zinc-100 sm:text-[14px]">
                STATGRAPH
              </span>
              <span className="hidden rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-400 xl:inline">
                v2.5
              </span>
            </div>
          </div>

          {/* Desktop 7-Way Sliding Pill Module Switcher */}
          <nav
            aria-label="Modules"
            className="relative hidden grid-cols-7 items-center rounded-full border border-white/[0.08] bg-[#111114] p-1 md:grid"
          >
            <span
              aria-hidden="true"
              style={{ transform: `translateX(${activeIdx * 100}%)` }}
              className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(14.285%-1.1px)] rounded-full bg-zinc-100 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            />
            {MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectModule(m.id)}
                  className={`relative z-10 flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-colors duration-200 ${
                    activeModule === m.id
                      ? 'text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenPro}
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1.5 font-mono text-[10px] font-semibold transition-colors ${
                isPro
                  ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/15 bg-white/[0.05] text-zinc-200 hover:border-white/30'
              }`}
            >
              <Crown className="h-3 w-3" />
              <span>{isPro ? 'PRO' : 'PRO · ₺99'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenWrapped}
              className="flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[10px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20"
            >
              <Sparkles className="h-3 w-3" />
              <span className="hidden sm:inline">Wrapped</span>
            </button>
            <button
              type="button"
              onClick={onOpenPalette}
              aria-label="Command palette"
              className="hidden items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#111114] px-3 py-1.5 font-mono text-[10.5px] text-zinc-400 transition-colors hover:border-white/20 hover:text-zinc-100 lg:flex"
            >
              <span>⌘K</span>
            </button>

            <button
              type="button"
              onClick={onToggleLang}
              aria-label="Switch language"
              className="relative grid w-[68px] grid-cols-2 items-center rounded-full border border-white/[0.08] bg-[#111114] p-0.5 font-mono text-[10px] font-medium sm:w-[74px]"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-zinc-100 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  lang === 'en' ? 'translate-x-full' : 'translate-x-0'
                }`}
              />
              <span
                className={`relative z-10 py-1 text-center transition-colors ${
                  lang === 'tr' ? 'text-zinc-950' : 'text-zinc-400'
                }`}
              >
                TR
              </span>
              <span
                className={`relative z-10 py-1 text-center transition-colors ${
                  lang === 'en' ? 'text-zinc-950' : 'text-zinc-400'
                }`}
              >
                EN
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="Open menu and FAQ"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.08] bg-[#111114] text-zinc-300 transition-colors hover:border-white/20 hover:text-white sm:h-9 sm:w-9"
            >
              <Menu className="h-4 w-4" strokeWidth={1.7} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Native-App Floating Bottom Dock (Smooth Horizontal Scroll + Fixed Poster) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-3 bottom-3 left-3 z-40 flex items-center gap-1.5 rounded-2xl border border-white/10 bg-[#111114]/95 p-1.5 backdrop-blur-xl md:hidden"
      >
        <div className="flex flex-1 items-center gap-1 overflow-x-auto no-scrollbar">
          {MODULES.map((m) => {
            const Icon = m.icon;
            const active = mobileView === 'report' && activeModule === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSelectModule(m.id);
                  onSelectMobileView('report');
                }}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-medium transition-colors ${
                  active ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
                <span>{m.short}</span>
              </button>
            );
          })}
        </div>

        <div className="h-6 w-px shrink-0 bg-white/10" />

        <button
          type="button"
          onClick={() => onSelectMobileView(mobileView === 'poster' ? 'report' : 'poster')}
          className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-medium transition-colors ${
            mobileView === 'poster' ? 'bg-emerald-400 text-zinc-950' : 'bg-white/[0.06] text-zinc-200'
          }`}
        >
          <Layers className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
          <span>Poster</span>
        </button>
      </nav>
    </>
  );
}
