import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowUpRight, Check, Link2, Search } from 'lucide-react';
import { ProgressBar } from '../../components/ProgressBar';
import { trLabel, type Lang } from '../../i18n';
import { analyzeLichessPlayer } from './lichessEngine';
import type { LichessAnalysisResult } from './types';

interface LichessViewProps {
  data: LichessAnalysisResult | null;
  onResult: (result: LichessAnalysisResult) => void;
  lang: Lang;
  initialUsername?: string;
}

const SAMPLE_LICHESS = ['AmhetCna', 'DrNykterstein', 'penguingim1'];

export function LichessView({ data, onResult, lang, initialUsername }: LichessViewProps) {
  const [username, setUsername] = useState(data?.username ?? initialUsername ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const isTr = lang === 'tr';

  async function runAnalysis(target: string) {
    const trimmed = target.trim();
    if (!trimmed) return;
    setUsername(trimmed);
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeLichessPlayer(trimmed);
      onResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lichess verisi alınamadı.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialUsername && !data) {
      void runAnalysis(initialUsername);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUsername]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runAnalysis(username);
  }

  function handleCopyLink() {
    if (!data) return;
    const url = `${window.location.origin}${window.location.pathname}?module=lichess&user=${encodeURIComponent(data.username)}`;
    void navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <section className="studio-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-[22px] font-semibold text-zinc-100">
              {isTr ? 'Lichess.org Performans Analizi' : 'Lichess.org Performance Analysis'}
            </h1>
            <p className="mt-1 text-[13.5px] text-zinc-400">
              {isTr
                ? 'Bullet, Blitz, Rapid, Classical & Puzzle reytingleri ve 5-eksenli Lichess DNA’sı.'
                : 'Bullet, Blitz, Rapid, Classical & Puzzle ratings and 5-axis Lichess DNA.'}
            </p>
          </div>
          <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 font-mono text-[10.5px] text-zinc-400">
            LICHESS PUBLIC API
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" strokeWidth={1.6} />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isTr ? 'Lichess kullanıcı adı (örn. DrNykterstein)' : 'Lichess username (e.g. DrNykterstein)'}
              className="w-full rounded-xl border border-white/[0.09] bg-[#09090B] py-2.5 pr-4 pl-10 text-[13.5px] text-zinc-100 placeholder-zinc-500 focus:border-white/25 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !username.trim()}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-zinc-100 px-5 py-2.5 text-[13px] font-medium text-zinc-950 transition-all hover:bg-white disabled:opacity-35"
          >
            {isTr ? 'Analiz Et' : 'Analyze'}
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </form>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="text-[11.5px] text-zinc-500">{isTr ? 'Hızlı dene:' : 'Quick try:'}</span>
          {SAMPLE_LICHESS.map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={loading}
              onClick={() => void runAnalysis(sample)}
              className="rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-300 hover:border-white/20 hover:text-white"
            >
              {sample}
            </button>
          ))}
        </div>

        {loading && (
          <div className="mt-5">
            <ProgressBar label={isTr ? 'Lichess profili alınıyor…' : 'Fetching Lichess profile…'} />
          </div>
        )}
        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] p-3.5 text-[13px] text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" strokeWidth={1.6} />
            <span>{error}</span>
          </div>
        )}
      </section>

      {data && (
        <div className="animate-view-enter space-y-6">
          <div className="studio-card flex flex-wrap items-center justify-between gap-4 p-6">
            <div>
              <div className="flex items-center gap-2">
                {data.title && (
                  <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-950">
                    {data.title}
                  </span>
                )}
                <h2 className="text-[20px] font-semibold text-zinc-100">{data.username}</h2>
              </div>
              <p className="mt-0.5 font-mono text-[11.5px] text-zinc-400 tabular">
                {data.totalGames.toLocaleString()} {isTr ? 'oyun' : 'games'} · {data.playTimeHours}h · {data.createdAtYear}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[12px] text-emerald-400 tabular">
                %{data.winRate.toFixed(1)} WIN
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-white/25"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
                {copied ? (isTr ? 'Kopyalandı' : 'Copied') : isTr ? 'Link' : 'Share'}
              </button>
            </div>
          </div>

          <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {data.perfs.map((p) => (
              <div key={p.mode} className="studio-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-zinc-400">{p.mode}</span>
                  <span className={`font-mono text-[10.5px] tabular ${p.prog >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {p.prog >= 0 ? `+${p.prog}` : p.prog}
                  </span>
                </div>
                <div className="mt-2.5 text-[28px] font-semibold leading-none text-zinc-100 tabular">
                  {p.rating}
                </div>
                <div className="mt-2 font-mono text-[10.5px] text-zinc-500 tabular">
                  {p.games.toLocaleString()} {isTr ? 'oyun' : 'games'}
                </div>
              </div>
            ))}
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {isTr ? 'Lichess DNA (5 Eksen)' : 'Lichess DNA (5 Axes)'}
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">0–100</span>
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
                      <div className="h-full rounded-full bg-zinc-200" style={{ width: `${axis.score}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="studio-card grid grid-cols-2 gap-3 p-5">
              <div className="studio-subcard p-4">
                <div className="text-[11px] text-zinc-400">Puzzle Elo</div>
                <div className="mt-2 text-[26px] font-semibold text-zinc-100 tabular">
                  {data.puzzleRating ?? '—'}
                </div>
                <div className="mt-1 font-mono text-[10.5px] text-zinc-500 tabular">
                  {data.puzzleGames.toLocaleString()} puzzle
                </div>
              </div>
              <div className="studio-subcard p-4">
                <div className="text-[11px] text-zinc-400">{isTr ? 'Toplam Süre' : 'Play Time'}</div>
                <div className="mt-2 text-[26px] font-semibold text-zinc-100 tabular">
                  {data.playTimeHours}h
                </div>
                <div className="mt-1 font-mono text-[10.5px] text-zinc-500 tabular">
                  ≈ {(data.playTimeHours / 24).toFixed(1)} {isTr ? 'gün' : 'days'}
                </div>
              </div>
              <div className="studio-subcard col-span-2 p-4">
                <div className="text-[11px] text-zinc-400">{isTr ? 'Genel Skor Dağılımı' : 'Lifetime Record'}</div>
                <div className="mt-2 font-mono text-[15px] tabular">
                  <span className="text-emerald-400">{data.wins.toLocaleString()}G</span> ·{' '}
                  <span className="text-zinc-400">{data.draws.toLocaleString()}B</span> ·{' '}
                  <span className="text-rose-400">{data.losses.toLocaleString()}M</span>
                </div>
              </div>
            </div>
          </section>
          {/* Weekly Digest + Recent Highlights */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="studio-card p-4">
              <div className="text-[11px] text-zinc-400">{isTr ? 'Son 7 Gün' : 'Last 7 Days'}</div>
              <div className="mt-1.5 text-[22px] font-semibold text-zinc-100 tabular">
                {data.weeklyGames} {isTr ? 'oyun' : 'games'}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-emerald-400 tabular">
                %{data.weeklyWinRate.toFixed(0)} WIN ({data.weeklyWins}G/{data.weeklyLosses}M)
              </div>
            </div>
            <div className="studio-card p-4">
              <div className="text-[11px] text-zinc-400">{isTr ? 'En Yüksek Galibiyet' : 'Best Victory'}</div>
              <div className="mt-1.5 text-[22px] font-semibold text-emerald-400 tabular">
                {data.bestWin ? data.bestWin.rating : '—'}
              </div>
              <div className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">
                {data.bestWin ? `vs ${data.bestWin.opponent}` : 'Veri yok'}
              </div>
            </div>
            <div className="studio-card p-4">
              <div className="text-[11px] text-zinc-400">{isTr ? 'En Uzun Seri' : 'Best Streak'}</div>
              <div className="mt-1.5 text-[22px] font-semibold text-zinc-100 tabular">
                {data.longestWinStreak}G
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-zinc-500 tabular">
                {isTr ? `Son ${data.analyzedRecentCount} maç` : `Last ${data.analyzedRecentCount} games`}
              </div>
            </div>
            <div className="studio-card p-4">
              <div className="text-[11px] text-zinc-400">{isTr ? 'Ort. Hamle' : 'Avg. Moves'}</div>
              <div className="mt-1.5 text-[22px] font-semibold text-zinc-100 tabular">
                {data.avgMoves ?? '—'}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-zinc-500 tabular">
                Mat: {data.winStatusCounts.mate} · Terk: {data.winStatusCounts.resign}
              </div>
            </div>
          </section>

          {/* Real Stockfish Move Quality from Lichess evals */}
          {data.moveQuality.analyzedGames > 0 && (
            <section className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {isTr ? 'Hamle Kalitesi (Gerçek Stockfish)' : 'Move Quality (Real Stockfish)'}
                </h3>
                <span className="font-mono text-[10.5px] text-zinc-500 tabular">
                  {data.moveQuality.analyzedGames} {isTr ? 'analizli maç' : 'analyzed games'}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">?! {isTr ? 'Kesinsizlik' : 'Inaccuracy'}</div>
                  <div className="mt-1 text-[22px] font-semibold text-zinc-200 tabular">
                    {data.moveQuality.inaccuracies}
                  </div>
                </div>
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">? {isTr ? 'Hata' : 'Mistake'}</div>
                  <div className="mt-1 text-[22px] font-semibold text-amber-300 tabular">
                    {data.moveQuality.mistakes}
                  </div>
                </div>
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">?? {isTr ? 'Büyük Hata' : 'Blunder'}</div>
                  <div className="mt-1 text-[22px] font-semibold text-rose-400 tabular">
                    {data.moveQuality.blunders}
                  </div>
                </div>
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">{isTr ? 'Ort. ACPL' : 'Avg. ACPL'}</div>
                  <div className="mt-1 text-[22px] font-semibold text-emerald-400 tabular">
                    {data.moveQuality.avgAcpl ?? '—'}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Color Performance */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[data.colorStats.white, data.colorStats.black].map((side) => (
              <div key={side.label} className="studio-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-zinc-200">{side.label}</span>
                  <span className="font-mono text-[11px] text-zinc-500 tabular">{side.games} {isTr ? 'oyun' : 'games'}</span>
                </div>
                <div className="mt-2 flex items-baseline justify-between tabular">
                  <span className="text-[26px] font-semibold text-zinc-100">%{side.winRate.toFixed(1)}</span>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {side.wins}G · {side.draws}B · {side.losses}M
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.min(100, side.winRate)}%` }} />
                </div>
              </div>
            ))}
          </section>

          {/* Openings */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {isTr ? 'En Başarılı 3 Açılış' : 'Top 3 Winning Openings'}
                </h3>
                <span className="font-mono text-[10px] text-emerald-400">WIN %</span>
              </div>
              <div className="mt-2 divide-y divide-white/[0.05]">
                {data.bestOpenings.map((op) => (
                  <div key={op.name} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-zinc-200">{op.name}</div>
                      <div className="font-mono text-[10.5px] text-zinc-500 tabular">
                        {op.eco} · {op.games} ({op.wins}G/{op.draws}B/{op.losses}M)
                      </div>
                    </div>
                    <span className="font-mono text-[13px] font-medium text-emerald-400 tabular">
                      %{op.winRate.toFixed(0)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {isTr ? 'En Çok Kaybedilen 3 Açılış' : 'Top 3 Losing Openings'}
                </h3>
                <span className="font-mono text-[10px] text-rose-400">LOSS %</span>
              </div>
              <div className="mt-2 divide-y divide-white/[0.05]">
                {data.worstOpenings.map((op) => (
                  <div key={op.name} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-zinc-200">{op.name}</div>
                      <div className="font-mono text-[10.5px] text-zinc-500 tabular">
                        {op.eco} · {op.games} ({op.wins}G/{op.draws}B/{op.losses}M)
                      </div>
                    </div>
                    <span className="font-mono text-[13px] font-medium text-rose-400 tabular">
                      %{op.lossRate.toFixed(0)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
