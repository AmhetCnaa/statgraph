import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  ExternalLink,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { ProgressBar } from '../../components/ProgressBar';
import { COPY, trLabel, type Lang } from '../../i18n';
import {
  fetchLetterboxdByUsername,
  getDemoLetterboxdAnalysis,
  parseLetterboxdFile,
} from './letterboxdEngine';
import type { LetterboxdAnalysisResult } from './types';

interface LetterboxdViewProps {
  data: LetterboxdAnalysisResult | null;
  onResult: (result: LetterboxdAnalysisResult) => void;
  lang: Lang;
  initialUsername?: string;
}

const SAMPLE_LETTERBOXD = ['amhetcna'];

export function LetterboxdView({ data, onResult, lang, initialUsername }: LetterboxdViewProps) {
  const t = COPY[lang].letterboxd;
  const [username, setUsername] = useState(initialUsername ?? '');
  const [activeTab, setActiveTab] = useState<'overview' | 'deep' | 'highlights'>('overview');

  useEffect(() => {
    if (initialUsername && !data) {
      void runUsernameLookup(initialUsername);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUsername]);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function runUsernameLookup(target: string) {
    const trimmed = target.trim();
    if (!trimmed) return;
    setUsername(trimmed);
    setLoading(true);
    setLoadingLabel(
      lang === 'tr'
        ? 'Letterboxd RSS akışı çekiliyor (son ~50 film)…'
        : 'Fetching Letterboxd RSS feed (latest ~50 films)…'
    );
    setError(null);
    try {
      const result = await fetchLetterboxdByUsername(trimmed);
      onResult(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Letterboxd profili okunurken bir hata oluştu.'
      );
    } finally {
      setLoading(false);
      setLoadingLabel('');
    }
  }

  async function handleUsernameSubmit(e: FormEvent) {
    e.preventDefault();
    await runUsernameLookup(username);
  }

  async function handleFile(file: File) {
    setLoading(true);
    setLoadingLabel('Arşiv tarayıcı belleğinde ayrıştırılıyor…');
    setError(null);
    try {
      const result = await parseLetterboxdFile(file);
      onResult(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Dosya ayrıştırılırken beklenmeyen bir hata oluştu.'
      );
    } finally {
      setLoading(false);
      setLoadingLabel('');
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  function handleDemoLoad() {
    setError(null);
    onResult(getDemoLetterboxdAnalysis());
  }

  const maxRatingCount = data
    ? Math.max(1, ...data.ratingDistribution.map((b) => b.count))
    : 1;

  const maxDecadeCount = data
    ? Math.max(1, ...data.decadeDistribution.map((d) => d.count))
    : 1;

  return (
    <div className="space-y-6">
      {/* Dual Input Card: Username RSS + Full ZIP/CSV */}
      <section className="studio-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-semibold text-zinc-100">
              {t.title}
            </h1>
            <p className="mt-1 text-[13.5px] text-zinc-400">
              {t.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-1 font-mono text-[10.5px] text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
            100% LOCAL ZIP
          </div>
        </div>

        {/* Mode 1: Quick Username Lookup (RSS) */}
        <form
          onSubmit={handleUsernameSubmit}
          className="mt-5 flex flex-col gap-2.5 sm:flex-row"
        >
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
              aria-label="Letterboxd username"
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

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11.5px] text-zinc-500">{t.quickTry}</span>
          {SAMPLE_LETTERBOXD.map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={loading}
              onClick={() => void runUsernameLookup(sample)}
              className="rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-300 transition-colors hover:border-white/20 hover:text-white disabled:opacity-40"
            >
              {sample}
            </button>
          ))}
        </div>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/[0.07]" />
          <span className="font-mono text-[10px] tracking-[0.08em] text-zinc-500">
            {t.orUpload}
          </span>
          <div className="h-px flex-1 bg-white/[0.07]" />
        </div>

        {/* Mode 2: Full ZIP/CSV Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-8 text-center transition-all ${
            dragging
              ? 'border-zinc-200 bg-white/[0.05]'
              : 'border-white/15 bg-[#09090B]/70 hover:border-white/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".zip,.csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03]">
            <Upload className="h-4 w-4 text-zinc-300" strokeWidth={1.6} />
          </div>
          <p className="mt-3 text-[13.5px] font-medium text-zinc-100">
            Letterboxd .zip veya .csv dosyasını buraya bırakın
          </p>
          <p className="mt-1 text-[12px] text-zinc-500">
            diary.csv, ratings.csv veya tam arşiv ZIP — tarayıcıda yerel işlenir
          </p>
        </div>

        {/* Export Guide + Demo Button */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <a
            href="https://letterboxd.com/settings/data/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[12px] text-zinc-400 transition-colors hover:text-zinc-100"
          >
            Verimi nereden indiririm? (letterboxd.com/settings/data)
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
          </a>
          <button
            type="button"
            onClick={handleDemoLoad}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[12px] font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.08]"
          >
            <Sparkles className="h-3.5 w-3.5 text-zinc-300" strokeWidth={1.6} />
            Demo Sinefil Verisi
          </button>
        </div>

        {loading && (
          <div className="mt-5">
            <ProgressBar label={loadingLabel} />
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

      {/* Report */}
      {data && (
        <div className="space-y-6">
          {data.isRssPreview && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-[12px] text-zinc-300">
              <span>
                Hızlı RSS önizlemesi aktif ({data.totalFilms} güncel kayıt). Tüm
                geçmişiniz için ZIP arşivinizi yükleyebilirsiniz.
              </span>
              <a
                href="https://letterboxd.com/settings/data/"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-zinc-100 underline underline-offset-4"
              >
                Arşivi İndir
              </a>
            </div>
          )}

          {/* Clean 3-Tab Report Switcher */}
          <div className="relative grid grid-cols-3 rounded-2xl border border-white/[0.08] bg-[#111114] p-1">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(33.333%-3px)] rounded-xl bg-zinc-100 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                activeTab === 'overview'
                  ? 'translate-x-0'
                  : activeTab === 'deep'
                    ? 'translate-x-full'
                    : 'translate-x-[200%]'
              }`}
            />
            {(
              [
                { id: 'overview', label: t.tabOverview },
                { id: 'deep', label: t.tabDeep },
                { id: 'highlights', label: t.tabHighlights },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative z-10 rounded-xl py-2 text-[12px] font-medium transition-colors ${
                  activeTab === tab.id ? 'text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div key="lb-overview" className="animate-view-enter space-y-6">
          {/* 0. Archetype & Classic vs Modern Era Split */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="studio-card flex flex-col justify-between p-5 lg:col-span-5">
              <span className="w-fit rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-zinc-300">
                SİNEFİL ARKETİPİ
              </span>
              <div className="mt-3">
                <h2 className="text-[22px] font-semibold text-zinc-100">
                  {data.archetype}
                </h2>
                <p className="mt-1 text-[12.5px] text-zinc-400">
                  {data.archetypeDesc}
                </p>
              </div>
            </div>

            <div className="studio-card p-5 lg:col-span-7">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-zinc-200">
                  Klasik (&lt;2000) vs. Modern (2000+)
                </span>
                <span className="font-mono text-[10.5px] text-zinc-500">
                  DÖNEM DENGESİ
                </span>
              </div>

              <div className="mt-4 flex h-2.5 w-full gap-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-zinc-200"
                  style={{ width: `${data.eraSplit.classicPct}%` }}
                />
                <div
                  className="h-full rounded-full bg-zinc-600"
                  style={{ width: `${data.eraSplit.modernPct}%` }}
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="studio-subcard p-3">
                  <div className="text-[11px] text-zinc-400">2000 Öncesi (Klasik)</div>
                  <div className="mt-1 flex items-baseline justify-between tabular">
                    <span className="text-[18px] font-semibold text-zinc-100">
                      %{data.eraSplit.classicPct.toFixed(0)}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      {data.eraSplit.classicCount} film
                      {data.eraSplit.classicAvgRating
                        ? ` · ${data.eraSplit.classicAvgRating.toFixed(2)}★`
                        : ''}
                    </span>
                  </div>
                </div>
                <div className="studio-subcard p-3">
                  <div className="text-[11px] text-zinc-400">2000 Sonrası (Modern)</div>
                  <div className="mt-1 flex items-baseline justify-between tabular">
                    <span className="text-[18px] font-semibold text-zinc-100">
                      %{data.eraSplit.modernPct.toFixed(0)}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      {data.eraSplit.modernCount} film
                      {data.eraSplit.modernAvgRating
                        ? ` · ${data.eraSplit.modernAvgRating.toFixed(2)}★`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 1. Cinema Profile KPIs */}
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">Toplam Film</div>
              <div className="mt-2 text-[30px] font-semibold leading-none text-zinc-100 tabular">
                {data.totalFilms}
              </div>
              <div className="mt-2 font-mono text-[10.5px] text-zinc-500 tabular">
                {data.ratedFilms} puanlı
              </div>
            </div>

            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">Ortalama Puan</div>
              <div className="mt-2 text-[30px] font-semibold leading-none text-zinc-100 tabular">
                {data.averageRating !== null ? data.averageRating.toFixed(2) : '—'}
              </div>
              <div className="mt-2 font-mono text-[10.5px] text-emerald-400 tabular">
                {data.fiveStarCount} adet 5.0★
              </div>
            </div>

            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">En Verimli Yıl</div>
              <div className="mt-2 text-[30px] font-semibold leading-none text-zinc-100 tabular">
                {data.mostProductiveYear?.year ?? '—'}
              </div>
              <div className="mt-2 font-mono text-[10.5px] text-zinc-500 tabular">
                {data.mostProductiveYear
                  ? `${data.mostProductiveYear.count} film`
                  : 'Tarih yok'}
              </div>
            </div>

            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">En Verimli Ay</div>
              <div className="mt-2 text-[26px] font-semibold leading-none text-zinc-100 tabular">
                {data.mostProductiveMonth?.month ?? '—'}
              </div>
              <div className="mt-2 font-mono text-[10.5px] text-zinc-500 tabular">
                {data.mostProductiveMonth
                  ? `${data.mostProductiveMonth.count} film`
                  : 'Tarih yok'}
              </div>
            </div>
          </section>

          {/* 2. Rating Histogram */}
          <section className="studio-card p-6">
            <div className="flex items-baseline justify-between border-b border-white/[0.06] pb-3.5">
              <h3 className="text-[14.5px] font-medium text-zinc-100">
                Puan Dağılımı (0.5 — 5.0)
              </h3>
              <span className="font-mono text-[10.5px] text-zinc-500">
                HISTOGRAM
              </span>
            </div>

            <div className="mt-6 grid h-48 grid-cols-10 items-end gap-2 sm:gap-3">
              {data.ratingDistribution.map((bucket) => {
                const heightPct =
                  bucket.count > 0
                    ? Math.max(8, Math.round((bucket.count / maxRatingCount) * 100))
                    : 3;
                const isPeak = bucket.count === maxRatingCount && bucket.count > 0;
                return (
                  <div
                    key={bucket.label}
                    className="flex h-full flex-col items-center justify-end gap-2"
                  >
                    <span className="font-mono text-[10px] text-zinc-400 tabular">
                      {bucket.count > 0 ? bucket.count : ''}
                    </span>
                    <div className="flex w-full flex-1 items-end overflow-hidden rounded-lg bg-white/[0.04]">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-md transition-all ${
                          isPeak ? 'bg-zinc-100' : 'bg-zinc-500/70'
                        }`}
                      />
                    </div>
                    <span className="font-mono text-[10.5px] text-zinc-500 tabular">
                      {bucket.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Decade Map */}
          <section className="studio-card p-6">
            <div className="flex items-baseline justify-between border-b border-white/[0.06] pb-3.5">
              <h3 className="text-[14.5px] font-medium text-zinc-100">
                Dönem (Decade) Haritası
              </h3>
              <span className="font-mono text-[10.5px] text-zinc-500">
                {data.topDecade ? `Baskın: ${data.topDecade.decade}` : 'YIL DAĞILIMI'}
              </span>
            </div>

            <div className="mt-5 space-y-3">
              {data.decadeDistribution.map((dec) => {
                const widthPct = Math.max(
                  4,
                  Math.round((dec.count / maxDecadeCount) * 100)
                );
                const isTop = data.topDecade?.decade === dec.decade;
                return (
                  <div
                    key={dec.decade}
                    className="grid grid-cols-[54px_1fr_86px] items-center gap-4"
                  >
                    <span className="font-mono text-[12px] text-zinc-200 tabular">
                      {dec.decade}
                    </span>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className={`h-full rounded-full ${
                          isTop ? 'bg-zinc-100' : 'bg-zinc-500'
                        }`}
                      />
                    </div>
                    <div className="text-right font-mono text-[11px] text-zinc-500 tabular">
                      <span className="text-zinc-200">{dec.count}</span>{' '}
                      <span>({dec.percentage.toFixed(0)}%)</span>
                      {dec.avgRating !== null && (
                        <span className="ml-1.5 text-zinc-400">
                          · {dec.avgRating.toFixed(1)}★
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

            </div>
          )}
          {activeTab === 'deep' && (
            <div key="lb-deep" className="animate-view-enter space-y-6">
          {/* 3.5 Viewing Velocity, Streaks & Yearly Activity */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="grid grid-cols-2 gap-3 lg:col-span-6">
              <div className="studio-card p-4">
                <div className="text-[11px] text-zinc-400">Tahmini İzleme Süresi</div>
                <div className="mt-1.5 text-[22px] font-semibold text-zinc-100 tabular">
                  ~{data.estimatedHours} saat
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-zinc-500 tabular">
                  ≈ {(data.estimatedHours / 24).toFixed(1)} tam gün
                </div>
              </div>
              <div className="studio-card p-4">
                <div className="text-[11px] text-zinc-400">En Uzun İzleme Serisi</div>
                <div className="mt-1.5 text-[22px] font-semibold text-emerald-400 tabular">
                  {data.longestStreakDays} gün
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-zinc-500 tabular">
                  Ort. {data.avgPerMonth ?? '—'} film/ay
                </div>
              </div>
              <div className="studio-card p-4">
                <div className="text-[11px] text-zinc-400">Puan Tutarlılığı (σ)</div>
                <div className="mt-1.5 text-[22px] font-semibold text-zinc-100 tabular">
                  {data.ratingStdDev !== null ? data.ratingStdDev.toFixed(2) : '—'}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-zinc-500 tabular">
                  Yarım yıldız: %{data.halfStarPct.toFixed(0)}
                </div>
              </div>
              <div className="studio-card p-4">
                <div className="text-[11px] text-zinc-400">Maraton Günü (Binge)</div>
                <div className="mt-1.5 text-[22px] font-semibold text-zinc-100 tabular">
                  {data.bingeDay ? `${data.bingeDay.count} film` : '—'}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-zinc-500 tabular">
                  {data.bingeDay?.date ?? 'Tarih yok'}
                </div>
              </div>
            </div>

            <div className="studio-card p-5 lg:col-span-6">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  Yıllara Göre İzleme Aktivitesi
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">YILLIK TEMPO</span>
              </div>
              {data.yearlyActivity.length === 0 ? (
                <p className="py-6 text-[12px] text-zinc-500">Yıllık izleme tarih verisi yok.</p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {(() => {
                    const maxY = Math.max(1, ...data.yearlyActivity.map((y) => y.count));
                    return data.yearlyActivity.slice(-6).map((y) => (
                      <div key={y.year} className="grid grid-cols-[46px_1fr_92px] items-center gap-3">
                        <span className="font-mono text-[12px] text-zinc-200 tabular">{y.year}</span>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-zinc-200"
                            style={{ width: `${Math.max(6, Math.round((y.count / maxY) * 100))}%` }}
                          />
                        </div>
                        <span className="text-right font-mono text-[11px] text-zinc-400 tabular">
                          <strong className="text-zinc-200">{y.count}</strong>
                          {y.avgRating !== null ? ` · ${y.avgRating.toFixed(1)}★` : ''}
                        </span>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>
          </section>

          {/* 4. Deep Rating Metrics & Archive Span */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  Puanlama İstatistikleri
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">DAĞILIM</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">Medyan / Mod</div>
                  <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                    {data.medianRating?.toFixed(1) ?? '—'} / {data.modeRating?.toFixed(1) ?? '—'}
                  </div>
                </div>
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">Ort. Yapım Yılı</div>
                  <div className="mt-1 text-[20px] font-semibold text-zinc-100 tabular">
                    {data.avgReleaseYear ?? '—'}
                  </div>
                </div>
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">4.0★+ Beğeni</div>
                  <div className="mt-1 text-[20px] font-semibold text-emerald-400 tabular">
                    %{data.highRatingPct.toFixed(0)}
                  </div>
                </div>
                <div className="studio-subcard p-3.5">
                  <div className="text-[11px] text-zinc-400">2.0★ ve Altı</div>
                  <div className="mt-1 text-[20px] font-semibold text-rose-400 tabular">
                    %{data.lowRatingPct.toFixed(0)}
                  </div>
                </div>
              </div>
            </div>

            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  Haftalık İzleme Ritmi
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">PZT – PAZ</span>
              </div>
              <div className="mt-4 grid h-28 grid-cols-7 items-end gap-2">
                {(() => {
                  const maxDay = Math.max(1, ...data.weekdayRhythm.map((d) => d.count));
                  return data.weekdayRhythm.map((d) => {
                    const h = d.count > 0 ? Math.max(12, Math.round((d.count / maxDay) * 100)) : 4;
                    return (
                      <div key={d.day} className="flex h-full flex-col items-center justify-end gap-1.5">
                        <span className="font-mono text-[10px] text-zinc-400 tabular">
                          {d.count > 0 ? d.count : ''}
                        </span>
                        <div className="flex w-full flex-1 items-end overflow-hidden rounded-lg bg-white/[0.04]">
                          <div
                            style={{ height: `${h}%` }}
                            className={`w-full rounded-t-md ${
                              d.count === maxDay && d.count > 0 ? 'bg-zinc-100' : 'bg-zinc-500/70'
                            }`}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-zinc-500">{d.day}</span>
                      </div>
                    );
                  });
                })()}
              </div>
              {(data.oldestFilm || data.newestFilm) && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 font-mono text-[10.5px] text-zinc-400">
                  {data.oldestFilm && (
                    <span className="truncate">
                      En Eski: <strong className="text-zinc-200">{data.oldestFilm.title}</strong> ({data.oldestFilm.year})
                    </span>
                  )}
                  {data.newestFilm && (
                    <span className="truncate">
                      En Yeni: <strong className="text-zinc-200">{data.newestFilm.title}</strong> ({data.newestFilm.year})
                    </span>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* 4.5 Cinephile DNA, Seasonal Rhythm & Archive Depth */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="studio-card p-5 lg:col-span-6">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  Sinefil DNA (5 Eksen)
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
                    Mevsimsel İzleme Haritası
                  </h3>
                  <span className="font-mono text-[10px] text-zinc-500">4 MEVSİM</span>
                </div>
                <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                  {data.seasonalRhythm.map((s) => (
                    <div key={s.season} className="studio-subcard p-3">
                      <div className="text-[11px] text-zinc-400">{s.season}</div>
                      <div className="mt-1 flex items-baseline justify-between tabular">
                        <span className="text-[18px] font-semibold text-zinc-100">
                          {s.count}
                        </span>
                        <span className="font-mono text-[10.5px] text-zinc-400">
                          {s.avgRating !== null ? `${s.avgRating.toFixed(2)}★` : '—'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="studio-card p-5">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <h3 className="text-[14px] font-medium text-zinc-100">
                    Arşiv Derinliği &amp; Başyapıt Sıklığı
                  </h3>
                  <span className="font-mono text-[10px] text-zinc-500">TELEMETRİ</span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
                  <div className="studio-subcard p-2.5">
                    <div className="text-[10px] text-zinc-400">Yıl Aralığı</div>
                    <div className="mt-1 font-mono text-[15px] font-semibold text-zinc-100 tabular">
                      {data.yearSpan !== null ? `${data.yearSpan} yıl` : '—'}
                    </div>
                  </div>
                  <div className="studio-subcard p-2.5">
                    <div className="text-[10px] text-zinc-400">Ort. Film Yaşı</div>
                    <div className="mt-1 font-mono text-[15px] font-semibold text-zinc-100 tabular">
                      {data.avgFilmAge !== null ? `${data.avgFilmAge} yıl` : '—'}
                    </div>
                  </div>
                  <div className="studio-subcard p-2.5">
                    <div className="text-[10px] text-zinc-400">5★ Sıklığı</div>
                    <div className="mt-1 font-mono text-[15px] font-semibold text-emerald-400 tabular">
                      {data.fiveStarEveryN !== null ? `1 / ${data.fiveStarEveryN}` : '—'}
                    </div>
                  </div>
                </div>
                {(data.bestRatedDecade || data.worstRatedDecade) && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-zinc-400">
                    {data.bestRatedDecade && (
                      <span>
                        En Sevilen: <strong className="text-emerald-400">{data.bestRatedDecade.decade}</strong> ({data.bestRatedDecade.avgRating?.toFixed(2)}★)
                      </span>
                    )}
                    {data.worstRatedDecade && (
                      <span>
                        En Sert: <strong className="text-rose-400">{data.worstRatedDecade.decade}</strong> ({data.worstRatedDecade.avgRating?.toFixed(2)}★)
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

            </div>
          )}
          {activeTab === 'highlights' && (
            <div key="lb-highlights" className="animate-view-enter space-y-6">
          {/* 5. Top Rated Highlights & Lowest Rated */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {data.recentHighlights.length > 0 && (
              <div className="studio-card p-5">
                <div className="flex items-baseline justify-between border-b border-white/[0.06] pb-3">
                  <h3 className="text-[14px] font-medium text-zinc-100">
                    Zirve Seçkisi (4.5★ – 5.0★)
                  </h3>
                  <span className="font-mono text-[10px] text-emerald-400">FAVORİLER</span>
                </div>
                <div className="mt-2 divide-y divide-white/[0.05]">
                  {data.recentHighlights.map((film, i) => (
                    <div
                      key={`${film.title}-${i}`}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-zinc-100">
                          {film.title}
                        </div>
                        <div className="font-mono text-[10.5px] text-zinc-500 tabular">
                          {film.year ?? '—'}
                          {film.watchedDate ? ` · ${film.watchedDate}` : ''}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-400 tabular">
                        {film.rating?.toFixed(1)}★
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {data.lowestRated.length > 0 && (
              <div className="studio-card p-5">
                <div className="flex items-baseline justify-between border-b border-white/[0.06] pb-3">
                  <h3 className="text-[14px] font-medium text-zinc-100">
                    En Düşük Puanlılar
                  </h3>
                  <span className="font-mono text-[10px] text-rose-400">ELEŞTİRİ</span>
                </div>
                <div className="mt-2 divide-y divide-white/[0.05]">
                  {data.lowestRated.map((film, i) => (
                    <div
                      key={`${film.title}-low-${i}`}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-zinc-100">
                          {film.title}
                        </div>
                        <div className="font-mono text-[10.5px] text-zinc-500 tabular">
                          {film.year ?? '—'}
                          {film.watchedDate ? ` · ${film.watchedDate}` : ''}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-rose-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-rose-400 tabular">
                        {film.rating?.toFixed(1)}★
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
