import { Code2, Film, Menu, Swords } from 'lucide-react';
import type { Lang } from '../i18n';
import type { ModuleId } from '../types/studio';

interface HeaderProps {
  activeModule: ModuleId;
  onSelectModule: (module: ModuleId) => void;
  lang: Lang;
  onToggleLang: () => void;
  onOpenDrawer: () => void;
  onOpenPalette: () => void;
}

export function Header({
  activeModule,
  onSelectModule,
  lang,
  onToggleLang,
  onOpenDrawer,
  onOpenPalette,
}: HeaderProps) {
  const pillTransform =
    activeModule === 'chess'
      ? 'translate-x-0'
      : activeModule === 'letterboxd'
        ? 'translate-x-full'
        : 'translate-x-[200%]';

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#09090B]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-zinc-900">
            <span className="h-2 w-2 rounded-full bg-zinc-100" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[14px] font-semibold tracking-[0.08em] text-zinc-100">
              STATGRAPHIA
            </span>
            <span className="hidden rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline">
              v2.0
            </span>
          </div>
        </div>

        {/* Ultra-smooth 3-Way Sliding Pill Module Switcher */}
        <nav
          aria-label="Modules"
          className="relative grid grid-cols-3 items-center rounded-full border border-white/[0.08] bg-[#111114] p-1"
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(33.333%-3px)] rounded-full bg-zinc-100 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${pillTransform}`}
          />
          <button
            type="button"
            onClick={() => onSelectModule('chess')}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors duration-200 ${
              activeModule === 'chess'
                ? 'text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Swords className="h-3.5 w-3.5" strokeWidth={1.6} />
            Chess.com
          </button>
          <button
            type="button"
            onClick={() => onSelectModule('letterboxd')}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors duration-200 ${
              activeModule === 'letterboxd'
                ? 'text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Film className="h-3.5 w-3.5" strokeWidth={1.6} />
            Letterboxd
          </button>
          <button
            type="button"
            onClick={() => onSelectModule('github')}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors duration-200 ${
              activeModule === 'github'
                ? 'text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" strokeWidth={1.6} />
            GitHub
          </button>
        </nav>

        {/* Right Controls: Command Palette + Sliding TR/EN Toggle + Menu */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Command palette"
            className="hidden items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#111114] px-3 py-1.5 font-mono text-[10.5px] text-zinc-400 transition-colors hover:border-white/20 hover:text-zinc-100 md:flex"
          >
            <span>⌘K</span>
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            aria-label="Switch language"
            className="relative grid w-[76px] grid-cols-2 items-center rounded-full border border-white/[0.08] bg-[#111114] p-0.5 font-mono text-[10.5px] font-medium"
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
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#111114] text-zinc-300 transition-colors hover:border-white/20 hover:text-white"
          >
            <Menu className="h-4 w-4" strokeWidth={1.7} />
          </button>
        </div>
      </div>
    </header>
  );
}
