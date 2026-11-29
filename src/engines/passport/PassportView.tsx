import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Check, Download, Fingerprint, Sparkles } from 'lucide-react';
import type { Lang } from '../../i18n';
import type { ModuleId } from '../../types/studio';
import type { ChessAnalysisResult } from '../chess/types';
import type { GitHubAnalysisResult } from '../github/types';
import type { GoodreadsAnalysisResult } from '../goodreads/types';
import type { LetterboxdAnalysisResult } from '../letterboxd/types';
import type { LichessAnalysisResult } from '../lichess/types';

export interface PassportAxis {
  key: string;
  label: string;
  score: number; // 0-100
  detail: string;
}

export interface PassportSynthesis {
  connectedCount: number;
  personaTitle: string;
  personaSubtitle: string;
  overallIndex: number;
  axes: PassportAxis[];
}

function clamp(n: number): number {
  return Math.max(8, Math.min(100, Math.round(n)));
}

export function computePassportSynthesis(
  chess: ChessAnalysisResult | null,
  lichess: LichessAnalysisResult | null,
  letterboxd: LetterboxdAnalysisResult | null,
  goodreads: GoodreadsAnalysisResult | null,
  github: GitHubAnalysisResult | null,
  lang: Lang
): PassportSynthesis {
  const isTr = lang === 'tr';

  const chessPeak = chess
    ? Math.max(0, ...chess.modes.map((m) => m.current ?? 0))
    : 0;
  const lichessPeak = lichess
    ? Math.max(0, ...lichess.perfs.map((p) => p.rating))
    : 0;
  const bestElo = Math.max(chessPeak, lichessPeak);
  const strategyScore =
    bestElo > 0 ? clamp((bestElo / 2400) * 100) : 12;

  const cinemaScore = letterboxd
    ? clamp(Math.log10(letterboxd.totalFilms + 1) * 38 + (letterboxd.eraSplit.classicPct * 0.25))
    : 12;

  const literatureScore = goodreads
    ? clamp(Math.log10(goodreads.totalPages + 1) * 24)
    : 12;

  const engineeringScore = github
    ? clamp(Math.log10(github.totalStars + github.publicRepos * 2 + 1) * 34)
    : 12;

  const streaks = [
    chess?.longestWinStreak ?? 0,
    lichess?.longestWinStreak ?? 0,
    letterboxd?.longestStreakDays ?? 0,
  ];
  const maxStreak = Math.max(0, ...streaks);
  const connectedCount = [chess, lichess, letterboxd, goodreads, github].filter(Boolean).length;
  const disciplineScore =
    connectedCount > 0 ? clamp(30 + maxStreak * 4 + connectedCount * 10) : 12;

  const axes: PassportAxis[] = [
    {
      key: 'strategy',
      label: isTr ? 'Strateji' : 'Strategy',
      score: strategyScore,
      detail: bestElo > 0 ? `${bestElo} Elo` : isTr ? 'Bağlı değil' : 'Not linked',
    },
    {
      key: 'cinema',
      label: isTr ? 'Sinema' : 'Cinema',
      score: cinemaScore,
      detail: letterboxd ? `${letterboxd.totalFilms} films` : isTr ? 'Bağlı değil' : 'Not linked',
    },
    {
      key: 'literature',
      label: isTr ? 'Edebiyat' : 'Literature',
      score: literatureScore,
      detail: goodreads ? `${goodreads.totalBooksRead} books` : isTr ? 'Bağlı değil' : 'Not linked',
    },
    {
      key: 'engineering',
      label: isTr ? 'Mühendislik' : 'Engineering',
      score: engineeringScore,
      detail: github ? `${github.publicRepos} repos` : isTr ? 'Bağlı değil' : 'Not linked',
    },
    {
      key: 'discipline',
      label: isTr ? 'İstikrar' : 'Discipline',
      score: disciplineScore,
      detail: connectedCount > 0 ? `${connectedCount}/5 active` : '0/5',
    },
  ];

  const sorted = [...axes].sort((a, b) => b.score - a.score);
  const top = sorted[0]?.key;

  let personaTitle = isTr ? 'Dijital Kaşif' : 'Digital Explorer';
  let personaSubtitle = isTr
    ? 'Çapraz platform kimliğinizi oluşturmak için en az 1–2 modül yükleyin.'
    : 'Load 1–2 modules to synthesize your cross-platform digital identity.';

  if (connectedCount >= 3) {
    personaTitle = isTr ? 'Rönesans Polimatı' : 'Renaissance Polymath';
    personaSubtitle = isTr
      ? 'Strateji, kültür ve mühendisliği tek bir zihinsel ritimde birleştiren çok yönlü profil.'
      : 'A multidisciplinary mind fusing strategy, culture, and engineering in one rhythm.';
  } else if (connectedCount > 0) {
    if (top === 'strategy') {
      personaTitle = isTr ? 'Taktik Stratejist' : 'Tactical Strategist';
      personaSubtitle = isTr
        ? 'Hesaplı risk alan, örüntü okuyan ve baskı altında karar üreten zihin.'
        : 'Pattern-driven thinker thriving on calculation and pressure.';
    } else if (top === 'cinema') {
      personaTitle = isTr ? 'Analitik Sinefil' : 'Analytical Auteur';
      personaSubtitle = isTr
        ? 'Görsel anlatı hafızası güçlü, seçici bir sinema küratörü.'
        : 'A selective cinema curator with deep visual memory.';
    } else if (top === 'literature') {
      personaTitle = isTr ? 'Edebiyat Arşivcisi' : 'Literary Archivist';
      personaSubtitle = isTr
        ? 'Uzun soluklu metinlerle beslenen derinlik odaklı okur.'
        : 'Depth-focused reader built on long-form literature.';
    } else if (top === 'engineering') {
      personaTitle = isTr ? 'Sistem Mimarı' : 'Systems Architect';
      personaSubtitle = isTr
        ? 'Kod ve açık kaynak üretimiyle iz bırakan yapıcı profil.'
        : 'Builder leaving a measurable footprint through code.';
    }
  }

  const overallIndex = Math.round(
    axes.reduce((s, a) => s + a.score, 0) / axes.length
  );

  return {
    connectedCount,
    personaTitle,
    personaSubtitle,
    overallIndex,
    axes,
  };
}

function PentagonRadar({ axes }: { axes: PassportAxis[] }) {
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 96;

  const pointAt = (idx: number, ratio: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const dataPoints = axes.map((a, i) => pointAt(i, a.score / 100));
  const polygon = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto h-64 w-64 overflow-visible">
      {/* Concentric pentagon rings */}
      {rings.map((r) => {
        const pts = [0, 1, 2, 3, 4]
          .map((i) => {
            const p = pointAt(i, r);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <polygon
            key={r}
            points={pts}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
          />
        );
      })}

      {/* Axis spokes */}
      {[0, 1, 2, 3, 4].map((i) => {
        const p = pointAt(i, 1);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="1"
          />
        );
      })}

      {/* Data polygon */}
      <polygon
        points={polygon}
        fill="rgba(52, 211, 153, 0.16)"
        stroke="#34D399"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Vertex dots & Labels */}
      {axes.map((a, i) => {
        const p = dataPoints[i];
        const lp = pointAt(i, 1.24);
        return (
          <g key={a.key}>
            <circle cx={p.x} cy={p.y} r="3.5" fill="#F4F4F5" />
            <text
              x={lp.x}
              y={lp.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#A1A1AA"
              fontSize="10.5"
              fontFamily="ui-monospace, monospace"
            >
              {a.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

interface PassportViewProps {
  synthesis: PassportSynthesis;
  connected: Record<Exclude<ModuleId, 'passport'>, boolean>;
  lang: Lang;
  onJumpModule: (m: ModuleId) => void;
  onLoadAllDemo: () => void;
}

export function PassportView({
  synthesis,
  connected,
  lang,
  onJumpModule,
  onLoadAllDemo,
}: PassportViewProps) {
  const isTr = lang === 'tr';
  const passportCardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  async function handleDownloadPassport() {
    if (!passportCardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(passportCardRef.current, {
        pixelRatio: 3,
        cacheBust: true,
        backgroundColor: '#09090B',
      });
      const link = document.createElement('a');
      link.download = `statgraph-passport-${synthesis.overallIndex}.png`;
      link.href = dataUrl;
      link.click();
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2400);
    } finally {
      setDownloading(false);
    }
  }

  const sources: { id: Exclude<ModuleId, 'passport'>; label: string }[] = [
    { id: 'chess', label: 'Chess.com' },
    { id: 'lichess', label: 'Lichess' },
    { id: 'letterboxd', label: 'Letterboxd' },
    { id: 'goodreads', label: 'Goodreads' },
    { id: 'spotify', label: 'Spotify' },
    { id: 'github', label: 'GitHub' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <section className="studio-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
              <Fingerprint className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <div>
              <span className="font-mono text-[10px] tracking-[0.14em] text-emerald-400">
                STATGRAPH DIGITAL PASSPORT
              </span>
              <h1 className="text-[22px] font-semibold text-zinc-100">
                {synthesis.personaTitle}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-xl border border-white/[0.08] bg-[#09090B] px-3.5 py-2 text-center">
              <div className="font-mono text-[9.5px] text-zinc-500">INDEX</div>
              <div className="font-mono text-[20px] font-semibold leading-none text-zinc-100 tabular">
                {synthesis.overallIndex}
              </div>
            </div>
            <button
              type="button"
              onClick={onLoadAllDemo}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-[12px] font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} />
              {isTr ? 'Örnek Doldur' : 'Fill Sample'}
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownloadPassport()}
              className="flex items-center gap-1.5 rounded-xl bg-zinc-100 px-4 py-2.5 text-[12.5px] font-medium text-zinc-950 transition-all hover:bg-white disabled:opacity-40"
            >
              {downloaded ? (
                <Check className="h-3.5 w-3.5" strokeWidth={1.8} />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
              )}
              {downloaded
                ? isTr
                  ? 'İndirildi (3×)'
                  : 'Saved (3×)'
                : downloading
                  ? isTr
                    ? 'Hazırlanıyor…'
                    : 'Rendering…'
                  : isTr
                    ? 'Pasaportu İndir (PNG)'
                    : 'Download Passport (PNG)'}
            </button>
          </div>
        </div>

        <p className="mt-3 max-w-[65ch] text-[13.5px] text-zinc-400">
          {synthesis.personaSubtitle}
        </p>

        {/* Connected Platforms Strip */}
        <div className="mt-5 flex flex-wrap gap-2">
          {sources.map((s) => {
            const isOn = connected[s.id];
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onJumpModule(s.id)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                  isOn
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-white/[0.08] bg-white/[0.02] text-zinc-500 hover:border-white/20 hover:text-zinc-200'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isOn ? 'bg-emerald-400' : 'bg-zinc-600'
                  }`}
                />
                {s.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Exportable Passport Card (Radar + 5 Axes Breakdown) */}
      <div
        ref={passportCardRef}
        className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#09090B] p-5"
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
          <div>
            <span className="font-mono text-[9.5px] tracking-[0.14em] text-emerald-400">
              STATGRAPH // DIGITAL PASSPORT
            </span>
            <div className="text-[18px] font-semibold text-zinc-100">
              {synthesis.personaTitle}
            </div>
          </div>
          <div className="text-right font-mono tabular">
            <div className="text-[9.5px] text-zinc-500">INDEX</div>
            <div className="text-[20px] font-semibold leading-none text-zinc-100">
              {synthesis.overallIndex}/100
            </div>
          </div>
        </div>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="studio-card flex flex-col items-center justify-center p-6 lg:col-span-6">
            <div className="mb-2 font-mono text-[10px] tracking-[0.12em] text-zinc-500">
              {isTr ? '5-EKSENLİ ZİHİN RADARI' : '5-AXIS MIND RADAR'}
            </div>
            <PentagonRadar axes={synthesis.axes} />
          </div>

          <div className="studio-card p-6 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <h3 className="text-[14px] font-medium text-zinc-100">
                {isTr ? 'Çapraz Platform Skorları' : 'Cross-Platform Scores'}
              </h3>
              <span className="font-mono text-[10px] text-zinc-500">0–100</span>
            </div>
            <div className="mt-4 space-y-3.5">
              {synthesis.axes.map((axis) => (
                <div key={axis.key} className="space-y-1">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-medium text-zinc-200">{axis.label}</span>
                    <span className="font-mono text-[11px] text-zinc-400 tabular">
                      {axis.detail} · <strong className="text-zinc-100">{axis.score}</strong>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-emerald-400"
                      style={{ width: `${axis.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between border-t border-white/[0.06] pt-2.5 font-mono text-[9.5px] text-zinc-500">
          <span>{synthesis.connectedCount}/5 PLATFORMS SYNCED</span>
          <span>STATGRAPH // DATA STUDIO</span>
        </div>
      </div>
    </div>
  );
}
