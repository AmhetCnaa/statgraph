import { useState, type FormEvent } from 'react';
import { Check, Crown, KeyRound, X } from 'lucide-react';
import type { Lang } from '../i18n';
import { activateProKey } from '../utils/pro';

interface ProModalProps {
  open: boolean;
  lang: Lang;
  isPro: boolean;
  onClose: () => void;
  onUnlocked: () => void;
}

export function ProModal({ open, lang, isPro, onClose, onUnlocked }: ProModalProps) {
  const [keyInput, setKeyInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const isTr = lang === 'tr';

  if (!open) return null;

  function handleActivate(e: FormEvent) {
    e.preventDefault();
    if (activateProKey(keyInput)) {
      setError(null);
      setKeyInput('');
      onUnlocked();
      onClose();
    } else {
      setError(isTr ? 'Geçersiz lisans anahtarı.' : 'Invalid license key.');
    }
  }

  const proPerks = isTr
    ? [
        'Chess.com Stockfish 19 Canlı Hamle Kalitesi (Brilliant / Blunder)',
        'Kişisel Satranç Antrenör Reçetesi & VS Karşılaştırma Modu',
        '6 Platformlu Dijital Pasaport (SVG Radar + 3× PNG)',
        'Animasyonlu Tam Ekran STATGRAPH Wrapped Hikayesi',
        '9:16 Hikaye, Paper / Noir / Emerald Temaları & JSON/MD Çıktı',
      ]
    : [
        'Chess.com Stockfish 19 Live Move Quality (Brilliant / Blunder)',
        'Personal Chess Coach Prescription & VS Comparison Mode',
        'Cross-Platform Digital Passport (SVG Radar + 3× PNG)',
        'Animated Full-Screen STATGRAPH Wrapped Story',
        '9:16 Story, Paper / Noir / Emerald Themes & JSON/MD Export',
      ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-view-enter w-full max-w-[460px] overflow-hidden rounded-3xl border border-white/12 bg-[#111114] p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Crown className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <div>
              <span className="font-mono text-[10px] tracking-[0.14em] text-emerald-400">
                STATGRAPH PRO
              </span>
              <h2 className="text-[20px] font-semibold text-zinc-100">
                {isTr ? '₺99 / ay' : '$2.99 / mo'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-[13px] leading-relaxed text-zinc-400">
          {isTr
            ? 'Temel istatistikler ve 4:5 Obsidian poster her zaman ücretsiz. Pro ile tüm derin analiz, Stockfish 19 ve stüdyo temalarını aç.'
            : 'Core stats and 4:5 Obsidian posters are free forever. Unlock deep telemetry, Stockfish 19, and all studio themes with Pro.'}
        </p>

        <ul className="mt-5 space-y-2.5">
          {proPerks.map((perk) => (
            <li key={perk} className="flex items-start gap-2.5 text-[12.5px] text-zinc-200">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" strokeWidth={1.8} />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        {isPro ? (
          <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-center font-mono text-[12px] text-emerald-300">
            {isTr ? '✓ STATGRAPH PRO AKTİF' : '✓ STATGRAPH PRO ACTIVE'}
          </div>
        ) : (
          <>
            <a
              href="https://instagram.com/amhetcna"
              target="_blank"
              rel="noreferrer"
              className="mt-6 flex w-full items-center justify-center rounded-xl bg-zinc-100 px-4 py-2.5 text-[13px] font-semibold text-zinc-950 transition-all hover:bg-white"
            >
              {isTr ? 'Pro’ya Geç — ₺99 / ay' : 'Upgrade to Pro — $2.99 / mo'}
            </a>

            <form onSubmit={handleActivate} className="mt-4 border-t border-white/[0.07] pt-4">
              <label className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.08em] text-zinc-500">
                <KeyRound className="h-3 w-3" />
                {isTr ? 'LİSANS ANAHTARI İLE AKTİF ET' : 'ACTIVATE WITH LICENSE KEY'}
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="STATGRAPH-PRO-2026"
                  className="flex-1 rounded-xl border border-white/[0.09] bg-[#09090B] px-3 py-2 font-mono text-[12px] text-zinc-100 placeholder-zinc-600 focus:border-white/25 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-[12px] font-medium text-zinc-100 hover:bg-white/10"
                >
                  {isTr ? 'Aç' : 'Unlock'}
                </button>
              </div>
              {error && <p className="mt-1.5 text-[11.5px] text-rose-400">{error}</p>}
            </form>
          </>
        )}
      </div>
    </div>
  );
}
