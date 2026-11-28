import { useRef, useState, type DragEvent } from 'react';
import { AlertCircle, ExternalLink, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import { ProgressBar } from '../../components/ProgressBar';
import { trLabel, type Lang } from '../../i18n';
import { getDemoGoodreadsAnalysis, parseGoodreadsCsv } from './goodreadsEngine';
import type { GoodreadsAnalysisResult } from './types';

interface GoodreadsViewProps {
  data: GoodreadsAnalysisResult | null;
  onResult: (result: GoodreadsAnalysisResult) => void;
  lang: Lang;
}

export function GoodreadsView({ data, onResult, lang }: GoodreadsViewProps) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isTr = lang === 'tr';

  async function handleFile(file: File) {
    setLoading(true);
    setError(null);
    try {
      const res = await parseGoodreadsCsv(file);
      onResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV ayrıştırılamadı.');
    } finally {
      setLoading(false);
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  return (
    <div className="space-y-6">
      <section className="studio-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-semibold text-zinc-100">
              {isTr ? 'Goodreads Okuma Analizi' : 'Goodreads Reading Analysis'}
            </h1>
            <p className="mt-1 text-[13.5px] text-zinc-400">
              {isTr
                ? 'goodreads_library_export.csv dosyanızı bırakın; okunan sayfa, favori yazarlar ve 5-eksenli Okuma DNA’nız çıkarılsın.'
                : 'Drop your goodreads_library_export.csv to analyze total pages, top authors, and 5-axis Reading DNA.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-1 font-mono text-[10.5px] text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
            100% LOCAL CSV
          </div>
        </div>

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
          className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-8 text-center transition-all ${
            dragging
              ? 'border-zinc-200 bg-white/[0.05]'
              : 'border-white/15 bg-[#09090B]/70 hover:border-white/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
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
            {isTr ? 'Goodreads .csv dosyasını buraya bırakın' : 'Drop your Goodreads .csv file here'}
          </p>
          <p className="mt-1 text-[12px] text-zinc-500">
            goodreads_library_export.csv — {isTr ? 'tarayıcıda yerel işlenir' : 'processed locally'}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <a
            href="https://www.goodreads.com/review/import"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[12px] text-zinc-400 hover:text-zinc-100"
          >
            {isTr ? 'CSV dosyamı nereden indiririm?' : 'Where to export Goodreads CSV?'}
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
          </a>
          <button
            type="button"
            onClick={() => {
              setError(null);
              onResult(getDemoGoodreadsAnalysis());
            }}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[12px] font-medium text-zinc-200 hover:border-white/25"
          >
            <Sparkles className="h-3.5 w-3.5 text-zinc-300" strokeWidth={1.6} />
            {isTr ? 'Demo Kitaplık Verisi' : 'Demo Library Data'}
          </button>
        </div>

        {loading && (
          <div className="mt-5">
            <ProgressBar label={isTr ? 'Kitaplık ayrıştırılıyor…' : 'Parsing library…'} />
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
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">{isTr ? 'Okunan Kitap' : 'Books Read'}</div>
              <div className="mt-2 text-[28px] font-semibold leading-none text-zinc-100 tabular">
                {data.totalBooksRead}
              </div>
            </div>
            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">{isTr ? 'Toplam Sayfa' : 'Total Pages'}</div>
              <div className="mt-2 text-[28px] font-semibold leading-none text-zinc-100 tabular">
                {data.totalPages.toLocaleString()}
              </div>
              <div className="mt-1.5 font-mono text-[10.5px] text-zinc-500 tabular">
                {isTr ? `Ort. ${data.avgPages ?? '—'} sf` : `Avg. ${data.avgPages ?? '—'} pg`}
              </div>
            </div>
            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">{isTr ? 'Ortalama Puan' : 'Avg. Rating'}</div>
              <div className="mt-2 text-[28px] font-semibold leading-none text-emerald-400 tabular">
                {data.averageRating?.toFixed(2) ?? '—'}
              </div>
              <div className="mt-1.5 font-mono text-[10.5px] text-zinc-500 tabular">
                {data.fiveStarCount} × 5★
              </div>
            </div>
            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">{isTr ? 'En Kalın Kitap' : 'Thickest Book'}</div>
              <div className="mt-2 text-[24px] font-semibold leading-none text-zinc-100 tabular">
                {data.thickestBook ? `${data.thickestBook.pages} ${isTr ? 'sf' : 'pg'}` : '—'}
              </div>
              <div className="mt-1.5 truncate font-mono text-[10px] text-zinc-500">
                {data.thickestBook?.title ?? '—'}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {isTr ? 'En Çok Okunan Yazarlar' : 'Top Authors'}
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">AUTHORS</span>
              </div>
              <div className="mt-3 divide-y divide-white/[0.05]">
                {data.topAuthors.map((a) => (
                  <div key={a.author} className="flex items-center justify-between py-2.5">
                    <span className="truncate text-[13px] font-medium text-zinc-200">{a.author}</span>
                    <span className="font-mono text-[11.5px] text-zinc-400 tabular">
                      <strong className="text-zinc-100">{a.count}</strong>
                      {a.avgRating !== null ? ` · ${a.avgRating.toFixed(1)}★` : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {isTr ? 'Okuma DNA (5 Eksen)' : 'Reading DNA (5 Axes)'}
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
          </section>
        </div>
      )}
    </div>
  );
}
