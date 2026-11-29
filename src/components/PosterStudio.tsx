import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Check, Copy, Download, FileCode2, FileText, Layers } from 'lucide-react';
import { COPY, type Lang } from '../i18n';
import type {
  PosterContentMode,
  PosterFormat,
  PosterPayload,
  PosterTheme,
} from '../types/studio';

interface PosterStudioProps {
  payload: PosterPayload | null;
  lang: Lang;
  isPro: boolean;
  onRequirePro: () => void;
}

const FORMAT_OPTIONS: { id: PosterFormat; label: string; sub: string }[] = [
  { id: '4:5', label: '4:5', sub: 'Poster' },
  { id: '9:16', label: '9:16', sub: 'Hikaye' },
];

const THEME_OPTIONS: { id: PosterTheme; label: string; swatch: string }[] = [
  { id: 'obsidian', label: 'Obsidian', swatch: '#0B0B0E' },
  { id: 'swiss-paper', label: 'Paper', swatch: '#F5F4F0' },
  { id: 'archive-mono', label: 'Noir', swatch: '#141416' },
  { id: 'emerald-noir', label: 'Emerald', swatch: '#06281E' },
];

const THEME_STYLES: Record<
  PosterTheme,
  {
    bg: string;
    surface: string;
    text: string;
    muted: string;
    border: string;
    accent: string;
    barTrack: string;
    barFill: string;
    isMono: boolean;
  }
> = {
  obsidian: {
    bg: '#0B0B0E',
    surface: '#141418',
    text: '#F4F4F5',
    muted: '#8E8E98',
    border: 'rgba(255, 255, 255, 0.09)',
    accent: '#F4F4F5',
    barTrack: '#1F1F26',
    barFill: '#E4E4E7',
    isMono: false,
  },
  'swiss-paper': {
    bg: '#F5F4F0',
    surface: '#EBE9E2',
    text: '#141413',
    muted: '#6E6B64',
    border: 'rgba(20, 20, 19, 0.12)',
    accent: '#141413',
    barTrack: '#DFDCD3',
    barFill: '#141413',
    isMono: false,
  },
  'archive-mono': {
    bg: '#141416',
    surface: '#1D1D20',
    text: '#F4F4F5',
    muted: '#9898A2',
    border: 'rgba(244, 244, 245, 0.16)',
    accent: '#34D399',
    barTrack: '#27272C',
    barFill: '#F4F4F5',
    isMono: true,
  },
  'emerald-noir': {
    bg: '#06120E',
    surface: '#0B1F18',
    text: '#ECFDF5',
    muted: '#6EE7B7',
    border: 'rgba(52, 211, 153, 0.22)',
    accent: '#34D399',
    barTrack: '#112E24',
    barFill: '#34D399',
    isMono: true,
  },
};

export function PosterStudio({ payload, lang, isPro, onRequirePro }: PosterStudioProps) {
  const t = COPY[lang].studio;
  const [format, setFormat] = useState<PosterFormat>('4:5');
  const [theme, setTheme] = useState<PosterTheme>('obsidian');
  const [contentMode, setContentMode] = useState<PosterContentMode>('summary');
  const [customTitle, setCustomTitle] = useState('');
  const [customFootnote, setCustomFootnote] = useState('');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const [copiedImg, setCopiedImg] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const posterRef = useRef<HTMLDivElement>(null);

  const palette = THEME_STYLES[theme];

  async function handleDownload() {
    if (!posterRef.current || !payload) return;
    setExporting(true);
    setExportError(null);
    setExported(false);

    try {
      const dataUrl = await toPng(posterRef.current, {
        pixelRatio: 3,
        cacheBust: true,
        backgroundColor: palette.bg,
      });

      const link = document.createElement('a');
      const safeTitle = payload.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      link.download = `statgraph-${payload.module}-${safeTitle || 'report'}-${format.replace(':', 'x')}.png`;
      link.href = dataUrl;
      link.click();
      setExported(true);
      window.setTimeout(() => setExported(false), 2600);
    } catch {
      setExportError('Görsel dışa aktarılırken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setExporting(false);
    }
  }

  async function handleCopyImage() {
    if (!posterRef.current || !payload) return;
    setExportError(null);
    try {
      const dataUrl = await toPng(posterRef.current, {
        pixelRatio: 3,
        cacheBust: true,
        backgroundColor: palette.bg,
      });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopiedImg(true);
      window.setTimeout(() => setCopiedImg(false), 2200);
    } catch {
      setExportError(
        lang === 'tr'
          ? 'Tarayıcı panoya görsel kopyalamayı desteklemiyor; PNG indir butonunu kullanın.'
          : 'Clipboard image copy not supported here; use Download PNG.'
      );
    }
  }

  function handleExportJson() {
    if (!payload) return;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `statgraph-${payload.module}-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportMarkdown() {
    if (!payload) return;
    const lines = [
      `# ${payload.title} — ${payload.eyebrow}`,
      `> ${payload.subtitle} (${payload.periodLabel})`,
      '',
      `**${payload.heroLabel}:** ${payload.heroValue} (${payload.heroMeta})`,
      '',
      '## Key Metrics',
      ...payload.metrics.map((m) => `- **${m.label}:** ${m.value}${m.sub ? ` (${m.sub})` : ''}`),
      '',
      `## ${payload.barsTitle}`,
      ...payload.bars.map((b) => `- ${b.label}: ${b.displayValue}`),
      '',
      `_${payload.footnote} · STATGRAPH // DATA STUDIO_`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `statgraph-${payload.module}-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <aside className="studio-card flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-zinc-300" strokeWidth={1.6} />
          <h2 className="text-[13px] font-medium text-zinc-100">
            {t.title}
          </h2>
        </div>
        <span className="rounded-full bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] text-zinc-400">
          3× PNG
        </span>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-3.5 border-b border-white/[0.06] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] text-zinc-400">{t.format}</span>
          <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#09090B] p-1">
            {FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  if (opt.id === '9:16' && !isPro) {
                    onRequirePro();
                    return;
                  }
                  setFormat(opt.id);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-all ${
                  format === opt.id
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {opt.label} {opt.id === '4:5' ? t.poster : t.story}
                {opt.id === '9:16' && !isPro ? ' 🔒' : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[12px] text-zinc-400">{t.theme}</span>
          <div className="flex items-center gap-1.5">
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  if (opt.id !== 'obsidian' && !isPro) {
                    onRequirePro();
                    return;
                  }
                  setTheme(opt.id);
                }}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-all ${
                  theme === opt.id
                    ? 'border-white/30 bg-white/10 text-zinc-100'
                    : 'border-white/[0.07] bg-[#09090B] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white/25"
                  style={{ backgroundColor: opt.swatch }}
                />
                {opt.label}
                {opt.id !== 'obsidian' && !isPro ? ' 🔒' : ''}
              </button>
            ))}
          </div>
        </div>

        {payload?.dnaBars && payload.dnaBars.length > 0 && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-[12px] text-zinc-400">
              {lang === 'tr' ? 'İçerik' : 'Content'}
            </span>
            <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#09090B] p-1">
              <button
                type="button"
                onClick={() => setContentMode('summary')}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-all ${
                  contentMode === 'summary'
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {lang === 'tr' ? 'Özet' : 'Summary'}
              </button>
              <button
                type="button"
                onClick={() => setContentMode('dna')}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-all ${
                  contentMode === 'dna'
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                5-Axis DNA
              </button>
            </div>
          </div>
        )}
        {payload && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={lang === 'tr' ? 'Özel başlık…' : 'Custom title…'}
              className="rounded-xl border border-white/[0.07] bg-[#09090B] px-3 py-1.5 text-[11.5px] text-zinc-200 placeholder-zinc-500 focus:border-white/25 focus:outline-none"
            />
            <input
              type="text"
              value={customFootnote}
              onChange={(e) => setCustomFootnote(e.target.value)}
              placeholder={lang === 'tr' ? 'Özel alt not…' : 'Custom note…'}
              className="rounded-xl border border-white/[0.07] bg-[#09090B] px-3 py-1.5 text-[11.5px] text-zinc-200 placeholder-zinc-500 focus:border-white/25 focus:outline-none"
            />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col items-center justify-center bg-[#09090B]/70 p-6">
        {!payload ? (
          <div className="flex aspect-[4/5] w-full max-w-[330px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#111114]/60 p-8 text-center">
            <span className="rounded-full bg-white/[0.05] px-3 py-1 font-mono text-[10px] text-zinc-400">
              {t.emptyBadge}
            </span>
            <p className="mt-3 max-w-[24ch] text-[13px] leading-relaxed text-zinc-500">
              {t.emptyDesc}
            </p>
          </div>
        ) : (
          <div
            className="w-full max-w-[350px]"
            style={{ perspective: '1000px' }}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const px = (e.clientX - rect.left) / rect.width;
              const py = (e.clientY - rect.top) / rect.height;
              setTilt({
                rx: (0.5 - py) * 9,
                ry: (px - 0.5) * 9,
                gx: Math.round(px * 100),
                gy: Math.round(py * 100),
                active: true,
              });
            }}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })}
          >
            <div
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transition: tilt.active
                  ? 'transform 80ms linear'
                  : 'transform 450ms cubic-bezier(0.16, 1, 0.3, 1)',
                transformStyle: 'preserve-3d',
              }}
              className="relative"
            >
              {tilt.active && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 rounded-2xl"
                  style={{
                    background: `radial-gradient(240px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.12), transparent 65%)`,
                  }}
                />
              )}
              <div
                ref={posterRef}
              style={{
                backgroundColor: palette.bg,
                color: palette.text,
                borderColor: palette.border,
              }}
              className={`relative flex w-full flex-col justify-between overflow-hidden rounded-2xl border p-6 transition-all ${
                format === '9:16' ? 'aspect-[9/16]' : 'aspect-[4/5]'
              }`}
            >
              {/* Masthead */}
              <div>
                <div
                  style={{ borderColor: palette.border }}
                  className="flex items-center justify-between border-b pb-3"
                >
                  <span
                    style={{ color: palette.muted }}
                    className="font-mono text-[9px] font-medium tracking-[0.12em] uppercase"
                  >
                    {payload.eyebrow}
                  </span>
                  <span
                    style={{ color: palette.muted }}
                    className="font-mono text-[9px] tabular"
                  >
                    {payload.periodLabel}
                  </span>
                </div>

                {/* Title */}
                <div className="mt-4">
                  <h3
                    className={`truncate tracking-[-0.03em] ${
                      palette.isMono
                        ? 'font-serif text-[30px] leading-[1.05] italic'
                        : 'text-[22px] font-semibold leading-[1.1]'
                    }`}
                  >
                    {customTitle.trim() || payload.title}
                  </h3>
                  <p
                    style={{ color: palette.muted }}
                    className="mt-1 truncate text-[11px]"
                  >
                    {payload.subtitle}
                  </p>
                </div>

                {/* Hero KPI */}
                <div
                  style={{
                    borderColor: palette.border,
                    backgroundColor: palette.surface,
                  }}
                  className="mt-4 flex items-end justify-between rounded-xl border px-4 py-3.5"
                >
                  <div>
                    <div
                      style={{ color: palette.muted }}
                      className="font-mono text-[9px] tracking-[0.08em] uppercase"
                    >
                      {payload.heroLabel}
                    </div>
                    <div
                      className={`mt-1 leading-none tabular ${
                        palette.isMono
                          ? 'font-serif text-[38px]'
                          : 'text-[32px] font-semibold tracking-[-0.04em]'
                      }`}
                    >
                      {payload.heroValue}
                    </div>
                  </div>
                  <div
                    style={{ color: palette.accent }}
                    className="font-mono text-[10px] tabular"
                  >
                    {payload.heroMeta}
                  </div>
                </div>

                {/* 3-Column Metrics */}
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {payload.metrics.slice(0, 3).map((m) => (
                    <div
                      key={m.label}
                      style={{
                        borderColor: palette.border,
                        backgroundColor: palette.surface,
                      }}
                      className="rounded-xl border px-3 py-2.5"
                    >
                      <div
                        style={{ color: palette.muted }}
                        className="font-mono text-[8.5px] tracking-[0.06em] uppercase"
                      >
                        {m.label}
                      </div>
                      <div className="mt-1 text-[15px] font-semibold tracking-[-0.02em] tabular">
                        {m.value}
                      </div>
                      {m.sub && (
                        <div
                          style={{ color: palette.muted }}
                          className="mt-0.5 truncate font-mono text-[8.5px] tabular"
                        >
                          {m.sub}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Distribution Bars */}
              <div className="my-auto py-4">
                <div
                  style={{ color: palette.muted }}
                  className="mb-2.5 font-mono text-[9px] tracking-[0.1em] uppercase"
                >
                  {contentMode === 'dna' && payload.dnaBarsTitle
                    ? payload.dnaBarsTitle
                    : payload.barsTitle}
                </div>
                <div className="space-y-2.5">
                  {(contentMode === 'dna' && payload.dnaBars
                    ? payload.dnaBars
                    : payload.bars
                  )
                    .slice(0, format === '9:16' ? 6 : 5)
                    .map((bar) => {
                    const widthPct =
                      bar.maxValue > 0
                        ? Math.max(5, Math.round((bar.value / bar.maxValue) * 100))
                        : 0;
                    return (
                      <div key={bar.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[10.5px]">
                          <span className="max-w-[70%] truncate">{bar.label}</span>
                          <span
                            style={{ color: palette.muted }}
                            className="font-mono text-[9.5px] tabular"
                          >
                            {bar.displayValue}
                          </span>
                        </div>
                        <div
                          style={{ backgroundColor: palette.barTrack }}
                          className="h-1.5 w-full overflow-hidden rounded-full"
                        >
                          <div
                            style={{
                              width: `${widthPct}%`,
                              backgroundColor: bar.accent
                                ? palette.accent
                                : palette.barFill,
                            }}
                            className="h-full rounded-full"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer */}
              <div
                style={{ borderColor: palette.border }}
                className="flex items-center justify-between border-t pt-3"
              >
                <span
                  style={{ color: palette.muted }}
                  className="max-w-[55%] truncate font-mono text-[8.5px]"
                >
                  {customFootnote.trim() || payload.footnote}
                </span>
                <span
                  style={{ color: palette.muted }}
                  className="font-mono text-[8px] tracking-[0.14em]"
                >
                  STATGRAPH // DATA STUDIO
                </span>
              </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Export Button */}
      <div className="space-y-2 border-t border-white/[0.06] p-5">
        {exportError && (
          <p className="text-[12px] text-rose-400">{exportError}</p>
        )}
        <button
          type="button"
          disabled={!payload || exporting}
          onClick={handleDownload}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-[13px] font-medium text-zinc-950 transition-all hover:bg-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-30"
        >
          {exported ? (
            <>
              <Check className="h-4 w-4" strokeWidth={1.8} />
              {t.downloaded}
            </>
          ) : (
            <>
              <Download className="h-4 w-4" strokeWidth={1.8} />
              {exporting ? t.downloading : t.downloadBtn}
            </>
          )}
        </button>

        {payload && (
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleCopyImage()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-2 text-[11px] font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white"
            >
              {copiedImg ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.7} />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              {copiedImg ? (lang === 'tr' ? 'Kopyalandı' : 'Copied') : lang === 'tr' ? 'Kopyala' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-2 text-[11px] font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white"
            >
              <FileCode2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              JSON
            </button>
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-2 text-[11px] font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white"
            >
              <FileText className="h-3.5 w-3.5" strokeWidth={1.6} />
              .MD
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
