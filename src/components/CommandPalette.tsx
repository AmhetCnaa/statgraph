import { useEffect, useState } from 'react';
import {
  Code2,
  Film,
  Github,
  HelpCircle,
  Instagram,
  Languages,
  Search,
  Swords,
} from 'lucide-react';
import type { Lang } from '../i18n';
import type { ModuleId } from '../types/studio';

interface CommandPaletteProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onSelectModule: (m: ModuleId) => void;
  onToggleLang: () => void;
  onOpenDrawer: () => void;
}

export function CommandPalette({
  open,
  lang,
  onClose,
  onSelectModule,
  onToggleLang,
  onOpenDrawer,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const isTr = lang === 'tr';

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  if (!open) return null;

  const actions = [
    {
      id: 'chess',
      label: isTr ? 'Chess.com Analiz Modülüne Geç' : 'Switch to Chess.com Module',
      icon: Swords,
      run: () => onSelectModule('chess'),
    },
    {
      id: 'letterboxd',
      label: isTr ? 'Letterboxd Analiz Modülüne Geç' : 'Switch to Letterboxd Module',
      icon: Film,
      run: () => onSelectModule('letterboxd'),
    },
    {
      id: 'github',
      label: isTr ? 'GitHub Analiz Modülüne Geç' : 'Switch to GitHub Module',
      icon: Code2,
      run: () => onSelectModule('github'),
    },
    {
      id: 'lang',
      label: isTr ? 'Dili Değiştir (TR ↔ EN)' : 'Toggle Language (TR ↔ EN)',
      icon: Languages,
      run: () => onToggleLang(),
    },
    {
      id: 'faq',
      label: isTr ? 'Menü & SSS Panelini Aç' : 'Open Menu & FAQ Drawer',
      icon: HelpCircle,
      run: () => onOpenDrawer(),
    },
    {
      id: 'ig',
      label: 'Instagram · @amhetcna',
      icon: Instagram,
      run: () => window.open('https://instagram.com/amhetcna', '_blank', 'noreferrer'),
    },
    {
      id: 'gh',
      label: 'GitHub · @amhetcnaa',
      icon: Github,
      run: () => window.open('https://github.com/amhetcnaa', '_blank', 'noreferrer'),
    },
  ];

  const filtered = actions.filter((a) =>
    a.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-24 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-view-enter w-full max-w-[480px] overflow-hidden rounded-2xl border border-white/10 bg-[#111114]"
      >
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3">
          <Search className="h-4 w-4 text-zinc-500" strokeWidth={1.6} />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isTr ? 'Komut veya modül ara…' : 'Search command or module…'}
            className="flex-1 bg-transparent text-[13.5px] text-zinc-100 placeholder-zinc-500 focus:outline-none"
          />
          <kbd className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-72 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-[12.5px] text-zinc-500">
              {isTr ? 'Eşleşen komut bulunamadı.' : 'No matching commands.'}
            </p>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <Icon className="h-4 w-4 text-zinc-400" strokeWidth={1.6} />
                  <span>{item.label}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
