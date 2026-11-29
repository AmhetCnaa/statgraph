import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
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
  const totalSlides = 5;

  useEffect(() => {
    if (!open) {
      setSlide(0);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlide((s) => Math.min(totalSlides - 1, s + 1));
      }
      if (e.key === 'ArrowLeft') setSlide((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#070709] px-5">
      {/* Subtle ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-[120px] transition-all duration-700"
        style={{
          background:
            slide === 0
              ? 'radial-gradient(circle, rgba(244,244,245,0.28), transparent 70%)'
              : slide === 1
                ? 'radial-gradient(circle, rgba(52,211,153,0.35), transparent 70%)'
                : slide === 2
                  ? 'radial-gradient(circle, rgba(161,161,170,0.32), transparent 70%)'
                  : slide === 3
                    ? 'radial-gradient(circle, rgba(52,211,153,0.38), transparent 70%)'
                    : 'radial-gradient(circle, rgba(244,244,245,0.35), transparent 70%)',
        }}
      />

      {/* Top Story Progress Bar */}
      <div className="absolute top-6 right-5 left-5 z-20 mx-auto flex max-w-[540px] items-center gap-2">
        {Array.from({ length: totalSlides }).map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Slide ${i + 1}`}
            onClick={() => setSlide(i)}
            className="h-1 flex-1 overflow-hidden rounded-full bg-white/15"
          >
            <div
              className={`h-full rounded-full bg-zinc-100 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                i <= slide ? 'w-full' : 'w-0'
              }`}
            />
          </button>
        ))}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close wrapped"
          className="ml-2 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-zinc-300 transition-colors hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main Framed Story Card */}
      <div
        key={slide}
        className="animate-view-enter relative z-10 w-full max-w-[460px] rounded-3xl border border-white/[0.1] bg-[#111114]/90 p-7 backdrop-blur-xl sm:p-9"
      >
        {/* SLIDE 0: COVER */}
        {slide === 0 && (
          <div className="flex flex-col items-center py-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-emerald-400">
              <Sparkles className="h-3 w-3" />
              STATGRAPH // 2026 WRAPPED
            </span>
            <h2 className="mt-7 font-serif text-[46px] leading-[1.02] text-zinc-100 italic sm:text-[54px]">
              {isTr ? 'Dijital İzinin' : 'Your Digital'}
              <br />
              <span className="not-italic font-sans font-semibold tracking-[-0.04em]">
                {isTr ? 'Hikayesi.' : 'Signature.'}
              </span>
            </h2>
            <p className="mt-4 max-w-[34ch] text-[13.5px] leading-relaxed text-zinc-400">
              {isTr
                ? `${synthesis.connectedCount} platformdaki oyun, sinema, kitap, müzik ve kod verilerin tek bir hikayede birleşti.`
                : `Your games, cinema, books, music, and code across ${synthesis.connectedCount} platforms — synthesized.`}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              {synthesis.axes.map((a) => (
                <span
                  key={a.key}
                  className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 font-mono text-[10.5px] text-zinc-300"
                >
                  {a.label} · {a.score}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* SLIDE 1: STRATEGY / CHESS */}
        {slide === 1 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.14em] text-emerald-400">
                01 // {isTr ? 'STRATEJİ & SATRANÇ' : 'STRATEGY & CHESS'}
              </span>
              <span className="font-mono text-[10.5px] text-zinc-500">
                {chess ? `@${chess.username}` : 'CHESS.COM'}
              </span>
            </div>

            {chess ? (
              <>
                <div className="flex items-end justify-between border-b border-white/[0.07] pb-5">
                  <div>
                    <div className="text-[12px] text-zinc-400">
                      {isTr ? 'Kazanma Oranı' : 'Win Rate'}
                    </div>
                    <div className="mt-1 font-serif text-[56px] leading-none text-zinc-100 tabular">
                      %{chess.overallWinRate.toFixed(1)}
                    </div>
                  </div>
                  <div className="text-right font-mono text-[11.5px] tabular">
                    <div className="text-zinc-200">{chess.totalGamesAnalyzed} games</div>
                    <div className="mt-1 text-emerald-400">{chess.longestWinStreak}W Streak</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {chess.modes.map((m) => (
                    <div key={m.mode} className="rounded-2xl border border-white/[0.07] bg-[#18181C] p-3 text-center">
                      <div className="font-mono text-[10px] text-zinc-500">{m.mode.toUpperCase()}</div>
                      <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                        {m.current ?? '—'}
                      </div>
                    </div>
                  ))}
                </div>

                {chess.bestOpenings[0] && (
                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
                    <div className="font-mono text-[10px] text-emerald-400">
                      {isTr ? 'EN GÜÇLÜ AÇILIŞIN' : 'SIGNATURE OPENING'}
                    </div>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <span className="truncate text-[15px] font-semibold text-zinc-100">
                        {chess.bestOpenings[0].name}
                      </span>
                      <span className="font-mono text-[13px] font-semibold text-emerald-400 tabular">
                        %{chess.bestOpenings[0].winRate.toFixed(0)}W
                      </span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-[13.5px] text-zinc-400">
                {isTr
                  ? 'Satranç slaytını doldurmak için Chess.com sekmesinden bir kullanıcı analiz et.'
                  : 'Analyze a Chess.com player to unlock your strategy slide.'}
              </div>
            )}
          </div>
        )}

        {/* SLIDE 2: CULTURE (CINEMA / MUSIC) */}
        {slide === 2 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.14em] text-zinc-400">
                02 // {isTr ? 'KÜLTÜR & RİTİM' : 'CULTURE & SOUND'}
              </span>
              <span className="font-mono text-[10.5px] text-zinc-500">
                {letterboxd ? 'LETTERBOXD' : spotify ? 'SPOTIFY' : 'ARCHIVE'}
              </span>
            </div>

            {letterboxd ? (
              <>
                <div className="flex items-end justify-between border-b border-white/[0.07] pb-5">
                  <div>
                    <div className="text-[12px] text-zinc-400">{letterboxd.archetype}</div>
                    <div className="mt-1 font-serif text-[56px] leading-none text-zinc-100 tabular">
                      {letterboxd.totalFilms}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-zinc-500">
                      {isTr ? 'İZLENEN FİLM' : 'FILMS WATCHED'}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular">
                    <div className="text-[24px] font-semibold text-emerald-400">
                      {letterboxd.averageRating?.toFixed(2) ?? '—'}★
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      ~{letterboxd.estimatedHours}h
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {letterboxd.decadeDistribution.slice(-4).map((d) => (
                    <div key={d.decade} className="space-y-1">
                      <div className="flex justify-between font-mono text-[11px] text-zinc-300 tabular">
                        <span>{d.decade}</span>
                        <span>{d.count} ({d.percentage.toFixed(0)}%)</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full bg-zinc-200"
                          style={{ width: `${Math.max(8, d.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : spotify ? (
              <>
                <div className="flex items-end justify-between border-b border-white/[0.07] pb-5">
                  <div>
                    <div className="text-[12px] text-zinc-400">{spotify.persona}</div>
                    <div className="mt-1 font-serif text-[56px] leading-none text-zinc-100 tabular">
                      {spotify.totalHours}h
                    </div>
                  </div>
                  <div className="text-right font-mono text-[11.5px] text-zinc-400 tabular">
                    <div>{spotify.uniqueArtists} artists</div>
                    <div className="text-emerald-400">{spotify.totalStreams} streams</div>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {spotify.topArtists.slice(0, 4).map((a, i) => (
                    <div key={a.name} className="flex items-center justify-between rounded-xl bg-[#18181C] px-3.5 py-2.5 text-[12.5px]">
                      <span className="truncate text-zinc-200">
                        <span className="mr-2 font-mono text-zinc-500">0{i + 1}</span>
                        {a.name}
                      </span>
                      <span className="font-mono text-[11px] text-zinc-400 tabular">{a.minutes}m</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-[13.5px] text-zinc-400">
                {isTr
                  ? 'Letterboxd veya Spotify verisi yüklediğinde kültür özetin burada canlanır.'
                  : 'Load Letterboxd or Spotify data to unlock your culture slide.'}
              </div>
            )}
          </div>
        )}

        {/* SLIDE 3: 5-AXIS MIND DNA */}
        {slide === 3 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.14em] text-emerald-400">
                03 // 5-AXIS MIND DNA
              </span>
              <span className="font-mono text-[10.5px] text-zinc-500">0–100</span>
            </div>
            <h3 className="text-[22px] font-semibold text-zinc-100">
              {isTr ? 'Zihinsel Profil Dağılımın' : 'Your Cognitive Profile'}
            </h3>
            <div className="space-y-3.5">
              {synthesis.axes.map((axis) => (
                <div key={axis.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-medium text-zinc-200">{axis.label}</span>
                    <span className="font-mono text-[11.5px] text-zinc-400 tabular">
                      {axis.detail} · <strong className="text-zinc-100">{axis.score}</strong>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all duration-700"
                      style={{ width: `${axis.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SLIDE 4: FINAL PASSPORT REVEAL */}
        {slide === 4 && (
          <div className="flex flex-col items-center py-4 text-center">
            <span className="font-mono text-[10px] tracking-[0.16em] text-emerald-400">
              04 // FINAL IDENTITY
            </span>
            <div className="mt-5 font-serif text-[64px] leading-none text-zinc-100 tabular">
              {synthesis.overallIndex}
              <span className="text-[24px] text-zinc-500">/100</span>
            </div>
            <h2 className="mt-3 text-[26px] font-semibold tracking-[-0.03em] text-zinc-100">
              {synthesis.personaTitle}
            </h2>
            <p className="mt-2 max-w-[34ch] text-[13px] leading-relaxed text-zinc-400">
              {synthesis.personaSubtitle}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-zinc-100 px-6 py-2.5 text-[13px] font-medium text-zinc-950 transition-all hover:bg-white"
            >
              {isTr ? 'Stüdyoya Dön & Poster İndir' : 'Back to Studio & Export'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="relative z-20 mt-6 flex items-center gap-4">
        <button
          type="button"
          disabled={slide === 0}
          onClick={() => setSlide((s) => Math.max(0, s - 1))}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-200 transition-all hover:border-white/30 disabled:opacity-25"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="font-mono text-[11px] text-zinc-500 tabular">
          {slide + 1} / {totalSlides}
        </span>
        <button
          type="button"
          onClick={() => {
            if (slide === totalSlides - 1) onClose();
            else setSlide((s) => s + 1);
          }}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-950 transition-all hover:bg-white"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
