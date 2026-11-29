import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import type { Lang } from '../i18n';
import type { PassportSynthesis } from '../engines/passport/PassportView';
import type { ChessAnalysisResult } from '../engines/chess/types';
import type { LetterboxdAnalysisResult } from '../engines/letterboxd/types';
import type { SpotifyAnalysisResult } from '../engines/spotify/types';

interface WrappedModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  synthesis: PassportSynthesis;
  chess: ChessAnalysisResult | null;
  letterboxd: LetterboxdAnalysisResult | null;
  spotify: SpotifyAnalysisResult | null;
}

export function WrappedModal({
  open,
  lang,
  onClose,
  synthesis,
  chess,
  letterboxd,
  spotify,
}: WrappedModalProps) {
  const [slide, setSlide] = useState(0);
  const isTr = lang === 'tr';

  const slides = [
    {
      eyebrow: 'STATGRAPH // WRAPPED 2026',
      big: isTr ? 'Dijital İzinin Hikayesi' : 'Your Digital Footprint',
      metric: `${synthesis.connectedCount}/5`,
      sub: isTr
        ? 'Platformların tek bir editoryal stüdyoda sentezlendi.'
        : 'Platforms synthesized into one editorial studio.',
    },
    {
      eyebrow: isTr ? 'STRATEJİ & SATRANÇ' : 'STRATEGY & CHESS',
      big: chess
        ? `${chess.totalGamesAnalyzed} ${isTr ? 'Oyun Analiz Edildi' : 'Games Analyzed'}`
        : isTr
          ? 'Satranç Verisi Bekleniyor'
          : 'Awaiting Chess Data',
      metric: chess ? `%${chess.overallWinRate.toFixed(1)}` : '—',
      sub: chess
        ? `${chess.bestOpenings[0] ? `Top: ${chess.bestOpenings[0].name}` : ''} · ${chess.longestWinStreak}G Streak`
        : isTr
          ? 'Chess.com veya Lichess hesabını bağlayarak bu slaytı doldur.'
          : 'Load your Chess.com or Lichess profile to populate this slide.',
    },
    {
      eyebrow: isTr ? 'KÜLTÜR & MÜZİK' : 'CULTURE & SOUND',
      big: letterboxd
        ? `${letterboxd.totalFilms} ${isTr ? 'Film' : 'Films'}`
        : spotify
          ? `${spotify.totalHours}h ${isTr ? 'Müzik' : 'Music'}`
          : isTr
            ? 'Sinema & Müzik'
            : 'Cinema & Sound',
      metric: letterboxd?.averageRating
        ? `${letterboxd.averageRating.toFixed(2)}★`
        : spotify
          ? `${spotify.uniqueArtists} artists`
          : '—',
      sub: letterboxd
        ? `${letterboxd.archetype} · ${letterboxd.topDecade?.decade ?? ''}`
        : spotify
          ? `${spotify.persona} · Top: ${spotify.topArtists[0]?.name ?? ''}`
          : isTr
            ? 'Letterboxd veya Spotify verini ekleyerek kültür özetini gör.'
            : 'Add Letterboxd or Spotify data to unlock your culture slide.',
    },
    {
      eyebrow: 'DIGITAL PASSPORT',
      big: synthesis.personaTitle,
      metric: `${synthesis.overallIndex}/100`,
      sub: synthesis.personaSubtitle,
    },
  ];

  useEffect(() => {
    if (!open) {
      setSlide(0);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setSlide((s) => Math.min(slides.length - 1, s + 1));
      if (e.key === 'ArrowLeft') setSlide((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, slides.length]);

  if (!open) return null;

  const current = slides[slide];

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#09090B]/96 px-6 backdrop-blur-2xl">
      {/* Top Story Progress Bars */}
      <div className="absolute top-6 right-6 left-6 mx-auto flex max-w-[520px] items-center gap-2">
        {slides.map((_, i) => (
          <div
            key={i}
            className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"
          >
            <div
              className={`h-full rounded-full bg-zinc-100 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                i <= slide ? 'w-full' : 'w-0'
              }`}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close wrapped"
          className="ml-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-zinc-300 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Center Cinematic Slide */}
      <div
        key={slide}
        className="animate-view-enter flex max-w-[540px] flex-col items-center text-center"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 font-mono text-[10.5px] tracking-[0.14em] text-emerald-400">
          <Sparkles className="h-3 w-3" />
          {current.eyebrow}
        </span>

        <div className="mt-8 font-serif text-[72px] leading-none text-zinc-100 tabular sm:text-[88px]">
          {current.metric}
        </div>

        <h2 className="mt-5 text-[28px] font-semibold tracking-[-0.03em] text-zinc-100 sm:text-[34px]">
          {current.big}
        </h2>

        <p className="mt-3 max-w-[42ch] text-[14.5px] leading-relaxed text-zinc-400">
          {current.sub}
        </p>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-8 flex items-center gap-4">
        <button
          type="button"
          disabled={slide === 0}
          onClick={() => setSlide((s) => Math.max(0, s - 1))}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-200 transition-all hover:border-white/30 disabled:opacity-25"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="font-mono text-[11px] text-zinc-500 tabular">
          {slide + 1} / {slides.length}
        </span>
        <button
          type="button"
          onClick={() => {
            if (slide === slides.length - 1) onClose();
            else setSlide((s) => s + 1);
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-zinc-950 transition-all hover:bg-white"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
