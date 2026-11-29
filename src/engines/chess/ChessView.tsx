import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Clock,
  Flame,
  Link2,
  Search,
  Swords,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { ProgressBar } from '../../components/ProgressBar';
import { ProLockCard } from '../../components/ProLockCard';
import { COPY, trLabel, type Lang } from '../../i18n';
import { getRecentProfiles, saveRecentProfile } from '../../utils/history';
import { analyzeChessPlayer } from './chessEngine';
import {
  runStreamingStockfishAnalysis,
  type StockfishMoveQuality,
} from './stockfishAnalyzer';
import type { ChessAnalysisResult, EloPoint, OutcomeAnatomyItem } from './types';

interface ChessViewProps {
  data: ChessAnalysisResult | null;
  onResult: (result: ChessAnalysisResult) => void;
  lang: Lang;
  initialUsername?: string;
  isPro: boolean;
  onRequirePro: () => void;
}

const SAMPLE_PLAYERS = ['amhetcna', 'MagnusCarlsen', 'Hikaru'];

const ANATOMY_COLORS: Record<OutcomeAnatomyItem['key'], string> = {
  checkmate: '#34D399',
  resigned: '#E4E4E7',
  timeout: '#FB7185',
  other: '#52525B',
};

function EloSparkline({ points }: { points: EloPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (points.length < 2) {
    return (
      <div className="flex h-24 items-center justify-center text-[12px] text-zinc-500">
        Not enough games for trajectory chart.
      </div>
    );
  }

  const width = 520;
  const height = 104;
  const padX = 6;
  const padY = 10;

  const ratings = points.map((p) => p.rating);
  const minR = Math.min(...ratings);
  const maxR = Math.max(...ratings);
  const range = Math.max(10, maxR - minR);

  const coords = points.map((p, idx) => {
    const x = padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (p.rating - minR) / range) * (height - padY * 2);
    return { x, y, rating: p.rating, date: p.date };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;
  const activePoint = hoverIdx !== null ? coords[hoverIdx] : coords[coords.length - 1];
  const isUp = points[points.length - 1].rating >= points[0].rating;
  const strokeColor = isUp ? '#34D399' : '#FB7185';

  return (
    <div
      className="relative w-full"
      onMouseLeave={() => setHoverIdx(null)}
    >
      {hoverIdx !== null && (
        <div className="pointer-events-none absolute -top-2 right-0 z-10 rounded-full border border-white/15 bg-[#09090B]/95 px-2.5 py-0.5 font-mono text-[10.5px] text-zinc-100 tabular">
          {activePoint.date} · <strong style={{ color: strokeColor }}>{activePoint.rating} Elo</strong>
        </div>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-24 w-full cursor-crosshair overflow-visible"
        preserveAspectRatio="none"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          setHoverIdx(Math.round(ratio * (coords.length - 1)));
        }}
      >
        <defs>
          <linearGradient id="eloFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#eloFill)" />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-sparkline-draw"
        />
        {hoverIdx !== null && (
          <line
            x1={activePoint.x}
            y1={0}
            x2={activePoint.x}
            y2={height}
            stroke="rgba(255,255,255,0.22)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
        )}
        <circle cx={activePoint.x} cy={activePoint.y} r="4" fill={strokeColor} />
      </svg>
      <div className="mt-1 flex items-center justify-between font-mono text-[10.5px] text-zinc-500 tabular">
        <span>{points[0].date} · {points[0].rating}</span>
        <span>Min {minR} · Max {maxR}</span>
        <span>{points[points.length - 1].date} · {points[points.length - 1].rating}</span>
      </div>
    </div>
  );
}

function SegmentedAnatomyBar({
  title,
  items,
  total,
  gamesWord,
}: {
  title: string;
  items: OutcomeAnatomyItem[];
  total: number;
  gamesWord: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <span className="text-[12.5px] font-medium text-zinc-300">{title}</span>
        <span className="font-mono text-[11px] text-zinc-500 tabular">
          {total} {gamesWord}
        </span>
      </div>

      <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full bg-white/[0.06]">
        {items.map((item) =>
          item.percentage > 0 ? (
            <div
              key={item.key}
              className="h-full rounded-full"
              style={{
                width: `${item.percentage}%`,
                backgroundColor: ANATOMY_COLORS[item.key],
              }}
              title={`${item.label}: ${item.count} (${item.percentage}%)`}
            />
          ) : null
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
        {items.map((item) => (
          <div key={item.key} className="flex items-center justify-between text-[12px]">
            <span className="flex items-center gap-1.5 text-zinc-400">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: ANATOMY_COLORS[item.key] }}
              />
              {item.label}
            </span>
            <span className="font-mono text-[11px] text-zinc-200 tabular">
              {item.percentage.toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChessView({ data, onResult, lang, initialUsername, isPro, onRequirePro }: ChessViewProps) {
  const t = COPY[lang].chess;
  const [username, setUsername] = useState(data?.username ?? initialUsername ?? '');
  const [activeTab, setActiveTab] = useState<'overview' | 'deep' | 'records' | 'vs'>('overview');
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [recentUsers, setRecentUsers] = useState<string[]>(() => getRecentProfiles('chess'));
  const [sfQuality, setSfQuality] = useState<StockfishMoveQuality | null>(null);

  // Background streaming Stockfish 19 analysis for last 10 games (Pro)
  useEffect(() => {
    if (!isPro || !data || data.recentPgns.length === 0) {
      setSfQuality(null);
      return;
    }
    const controller = new AbortController();
    void runStreamingStockfishAnalysis(
      data.recentPgns,
      (snapshot) => setSfQuality(snapshot),
      controller.signal
    );
    return () => controller.abort();
  }, [data, isPro]);

  // VS Mode state
  const [vsInput, setVsInput] = useState('');
  const [vsData, setVsData] = useState<ChessAnalysisResult | null>(null);
  const [vsLoading, setVsLoading] = useState(false);
  const [vsError, setVsError] = useState<string | null>(null);

  useEffect(() => {
    if (initialUsername && !data) {
      void runAnalysis(initialUsername);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUsername]);

  async function runVsAnalysis(target: string) {
    const trimmed = target.trim();
    if (!trimmed) return;
    setVsInput(trimmed);
    setVsLoading(true);
    setVsError(null);
    try {
      const res = await analyzeChessPlayer(trimmed);
      setVsData(res);
    } catch (err) {
      setVsError(err instanceof Error ? err.message : 'Rakip verisi alınamadı.');
    } finally {
      setVsLoading(false);
    }
  }

  function handleCopyLink() {
    if (!data) return;
    const url = `${window.location.origin}${window.location.pathname}?module=chess&user=${encodeURIComponent(data.username)}`;
    void navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function runAnalysis(targetUsername: string) {
    const trimmed = targetUsername.trim();
    if (!trimmed) return;
    setUsername(trimmed);
    setLoading(true);
    setError(null);
    setStage(
      lang === 'tr'
        ? 'Chess.com API bağlantısı kuruluyor…'
        : 'Connecting to Chess.com API…'
    );

    try {
      const result = await analyzeChessPlayer(trimmed, (msg) =>
        setStage(
          lang === 'tr'
            ? msg
            : msg.includes('arşivi')
              ? 'Parsing last 3 months game archive…'
              : 'Fetching profile & rating stats…'
        )
      );
      setRecentUsers(saveRecentProfile('chess', result.username));
      onResult(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.'
      );
    } finally {
      setLoading(false);
      setStage('');
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runAnalysis(username);
  }

  return (
    <div className="space-y-6">
      {/* Search Card */}
      <section className="studio-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-[22px] font-semibold text-zinc-100">
              {t.title}
            </h1>
            <p className="mt-1 text-[13.5px] text-zinc-400">
              {t.subtitle}
            </p>
          </div>
          <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 font-mono text-[10.5px] text-zinc-400">
            {t.badge}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t.placeholder}
              aria-label="Chess.com username"
              className="w-full rounded-xl border border-white/[0.09] bg-[#09090B] py-2.5 pr-4 pl-10 text-[13.5px] text-zinc-100 placeholder-zinc-500 transition-colors focus:border-white/25 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !username.trim()}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-zinc-100 px-5 py-2.5 text-[13px] font-medium text-zinc-950 transition-all hover:bg-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-35"
          >
            {t.analyzeBtn}
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </form>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="text-[11.5px] text-zinc-500">{t.quickTry}</span>
          {[...recentUsers, ...SAMPLE_PLAYERS]
            .filter(
              (name, idx, arr) =>
                arr.findIndex((x) => x.toLowerCase() === name.toLowerCase()) === idx
            )
            .slice(0, 5)
            .map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={loading}
              onClick={() => void runAnalysis(sample)}
              className="rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-300 transition-colors hover:border-white/20 hover:text-white disabled:opacity-40"
            >
              {sample}
            </button>
          ))}
        </div>

        {loading && (
          <div className="mt-5">
            <ProgressBar label={stage} />
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] p-3.5 text-[13px] text-rose-200">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-400"
              strokeWidth={1.6}
            />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Skeleton */}
      {loading && !data && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="animate-monograph-skeleton studio-card h-28"
              />
            ))}
          </div>
          <div className="animate-monograph-skeleton studio-card h-44" />
        </div>
      )}

      {/* Report */}
      {data && (
        <div className="space-y-6">
          {/* Player Summary Banner */}
          <div className="studio-card flex flex-wrap items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-3.5">
              {data.avatar ? (
                <img
                  src={data.avatar}
                  alt={data.displayName}
                  className="h-12 w-12 rounded-2xl border border-white/10 object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-zinc-800 font-semibold text-zinc-200">
                  {data.displayName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  {data.title && (
                    <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-950">
                      {data.title}
                    </span>
                  )}
                  <h2 className="text-[20px] font-semibold text-zinc-100">
                    {data.displayName}
                  </h2>
                  <span className="font-mono text-[12px] text-zinc-500">
                    @{data.username}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[11.5px] text-zinc-400 tabular">
                  {data.totalGamesAnalyzed} {t.games} ·{' '}
                  {data.analyzedMonths.join(' / ') || (lang === 'tr' ? 'Arşiv yok' : 'No archive')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 tabular">
              <div>
                <div className="text-[11px] text-zinc-400">{t.winRate}</div>
                <div className="text-[26px] font-semibold leading-tight text-zinc-100">
                  %{data.overallWinRate.toFixed(1)}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2 font-mono text-[11.5px] text-zinc-400">
                <span className="text-emerald-400">{data.overallWins}{lang === 'tr' ? 'G' : 'W'}</span> ·{' '}
                <span>{data.overallDraws}{lang === 'tr' ? 'B' : 'D'}</span> ·{' '}
                <span className="text-rose-400">{data.overallLosses}{lang === 'tr' ? 'M' : 'L'}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
                {copied
                  ? lang === 'tr'
                    ? 'Kopyalandı'
                    : 'Copied'
                  : lang === 'tr'
                    ? 'Link'
                    : 'Share'}
              </button>
            </div>
          </div>

          {/* Clean 4-Tab Report Switcher */}
          <div className="relative grid grid-cols-4 rounded-2xl border border-white/[0.08] bg-[#111114] p-1">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(25%-2px)] rounded-xl bg-zinc-100 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                activeTab === 'overview'
                  ? 'translate-x-0'
                  : activeTab === 'deep'
                    ? 'translate-x-full'
                    : activeTab === 'records'
                      ? 'translate-x-[200%]'
                      : 'translate-x-[300%]'
              }`}
            />
            {(
              [
                { id: 'overview', label: t.tabOverview },
                { id: 'deep', label: t.tabDeep },
                { id: 'records', label: t.tabRecords },
                { id: 'vs', label: 'VS' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative z-10 truncate rounded-xl px-1 py-2 text-[11px] font-medium transition-colors sm:text-[12px] ${
                  activeTab === tab.id ? 'text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div key="chess-overview" className="animate-view-enter space-y-6">
          {/* Weekly Digest Banner */}
          <section className="studio-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <span className="font-mono text-[10px] tracking-[0.12em] text-zinc-500">
                {lang === 'tr' ? 'HAFTALIK ÖZET · SON 7 GÜN' : 'WEEKLY DIGEST · LAST 7 DAYS'}
              </span>
              <div className="mt-1 text-[14px] font-medium text-zinc-100 tabular">
                {data.weeklyDigest.games > 0
                  ? `${data.weeklyDigest.games} ${t.games} · ${data.weeklyDigest.wins}${lang === 'tr' ? 'G' : 'W'} / ${data.weeklyDigest.draws}${lang === 'tr' ? 'B' : 'D'} / ${data.weeklyDigest.losses}${lang === 'tr' ? 'M' : 'L'}`
                  : lang === 'tr'
                    ? 'Son 7 günde oyun kaydı yok'
                    : 'No games in the last 7 days'}
              </div>
            </div>
            {data.weeklyDigest.games > 0 && (
              <div className="flex items-center gap-3 font-mono text-[12px] tabular">
                <span className="rounded-full bg-white/[0.05] px-3 py-1 text-zinc-200">
                  %{data.weeklyDigest.winRate.toFixed(0)} WIN
                </span>
                {data.weeklyDigest.ratingDelta !== null && (
                  <span
                    className={`rounded-full px-3 py-1 font-medium ${
                      data.weeklyDigest.ratingDelta >= 0
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-rose-500/10 text-rose-400'
                    }`}
                  >
                    {data.weeklyDigest.ratingDelta >= 0
                      ? `+${data.weeklyDigest.ratingDelta}`
                      : data.weeklyDigest.ratingDelta}{' '}
                    Elo
                  </span>
                )}
              </div>
            )}
          </section>

          {/* Live Streaming Stockfish 19 Move Quality (Pro) */}
          {!isPro ? (
            <ProLockCard
              title={
                lang === 'tr'
                  ? 'Stockfish 19 Canlı Hamle Kalitesi (Son 10 Oyun)'
                  : 'Stockfish 19 Live Move Quality (Last 10 Games)'
              }
              description={
                lang === 'tr'
                  ? 'Harika (!!), Çok İyi (!), En İyi (★) ve Büyük Hata (??) sayılarını tarayıcıda gerçek Stockfish 19 ile hesapla.'
                  : 'Compute real Brilliant (!!), Great (!), Best (★), and Blunder (??) counts locally with Stockfish 19.'
              }
              lang={lang}
              onUpgrade={onRequirePro}
            />
          ) : sfQuality && (
            <section className="studio-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      sfQuality.running ? 'animate-pulse bg-emerald-400' : 'bg-emerald-400'
                    }`}
                  />
                  <h3 className="text-[14px] font-medium text-zinc-100">
                    {lang === 'tr'
                      ? 'Hamle Kalitesi (Stockfish 19 · Son 10 Oyun)'
                      : 'Move Quality (Stockfish 19 · Last 10 Games)'}
                  </h3>
                </div>
                <span className="font-mono text-[11px] text-zinc-400 tabular">
                  {sfQuality.running
                    ? lang === 'tr'
                      ? `Analiz ediliyor: ${sfQuality.completedGames} / ${sfQuality.totalGames} oyun…`
                      : `Analyzing: ${sfQuality.completedGames} / ${sfQuality.totalGames} games…`
                    : lang === 'tr'
                      ? `${sfQuality.completedGames} / ${sfQuality.totalGames} oyun tamamlandı`
                      : `${sfQuality.completedGames} / ${sfQuality.totalGames} games complete`}
                </span>
              </div>

              {sfQuality.running && (
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                    style={{
                      width: `${Math.max(
                        6,
                        Math.round((sfQuality.completedGames / Math.max(1, sfQuality.totalGames)) * 100)
                      )}%`,
                    }}
                  />
                </div>
              )}

              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                <div className="studio-subcard p-3 text-center">
                  <div className="font-mono text-[11px] font-semibold text-teal-400">!!</div>
                  <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                    {sfQuality.brilliant}
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {lang === 'tr' ? 'Harika' : 'Brilliant'}
                  </div>
                </div>
                <div className="studio-subcard p-3 text-center">
                  <div className="font-mono text-[11px] font-semibold text-sky-400">!</div>
                  <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                    {sfQuality.great}
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {lang === 'tr' ? 'Çok İyi' : 'Great'}
                  </div>
                </div>
                <div className="studio-subcard p-3 text-center">
                  <div className="font-mono text-[11px] font-semibold text-emerald-400">★</div>
                  <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                    {sfQuality.best}
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {lang === 'tr' ? 'En İyi' : 'Best'}
                  </div>
                </div>
                <div className="studio-subcard p-3 text-center">
                  <div className="font-mono text-[11px] font-semibold text-zinc-400">?!</div>
                  <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                    {sfQuality.inaccuracy}
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {lang === 'tr' ? 'Kesinsizlik' : 'Inaccuracy'}
                  </div>
                </div>
                <div className="studio-subcard p-3 text-center">
                  <div className="font-mono text-[11px] font-semibold text-amber-300">?</div>
                  <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                    {sfQuality.mistake}
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {lang === 'tr' ? 'Hata' : 'Mistake'}
                  </div>
                </div>
                <div className="studio-subcard p-3 text-center">
                  <div className="font-mono text-[11px] font-semibold text-rose-400">??</div>
                  <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                    {sfQuality.blunder}
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {lang === 'tr' ? 'Büyük Hata' : 'Blunder'}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 1. Elo & Mode Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {data.modes.map((m) => (
              <div key={m.mode} className="studio-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-medium text-zinc-400">
                    {m.mode}
                  </span>
                  <span className="rounded-full bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-zinc-400 tabular">
                    {t.best} {m.best ?? '—'}
                  </span>
                </div>
                <div className="mt-3 text-[32px] font-semibold leading-none tracking-[-0.03em] text-zinc-100 tabular">
                  {m.current ?? '—'}
                </div>
                <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-zinc-500 tabular">
                  <span>
                    <span className="text-emerald-400">{m.wins}{lang === 'tr' ? 'G' : 'W'}</span> / {m.draws}{lang === 'tr' ? 'B' : 'D'} /{' '}
                    <span className="text-rose-400">{m.losses}{lang === 'tr' ? 'M' : 'L'}</span>
                  </span>
                  <span className="text-zinc-300">%{m.winRate.toFixed(0)}</span>
                </div>
              </div>
            ))}
          </section>

          {/* 2. Elo Trend Sparkline + Deep Highlights */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="studio-card p-5 lg:col-span-7">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-[14px] font-medium text-zinc-100">
                    {t.eloTrend} ({data.primaryTimeClass})
                  </h3>
                  <p className="text-[11.5px] text-zinc-500">
                    {t.eloTrendSub}
                  </p>
                </div>
                {data.ratingDelta !== null && (
                  <span
                    className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium tabular ${
                      data.ratingDelta >= 0
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-rose-500/10 text-rose-400'
                    }`}
                  >
                    {data.ratingDelta >= 0 ? (
                      <TrendingUp className="h-3.5 w-3.5" strokeWidth={1.7} />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" strokeWidth={1.7} />
                    )}
                    {data.ratingDelta >= 0 ? `+${data.ratingDelta}` : data.ratingDelta}
                  </span>
                )}
              </div>
              <EloSparkline points={data.eloHistory} />
            </div>

            <div className="grid grid-cols-2 gap-3 lg:col-span-5">
              <div className="studio-card flex flex-col justify-between p-4">
                <div className="flex items-center gap-1.5 text-[11.5px] text-zinc-400">
                  <Trophy className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.6} />
                  {t.bestWin}
                </div>
                <div className="mt-2">
                  <div className="text-[22px] font-semibold leading-tight text-zinc-100 tabular">
                    {data.bestWin ? data.bestWin.opponentRating : '—'}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10.5px] text-zinc-500">
                    {data.bestWin ? `vs ${data.bestWin.opponent}` : '—'}
                  </div>
                </div>
              </div>

              <div className="studio-card flex flex-col justify-between p-4">
                <div className="flex items-center gap-1.5 text-[11.5px] text-zinc-400">
                  <Flame className="h-3.5 w-3.5 text-zinc-300" strokeWidth={1.6} />
                  {t.longestStreak}
                </div>
                <div className="mt-2">
                  <div className="text-[22px] font-semibold leading-tight text-emerald-400 tabular">
                    {data.longestWinStreak}{lang === 'tr' ? 'G' : 'W'}
                  </div>
                  <div className="mt-0.5 font-mono text-[10.5px] text-zinc-500 tabular">
                    {t.lossStreak}: {data.longestLossStreak}{lang === 'tr' ? 'M' : 'L'}
                  </div>
                </div>
              </div>

              <div className="studio-card flex flex-col justify-between p-4">
                <div className="text-[11.5px] text-zinc-400">{t.avgOppElo}</div>
                <div className="mt-2 text-[22px] font-semibold leading-tight text-zinc-100 tabular">
                  {data.avgOpponentRating ?? '—'}
                </div>
                <div className="mt-0.5 font-mono text-[10.5px] text-zinc-500 tabular">
                  {t.avgMoves}: {data.avgMoves ?? '—'}
                </div>
              </div>

              <div className="studio-card flex flex-col justify-between p-4">
                <div className="text-[11.5px] text-zinc-400">{t.avgAccuracy}</div>
                <div className="mt-2 text-[22px] font-semibold leading-tight text-zinc-100 tabular">
                  {data.avgAccuracy !== null ? `%${data.avgAccuracy.toFixed(1)}` : '—'}
                </div>
                <div className="mt-0.5 font-mono text-[10.5px] text-zinc-500 tabular">
                  {data.reviewedGamesCount > 0
                    ? `${data.reviewedGamesCount} ${t.reviewedGames}`
                    : t.noReviewed}
                </div>
              </div>
            </div>
          </section>

          {/* TAB 2: DEEP ANALYTICS & DNA */}
          </div>
          )}
          {activeTab === 'deep' && (
            <div key="chess-deep" className="animate-view-enter space-y-6">
          {/* Personal Coach Rx (Actionable Elo Insights) */}
          <section className="studio-card p-5">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <h3 className="text-[14px] font-medium text-zinc-100">
                {lang === 'tr' ? 'Kişisel Antrenör Reçetesi' : 'Personal Coach Prescription'}
              </h3>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-400">
                ACTIONABLE RX
              </span>
            </div>
            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(() => {
                const tips: { title: string; body: string; tone: 'good' | 'warn' }[] = [];
                const worstSlot = [...data.timeOfDay]
                  .filter((s) => s.games >= 5)
                  .sort((a, b) => a.winRate - b.winRate)[0];
                if (worstSlot && worstSlot.winRate < 46) {
                  tips.push({
                    tone: 'warn',
                    title: lang === 'tr' ? `${worstSlot.slot} (${worstSlot.hours}) Uyarısı` : `Avoid ${worstSlot.hours} Sessions`,
                    body:
                      lang === 'tr'
                        ? `Bu saat diliminde kazanma oranın %${worstSlot.winRate.toFixed(0)} (${worstSlot.games} maç). Bu saatlerde dereceli maçları azaltmak Elo’nu korur.`
                        : `Your win rate drops to ${worstSlot.winRate.toFixed(0)}% across ${worstSlot.games} games in this window.`,
                  });
                }
                const timeoutLoss = data.lossAnatomy.find((a) => a.key === 'timeout');
                if (timeoutLoss && timeoutLoss.percentage >= 25) {
                  tips.push({
                    tone: 'warn',
                    title: lang === 'tr' ? 'Zaman Baskısı Alarmı' : 'Clock Pressure Alert',
                    body:
                      lang === 'tr'
                        ? `Mağlubiyetlerinin %${timeoutLoss.percentage.toFixed(0)}’i süre bitiminden geliyor. Eklemeli (increment) zaman kontrolü dene.`
                        : `${timeoutLoss.percentage.toFixed(0)}% of your losses come from timeouts. Consider playing with increment.`,
                  });
                }
                if (data.worstOpenings[0]) {
                  const op = data.worstOpenings[0];
                  tips.push({
                    tone: 'warn',
                    title: lang === 'tr' ? `Açılış Açığı: ${op.name}` : `Opening Leak: ${op.name}`,
                    body:
                      lang === 'tr'
                        ? `${op.eco} açılışında ${op.games} maçta %${op.lossRate.toFixed(0)} mağlubiyet oranın var. Alternatif varyant çalış.`
                        : `${op.lossRate.toFixed(0)}% loss rate in ${op.games} games (${op.eco}). Review key lines or switch sidelines.`,
                  });
                }
                if (data.bestOpenings[0]) {
                  const op = data.bestOpenings[0];
                  tips.push({
                    tone: 'good',
                    title: lang === 'tr' ? `En Güçlü Silahın: ${op.name}` : `Signature Weapon: ${op.name}`,
                    body:
                      lang === 'tr'
                        ? `${op.eco} ile %${op.winRate.toFixed(0)} kazanma oranına sahipsin (${op.games} maç). Repertuvarını bunun üzerine kur.`
                        : `${op.winRate.toFixed(0)}% win rate across ${op.games} games (${op.eco}). Keep steering games here.`,
                  });
                }
                return tips.slice(0, 4).map((tip) => (
                  <div key={tip.title} className="studio-subcard p-3.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          tip.tone === 'good' ? 'bg-emerald-400' : 'bg-rose-400'
                        }`}
                      />
                      <span className="text-[12.5px] font-medium text-zinc-100">{tip.title}</span>
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-zinc-400">
                      {tip.body}
                    </p>
                  </div>
                ));
              })()}
            </div>
          </section>

          {/* 2.5 Opponent Elo Brackets & Game Length Phases */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="studio-card p-5">
              <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {t.brackets}
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">ELO DIFF</span>
              </div>
              <div className="space-y-3">
                {data.ratingBrackets.map((b) => (
                  <div key={b.label} className="studio-subcard flex items-center justify-between p-3.5">
                    <div>
                      <div className="text-[13px] font-medium text-zinc-200">{trLabel(b.label, lang)}</div>
                      <div className="font-mono text-[10.5px] text-zinc-500 tabular">
                        {b.sub} · {b.games} {t.games} ({b.wins}{lang === 'tr' ? 'G' : 'W'}/{b.draws}{lang === 'tr' ? 'B' : 'D'}/{b.losses}{lang === 'tr' ? 'M' : 'L'})
                      </div>
                    </div>
                    <span
                      className={`font-mono text-[14px] font-semibold tabular ${
                        b.winRate >= 50 ? 'text-emerald-400' : 'text-zinc-300'
                      }`}
                    >
                      %{b.winRate.toFixed(0)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="studio-card p-5">
              <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {t.lengths}
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">MOVES</span>
              </div>
              <div className="space-y-3">
                {data.gameLengths.map((l) => (
                  <div key={l.label} className="studio-subcard p-3.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[13px] font-medium text-zinc-200">{trLabel(l.label, lang)}</span>
                        <span className="ml-2 font-mono text-[10.5px] text-zinc-500">
                          {trLabel(l.range, lang)}
                        </span>
                      </div>
                      <span className="font-mono text-[13px] font-semibold text-zinc-100 tabular">
                        %{l.winRate.toFixed(0)}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-zinc-200"
                        style={{ width: `${Math.min(100, l.winRate)}%` }}
                      />
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-zinc-500 tabular">
                      {l.games} {t.games} · {l.wins} {lang === 'tr' ? 'galibiyet' : 'wins'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 2.8 Day of Week + Top Rivals */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="studio-card p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {t.dayOfWeek}
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">MON – SUN</span>
              </div>
              <div className="grid h-36 grid-cols-7 items-end gap-2">
                {data.dayOfWeek.map((d) => {
                  const h = d.games > 0 ? Math.max(10, Math.round(d.winRate)) : 4;
                  return (
                    <div key={d.day} className="flex h-full flex-col items-center justify-end gap-1.5">
                      <span className="font-mono text-[10px] text-zinc-400 tabular">
                        {d.games > 0 ? `%${d.winRate.toFixed(0)}` : ''}
                      </span>
                      <div className="flex w-full flex-1 items-end overflow-hidden rounded-lg bg-white/[0.04]">
                        <div
                          style={{ height: `${h}%` }}
                          className={`w-full rounded-t-md ${
                            d.winRate >= 55 ? 'bg-emerald-400/90' : 'bg-zinc-400/75'
                          }`}
                        />
                      </div>
                      <span className="font-mono text-[10.5px] text-zinc-500">{d.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="studio-card p-5 lg:col-span-5">
              <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {t.rivals}
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">HEAD-TO-HEAD</span>
              </div>
              {data.topRivals.length === 0 ? (
                <p className="py-6 text-[12px] text-zinc-500">
                  {lang === 'tr' ? 'Son 3 ayda birden fazla oynanan rakip bulunamadı.' : 'No repeat opponents in the last 3 months.'}
                </p>
              ) : (
                <div className="divide-y divide-white/[0.05]">
                  {data.topRivals.map((r) => (
                    <div key={r.opponent} className="flex items-center justify-between py-2.5">
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-zinc-200">
                          {r.opponent}
                        </div>
                        <div className="font-mono text-[10.5px] text-zinc-500 tabular">
                          {r.games} {t.games}
                        </div>
                      </div>
                      <div className="font-mono text-[11.5px] tabular">
                        <span className="text-emerald-400">{r.wins}{lang === 'tr' ? 'G' : 'W'}</span> ·{' '}
                        <span className="text-zinc-500">{r.draws}{lang === 'tr' ? 'B' : 'D'}</span> ·{' '}
                        <span className="text-rose-400">{r.losses}{lang === 'tr' ? 'M' : 'L'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 3. Time of Day Performance */}
          <section className="studio-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-zinc-400" strokeWidth={1.6} />
                <h3 className="text-[14.5px] font-medium text-zinc-100">
                  {t.timeOfDay}
                </h3>
              </div>
              <span className="font-mono text-[10.5px] text-zinc-500">
                LOCAL TIME
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {data.timeOfDay.map((slot) => (
                <div key={slot.slot} className="studio-subcard p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-medium text-zinc-200">
                      {slot.slot}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500 tabular">
                      {slot.hours}
                    </span>
                  </div>
                  <div className="mt-2.5 text-[22px] font-semibold text-zinc-100 tabular">
                    %{slot.winRate.toFixed(0)}
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-zinc-200"
                      style={{ width: `${Math.min(100, slot.winRate)}%` }}
                    />
                  </div>
                  <div className="mt-1.5 font-mono text-[10.5px] text-zinc-500 tabular">
                    {slot.games} oyun · {slot.wins}G
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Win / Loss Anatomy */}
          <section className="studio-card space-y-6 p-6">
            <div className="flex items-baseline justify-between border-b border-white/[0.06] pb-3">
              <h3 className="text-[14.5px] font-medium text-zinc-100">
                {t.anatomyTitle}
              </h3>
              <span className="font-mono text-[10.5px] text-zinc-500">
                TERMINATION
              </span>
            </div>
            <SegmentedAnatomyBar
              title={t.winEnding}
              items={data.winAnatomy}
              total={data.overallWins}
              gamesWord={t.games}
            />
            <div className="border-t border-white/[0.06] pt-5">
              <SegmentedAnatomyBar
                title={t.lossEnding}
                items={data.lossAnatomy}
                total={data.overallLosses}
                gamesWord={t.games}
              />
            </div>
          </section>

          {/* 5. Color Performance */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[data.colorPerformance.white, data.colorPerformance.black].map((side) => (
              <div key={side.color} className="studio-card p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-3.5 w-3.5 rounded-full border ${
                        side.color === 'white'
                          ? 'border-white/30 bg-zinc-100'
                          : 'border-white/25 bg-zinc-950'
                      }`}
                    />
                    <span className="text-[13px] font-medium text-zinc-200">
                      {side.label} Taşlar
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-500 tabular">
                    {side.games} oyun
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-[28px] font-semibold text-zinc-100 tabular">
                    %{side.winRate.toFixed(1)}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400 tabular">
                    {side.wins}G · {side.draws}B · {side.losses}M
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-emerald-400"
                    style={{ width: `${Math.min(100, side.winRate)}%` }}
                  />
                </div>
                {side.avgOpponentRating && (
                  <div className="mt-2 font-mono text-[10.5px] text-zinc-500 tabular">
                    Ort. rakip Elo: {side.avgOpponentRating}
                  </div>
                )}
              </div>
            ))}
          </section>

          {/* 6. Openings */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  En Başarılı 3 Açılış
                </h3>
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                  WIN %
                </span>
              </div>
              <div className="mt-2 divide-y divide-white/[0.05]">
                {data.bestOpenings.length === 0 ? (
                  <p className="py-4 text-[12px] text-zinc-500">
                    Yeterli açılış verisi bulunamadı.
                  </p>
                ) : (
                  data.bestOpenings.map((op) => (
                    <div
                      key={op.name}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-zinc-200">
                          {op.name}
                        </div>
                        <div className="font-mono text-[10.5px] text-zinc-500 tabular">
                          {op.eco} · {op.games} oyun ({op.wins}G/{op.draws}B/{op.losses}M)
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[13px] font-medium text-emerald-400 tabular">
                        %{op.winRate.toFixed(0)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  En Çok Kaybedilen 3 Açılış
                </h3>
                <span className="rounded-full bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] text-rose-400">
                  LOSS %
                </span>
              </div>
              <div className="mt-2 divide-y divide-white/[0.05]">
                {data.worstOpenings.length === 0 ? (
                  <p className="py-4 text-[12px] text-zinc-500">
                    Yeterli açılış verisi bulunamadı.
                  </p>
                ) : (
                  data.worstOpenings.map((op) => (
                    <div
                      key={op.name}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-zinc-200">
                          {op.name}
                        </div>
                        <div className="font-mono text-[10.5px] text-zinc-500 tabular">
                          {op.eco} · {op.games} oyun ({op.wins}G/{op.draws}B/{op.losses}M)
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[13px] font-medium text-rose-400 tabular">
                        %{op.lossRate.toFixed(0)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
          {/* 7. Tilt & Momentum + White 1st Move Repertoire */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  Tilt &amp; Momentum Analizi
                </h3>
                <span className="rounded-full bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] text-zinc-300">
                  {data.tilt.label}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">Galibiyet Sonrası</div>
                  <div className="mt-1.5 text-[24px] font-semibold text-emerald-400 tabular">
                    %{data.tilt.afterWinRate.toFixed(1)}
                  </div>
                  <div className="mt-0.5 font-mono text-[10.5px] text-zinc-500 tabular">
                    {data.tilt.afterWinGames} maç
                  </div>
                </div>
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">Mağlubiyet Sonrası</div>
                  <div className="mt-1.5 text-[24px] font-semibold text-zinc-100 tabular">
                    %{data.tilt.afterLossRate.toFixed(1)}
                  </div>
                  <div className="mt-0.5 font-mono text-[10.5px] text-zinc-500 tabular">
                    {data.tilt.afterLossGames} maç
                  </div>
                </div>
              </div>
            </div>

            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  Beyaz 1. Hamle Repertuvarı
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">PGN 1. HAMLE</span>
              </div>
              {data.whiteFirstMoves.length === 0 ? (
                <p className="py-5 text-[12px] text-zinc-500">Hamle verisi bulunamadı.</p>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {data.whiteFirstMoves.map((fm) => (
                    <div key={fm.move} className="studio-subcard flex items-center justify-between p-3">
                      <div>
                        <div className="font-mono text-[13px] font-semibold text-zinc-100">
                          {fm.move}
                        </div>
                        <div className="font-mono text-[10.5px] text-zinc-500 tabular">
                          {fm.games} oyun
                        </div>
                      </div>
                      <span className="font-mono text-[13px] font-medium text-emerald-400 tabular">
                        %{fm.winRate.toFixed(0)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* TAB 3: RECORDS & LOG */}
          </div>
          )}
          {activeTab === 'records' && (
            <div key="chess-records" className="animate-view-enter space-y-6">
          {/* 7.5 Records, Castling Style, Monthly & Time Control Mix */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Records & Style */}
            <div className="studio-card p-5 lg:col-span-6">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  Oyun Rekorları &amp; Stil
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">PGN ANALİZİ</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">En Hızlı Mat</div>
                  <div className="mt-1 text-[20px] font-semibold text-emerald-400 tabular">
                    {data.records.fastestMate ? `${data.records.fastestMate.moves} hamle` : '—'}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">
                    {data.records.fastestMate ? `vs ${data.records.fastestMate.opponent}` : 'Kayıt yok'}
                  </div>
                </div>
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">En Uzun Maraton</div>
                  <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                    {data.records.longestGame ? `${data.records.longestGame.moves} hamle` : '—'}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">
                    {data.records.longestGame ? `vs ${data.records.longestGame.opponent}` : 'Kayıt yok'}
                  </div>
                </div>
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">Zirve Doğruluk</div>
                  <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                    {data.records.peakAccuracy ? `%${data.records.peakAccuracy.accuracy.toFixed(1)}` : '—'}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">
                    {data.records.peakAccuracy ? `vs ${data.records.peakAccuracy.opponent}` : 'Analiz yok'}
                  </div>
                </div>
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">Terfi (Promotion)</div>
                  <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                    {data.records.promotionsCount}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                    oyunda taş terfisi
                  </div>
                </div>
              </div>

              {/* Castling bar */}
              <div className="mt-4 border-t border-white/[0.06] pt-4">
                <div className="flex items-center justify-between text-[11.5px] text-zinc-400">
                  <span>Rok Tercihi</span>
                  <span className="font-mono text-[10.5px] text-zinc-300 tabular">
                    O-O %{data.castling.kingsidePct.toFixed(0)} · O-O-O %{data.castling.queensidePct.toFixed(0)} · Yok %{data.castling.nonePct.toFixed(0)}
                  </span>
                </div>
                <div className="mt-2 flex h-2 w-full gap-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-zinc-200" style={{ width: `${data.castling.kingsidePct}%` }} />
                  <div className="h-full rounded-full bg-emerald-400" style={{ width: `${data.castling.queensidePct}%` }} />
                  <div className="h-full rounded-full bg-zinc-600" style={{ width: `${data.castling.nonePct}%` }} />
                </div>
              </div>
            </div>

            {/* Monthly Breakdown + Time Control Mix + Black 1st Move */}
            <div className="space-y-4 lg:col-span-6">
              <div className="studio-card p-5">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <h3 className="text-[14px] font-medium text-zinc-100">
                    Aylık Performans Kırılımı
                  </h3>
                  <span className="font-mono text-[10px] text-zinc-500">SON 3 AY</span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {data.monthlyBreakdown.map((m) => (
                    <div key={m.month} className="studio-subcard flex items-center justify-between px-3.5 py-2.5">
                      <div>
                        <span className="font-mono text-[12.5px] font-medium text-zinc-100 tabular">
                          {m.month}
                        </span>
                        <span className="ml-2.5 font-mono text-[10.5px] text-zinc-500 tabular">
                          {m.games} oyun ({m.wins}G/{m.draws}B/{m.losses}M)
                        </span>
                      </div>
                      <span
                        className={`font-mono text-[13px] font-semibold tabular ${
                          m.winRate >= 50 ? 'text-emerald-400' : 'text-zinc-300'
                        }`}
                      >
                        %{m.winRate.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="studio-card p-5">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <h3 className="text-[14px] font-medium text-zinc-100">
                    Siyah 1. Hamle Yanıtları
                  </h3>
                  <span className="font-mono text-[10px] text-zinc-500">SAVUNMA</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {data.blackFirstMoves.map((bm) => (
                    <div key={bm.move} className="studio-subcard flex items-center justify-between p-3">
                      <div>
                        <div className="font-mono text-[12.5px] font-semibold text-zinc-100">
                          {bm.move}
                        </div>
                        <div className="font-mono text-[10px] text-zinc-500 tabular">
                          {bm.games} oyun
                        </div>
                      </div>
                      <span className="font-mono text-[12.5px] font-medium text-emerald-400 tabular">
                        %{bm.winRate.toFixed(0)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 7.8 Signature Telemetry: Player DNA, Combat Chaos, Upsets & Time Control Mix */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="studio-card p-5 lg:col-span-6">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  Oyuncu DNA (5 Eksen)
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">0–100 SKOR</span>
              </div>
              <div className="mt-4 space-y-3">
                {data.dna.map((axis) => (
                  <div key={axis.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-medium text-zinc-200">{trLabel(axis.label, lang)}</span>
                      <span className="font-mono text-[11px] text-zinc-400 tabular">
                        {trLabel(axis.detail, lang)} · <strong className="text-zinc-100">{axis.score}</strong>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-zinc-200"
                        style={{ width: `${axis.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4 lg:col-span-6">
              <div className="studio-card p-5">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <h3 className="text-[14px] font-medium text-zinc-100">
                    Taktik Kaos &amp; Sürprizler
                  </h3>
                  <span className="font-mono text-[10px] text-zinc-500">PGN TELEMETRİ</span>
                </div>
                <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                  <div className="studio-subcard p-3">
                    <div className="text-[10.5px] text-zinc-400">Oyun Başı Kırım (x)</div>
                    <div className="mt-1 text-[19px] font-semibold text-zinc-100 tabular">
                      {data.combat.avgCapturesPerGame ?? '—'}
                    </div>
                    <div className="font-mono text-[10px] text-zinc-500 tabular">
                      Şah çekme: {data.combat.avgChecksPerGame ?? '—'} / maç
                    </div>
                  </div>
                  <div className="studio-subcard p-3">
                    <div className="text-[10.5px] text-zinc-400">Beyaz / Siyah Hamle</div>
                    <div className="mt-1 text-[19px] font-semibold text-zinc-100 tabular">
                      {data.combat.whiteAvgMoves ?? '—'} / {data.combat.blackAvgMoves ?? '—'}
                    </div>
                    <div className="font-mono text-[10px] text-zinc-500">ort. hamle sayısı</div>
                  </div>
                  <div className="studio-subcard p-3">
                    <div className="text-[10.5px] text-zinc-400">En Büyük Sürpriz</div>
                    <div className="mt-1 text-[19px] font-semibold text-emerald-400 tabular">
                      {data.records.biggestUpset ? `+${data.records.biggestUpset.diff} Elo` : '—'}
                    </div>
                    <div className="truncate font-mono text-[10px] text-zinc-500">
                      {data.records.biggestUpset ? `vs ${data.records.biggestUpset.opponent}` : 'Veri yok'}
                    </div>
                  </div>
                  <div className="studio-subcard p-3">
                    <div className="text-[10.5px] text-zinc-400">En Acı Kayıp</div>
                    <div className="mt-1 text-[19px] font-semibold text-rose-400 tabular">
                      {data.records.worstUpset ? `${data.records.worstUpset.diff} Elo` : '—'}
                    </div>
                    <div className="truncate font-mono text-[10px] text-zinc-500">
                      {data.records.worstUpset ? `vs ${data.records.worstUpset.opponent}` : 'Veri yok'}
                    </div>
                  </div>
                </div>
              </div>

              {data.timeClassMix.length > 0 && (
                <div className="studio-card p-5">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                    <h3 className="text-[14px] font-medium text-zinc-100">
                      Zaman Kontrolü Dağılımı
                    </h3>
                    <span className="font-mono text-[10px] text-zinc-500">PAY &amp; WIN%</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {data.timeClassMix.map((tc) => (
                      <div key={tc.timeClass} className="flex items-center justify-between text-[12px]">
                        <span className="font-mono text-zinc-300">{tc.timeClass}</span>
                        <span className="font-mono text-[11px] text-zinc-400 tabular">
                          {tc.games} oyun (%{tc.sharePct.toFixed(0)}) ·{' '}
                          <strong className="text-emerald-400">%{tc.winRate.toFixed(0)}G</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 8. Recent Games Log */}
          {data.recentGames.length > 0 && (
            <section className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  Son 8 Oyun Günlüğü
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">DETAYLI KAYIT</span>
              </div>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-white/[0.05] font-mono text-[10px] text-zinc-500">
                      <th className="py-2 pr-3 font-normal">RAKİP</th>
                      <th className="py-2 px-2 font-normal">MOD</th>
                      <th className="py-2 px-2 font-normal">SONUÇ</th>
                      <th className="py-2 px-2 font-normal">HAMLE</th>
                      <th className="py-2 pl-2 text-right font-normal">DOĞRULUK</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {data.recentGames.map((g, i) => (
                      <tr key={`${g.opponent}-${i}`} className="text-zinc-300">
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-2.5 w-2.5 shrink-0 rounded-full border ${
                                g.color === 'white'
                                  ? 'border-white/30 bg-zinc-100'
                                  : 'border-white/25 bg-zinc-950'
                              }`}
                            />
                            <span className="max-w-[140px] truncate font-medium text-zinc-100">
                              {g.opponent}
                            </span>
                            <span className="font-mono text-[10.5px] text-zinc-500 tabular">
                              ({g.opponentRating})
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[10.5px] text-zinc-400">
                          {g.timeClass}
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                              g.outcome === 'win'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : g.outcome === 'loss'
                                  ? 'bg-rose-500/10 text-rose-400'
                                  : 'bg-white/[0.06] text-zinc-400'
                            }`}
                          >
                            {g.outcome === 'win' ? 'G' : g.outcome === 'loss' ? 'M' : 'B'} · {g.termination}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[11px] text-zinc-400 tabular">
                          {g.moves ?? '—'}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono text-[11px] text-zinc-300 tabular">
                          {g.accuracy !== null ? `%${g.accuracy.toFixed(1)}` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
            </div>
          )}

          {/* TAB 4: VS COMPARISON */}
          {activeTab === 'vs' && (
            <div key="chess-vs" className="animate-view-enter space-y-6">
              <div className="studio-card p-6">
                <div className="flex items-center gap-2">
                  <Swords className="h-4 w-4 text-zinc-300" strokeWidth={1.6} />
                  <h3 className="text-[15px] font-medium text-zinc-100">
                    {lang === 'tr' ? 'Oyuncu Karşılaştırma (VS Modu)' : 'Player Comparison (VS Mode)'}
                  </h3>
                </div>
                <p className="mt-1 text-[12.5px] text-zinc-400">
                  {lang === 'tr'
                    ? `@${data.username} ile kıyaslamak istediğiniz ikinci Chess.com kullanıcı adını girin.`
                    : `Enter a second Chess.com username to compare side-by-side with @${data.username}.`}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runVsAnalysis(vsInput);
                  }}
                  className="mt-4 flex flex-col gap-2.5 sm:flex-row"
                >
                  <input
                    type="text"
                    value={vsInput}
                    onChange={(e) => setVsInput(e.target.value)}
                    placeholder={lang === 'tr' ? 'Rakip kullanıcı adı (örn. MagnusCarlsen)' : 'Opponent username (e.g. MagnusCarlsen)'}
                    className="flex-1 rounded-xl border border-white/[0.09] bg-[#09090B] px-4 py-2 text-[13px] text-zinc-100 placeholder-zinc-500 focus:border-white/25 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={vsLoading || !vsInput.trim()}
                    className="rounded-xl bg-zinc-100 px-5 py-2 text-[12.5px] font-medium text-zinc-950 transition-all hover:bg-white disabled:opacity-35"
                  >
                    {lang === 'tr' ? 'Kıyasla' : 'Compare'}
                  </button>
                </form>
                <div className="mt-3 flex flex-wrap gap-2">
                  {['MagnusCarlsen', 'Hikaru'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => void runVsAnalysis(p)}
                      className="rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-300 hover:border-white/20 hover:text-white"
                    >
                      vs {p}
                    </button>
                  ))}
                </div>
                {vsLoading && (
                  <div className="mt-4">
                    <ProgressBar label={lang === 'tr' ? 'Rakip profili analiz ediliyor…' : 'Analyzing opponent…'} />
                  </div>
                )}
                {vsError && (
                  <p className="mt-3 text-[12.5px] text-rose-400">{vsError}</p>
                )}
              </div>

              {vsData && (
                <div className="studio-card p-6">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-white/[0.06] pb-4 text-center">
                    <div>
                      <div className="truncate text-[16px] font-semibold text-zinc-100">
                        {data.displayName}
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500">@{data.username}</div>
                    </div>
                    <span className="rounded-full bg-white/[0.06] px-3 py-1 font-mono text-[11px] font-semibold text-zinc-300">
                      VS
                    </span>
                    <div>
                      <div className="truncate text-[16px] font-semibold text-zinc-100">
                        {vsData.displayName}
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500">@{vsData.username}</div>
                    </div>
                  </div>

                  <div className="mt-4 divide-y divide-white/[0.05]">
                    {[
                      {
                        label: 'Bullet Elo',
                        a: data.modes[0]?.current ?? 0,
                        b: vsData.modes[0]?.current ?? 0,
                        fmt: (n: number) => (n > 0 ? String(n) : '—'),
                      },
                      {
                        label: 'Blitz Elo',
                        a: data.modes[1]?.current ?? 0,
                        b: vsData.modes[1]?.current ?? 0,
                        fmt: (n: number) => (n > 0 ? String(n) : '—'),
                      },
                      {
                        label: 'Rapid Elo',
                        a: data.modes[2]?.current ?? 0,
                        b: vsData.modes[2]?.current ?? 0,
                        fmt: (n: number) => (n > 0 ? String(n) : '—'),
                      },
                      {
                        label: lang === 'tr' ? 'Kazanma Oranı' : 'Win Rate',
                        a: data.overallWinRate,
                        b: vsData.overallWinRate,
                        fmt: (n: number) => `%${n.toFixed(1)}`,
                      },
                      {
                        label: lang === 'tr' ? 'En Uzun Seri' : 'Best Streak',
                        a: data.longestWinStreak,
                        b: vsData.longestWinStreak,
                        fmt: (n: number) => `${n}G`,
                      },
                      ...data.dna.map((axis, idx) => ({
                        label: `DNA · ${axis.label}`,
                        a: axis.score,
                        b: vsData.dna[idx]?.score ?? 0,
                        fmt: (n: number) => `${n}/100`,
                      })),
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-3 text-center"
                      >
                        <span
                          className={`font-mono text-[14px] font-semibold tabular ${
                            row.a > row.b ? 'text-emerald-400' : 'text-zinc-300'
                          }`}
                        >
                          {row.fmt(row.a)}
                        </span>
                        <span className="text-[11.5px] text-zinc-500">{row.label}</span>
                        <span
                          className={`font-mono text-[14px] font-semibold tabular ${
                            row.b > row.a ? 'text-emerald-400' : 'text-zinc-300'
                          }`}
                        >
                          {row.fmt(row.b)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
