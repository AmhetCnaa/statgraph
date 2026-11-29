import { useRef, useState, type DragEvent } from 'react';
import { AlertCircle, ExternalLink, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import { ProgressBar } from '../../components/ProgressBar';
import type { Lang } from '../../i18n';
import { getDemoSpotifyAnalysis, parseSpotifyFile } from './spotifyEngine';
import type { SpotifyAnalysisResult } from './types';

interface SpotifyViewProps {
  data: SpotifyAnalysisResult | null;
  onResult: (result: SpotifyAnalysisResult) => void;
  lang: Lang;
}

export function SpotifyView({ data, onResult, lang }: SpotifyViewProps) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'deep'>('overview');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isTr = lang === 'tr';

  async function handleFile(file: File) {
    setLoading(true);
    setError(null);
    try {
      const res = await parseSpotifyFile(file);
      onResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Spotify dosyası okunamadı.');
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
              {isTr ? 'Spotify Müzik Analizi' : 'Spotify Music Analysis'}
            </h1>
            <p className="mt-1 text-[13.5px] text-zinc-400">
              {isTr
                ? 'Wrapped beklemeden StreamingHistory JSON veya ZIP arşivinizi analiz edin.'
                : 'Analyze your StreamingHistory JSON or ZIP archive year-round without waiting for Wrapped.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-1 font-mono text-[10.5px] text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
            100% LOCAL JSON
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
            accept=".zip,.json"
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
            {isTr
              ? 'Spotify .zip veya StreamingHistory.json dosyasını bırakın'
              : 'Drop your Spotify .zip or StreamingHistory.json file here'}
          </p>
          <p className="mt-1 text-[12px] text-zinc-500">
            StreamingHistory_music_*.json / endsong_*.json
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <a
            href="https://www.spotify.com/account/privacy/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[12px] text-zinc-400 hover:text-zinc-100"
          >
            {isTr ? 'Spotify verimi nasıl indiririm? (spotify.com/account/privacy)' : 'How to export Spotify data? (spotify.com/account/privacy)'}
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
          </a>
          <button
            type="button"
            onClick={() => {
              setError(null);
              onResult(getDemoSpotifyAnalysis());
            }}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[12px] font-medium text-zinc-200 hover:border-white/25"
          >
            <Sparkles className="h-3.5 w-3.5 text-zinc-300" strokeWidth={1.6} />
            {isTr ? 'Demo Müzik Verisi' : 'Demo Music Data'}
          </button>
        </div>

        {loading && (
          <div className="mt-5">
            <ProgressBar label={isTr ? 'Dinleme geçmişi çözümleniyor…' : 'Parsing streaming history…'} />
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
          {/* Clean 2-Tab Switcher */}
          <div className="relative grid grid-cols-2 rounded-2xl border border-white/[0.08] bg-[#111114] p-1">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-xl bg-zinc-100 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                activeTab === 'deep' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`relative z-10 rounded-xl py-2 text-[12px] font-medium transition-colors ${
                activeTab === 'overview' ? 'text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {isTr ? 'Genel Bakış' : 'Overview'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('deep')}
              className={`relative z-10 rounded-xl py-2 text-[12px] font-medium transition-colors ${
                activeTab === 'deep' ? 'text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {isTr ? 'Müzik DNA & Ritm' : 'Music DNA & Rhythm'}
            </button>
          </div>

          {activeTab === 'overview' ? (
            <div key="sp-over" className="animate-view-enter space-y-6">
              <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="studio-card p-5">
                  <div className="text-[11.5px] text-zinc-400">{isTr ? 'Toplam Süre' : 'Total Hours'}</div>
                  <div className="mt-2 text-[28px] font-semibold leading-none text-zinc-100 tabular">
                    {data.totalHours}h
                  </div>
                </div>
                <div className="studio-card p-5">
                  <div className="text-[11.5px] text-zinc-400">{isTr ? 'Dinleme' : 'Streams'}</div>
                  <div className="mt-2 text-[28px] font-semibold leading-none text-zinc-100 tabular">
                    {data.totalStreams.toLocaleString()}
                  </div>
                </div>
                <div className="studio-card p-5">
                  <div className="text-[11.5px] text-zinc-400">{isTr ? 'Sanatçı' : 'Artists'}</div>
                  <div className="mt-2 text-[28px] font-semibold leading-none text-emerald-400 tabular">
                    {data.uniqueArtists}
                  </div>
                </div>
                <div className="studio-card p-5">
                  <div className="text-[11.5px] text-zinc-400">{isTr ? 'Parça' : 'Tracks'}</div>
                  <div className="mt-2 text-[28px] font-semibold leading-none text-zinc-100 tabular">
                    {data.uniqueTracks}
                  </div>
                </div>
              </section>

              <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="studio-card p-5">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                    <h3 className="text-[14px] font-medium text-zinc-100">
                      {isTr ? 'En Çok Dinlenen Sanatçılar' : 'Top Artists'}
                    </h3>
                    <span className="font-mono text-[10px] text-zinc-500">MINUTES</span>
                  </div>
                  <div className="mt-2 divide-y divide-white/[0.05]">
                    {data.topArtists.map((a, idx) => (
                      <div key={a.name} className="flex items-center justify-between py-2.5">
                        <span className="truncate text-[13px] font-medium text-zinc-200">
                          <span className="mr-2 font-mono text-[11px] text-zinc-500">0{idx + 1}</span>
                          {a.name}
                        </span>
                        <span className="font-mono text-[11.5px] text-zinc-400 tabular">
                          <strong className="text-zinc-100">{a.minutes}m</strong> · {a.plays}×
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="studio-card p-5">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                    <h3 className="text-[14px] font-medium text-zinc-100">
                      {isTr ? 'En Çok Dinlenen Parçalar' : 'Top Tracks'}
                    </h3>
                    <span className="font-mono text-[10px] text-zinc-500">TRACKS</span>
                  </div>
                  <div className="mt-2 divide-y divide-white/[0.05]">
                    {data.topTracks.map((tr) => (
                      <div key={`${tr.name}-${tr.sub}`} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-zinc-200">{tr.name}</div>
                          <div className="truncate text-[11px] text-zinc-500">{tr.sub}</div>
                        </div>
                        <span className="shrink-0 font-mono text-[11.5px] text-zinc-400 tabular">
                          <strong className="text-zinc-100">{tr.minutes}m</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          ) : (
            <div key="sp-deep" className="animate-view-enter space-y-6">
              <div className="studio-card p-5">
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-400">
                  LISTENING PERSONA
                </span>
                <h2 className="mt-2 text-[22px] font-semibold text-zinc-100">{data.persona}</h2>
                <p className="mt-1 text-[13px] text-zinc-400">{data.personaDesc}</p>
              </div>

              <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="studio-card p-5">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                    <h3 className="text-[14px] font-medium text-zinc-100">
                      {isTr ? 'Müzik DNA (5 Eksen)' : 'Music DNA (5 Axes)'}
                    </h3>
                    <span className="font-mono text-[10px] text-zinc-500">0–100</span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {data.dna.map((axis) => (
                      <div key={axis.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-medium text-zinc-200">{axis.label}</span>
                          <span className="font-mono text-[11px] text-zinc-400 tabular">
                            {axis.detail} · <strong className="text-zinc-100">{axis.score}</strong>
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div className="h-full rounded-full bg-zinc-200" style={{ width: `${axis.score}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="studio-card p-5">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                    <h3 className="text-[14px] font-medium text-zinc-100">
                      {isTr ? 'Gün İçi Dinleme Ritmi' : 'Time-of-Day Rhythm'}
                    </h3>
                    <span className="font-mono text-[10px] text-zinc-500">24H</span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {data.timeOfDay.map((s) => (
                      <div key={s.slot} className="studio-subcard p-3.5">
                        <div className="flex items-center justify-between text-[11.5px]">
                          <span className="text-zinc-200">{s.slot}</span>
                          <span className="font-mono text-[10px] text-zinc-500">{s.hours}</span>
                        </div>
                        <div className="mt-2 text-[22px] font-semibold text-zinc-100 tabular">
                          %{s.pct.toFixed(0)}
                        </div>
                        <div className="mt-1 font-mono text-[10px] text-zinc-500 tabular">
                          {s.minutes} min
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
