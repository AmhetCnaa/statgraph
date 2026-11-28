import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  GitFork,
  Link2,
  Search,
  Star,
} from 'lucide-react';
import { ProgressBar } from '../../components/ProgressBar';
import { trLabel, type Lang } from '../../i18n';
import { analyzeGitHubUser } from './githubEngine';
import type { GitHubAnalysisResult } from './types';

interface GitHubViewProps {
  data: GitHubAnalysisResult | null;
  onResult: (result: GitHubAnalysisResult) => void;
  lang: Lang;
  initialUsername?: string;
}

const SAMPLE_DEVS = ['amhetcnaa', 'shadcn', 'torvalds'];

export function GitHubView({ data, onResult, lang, initialUsername }: GitHubViewProps) {
  const [username, setUsername] = useState(data?.username ?? initialUsername ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function runAnalysis(target: string) {
    const trimmed = target.trim();
    if (!trimmed) return;
    setUsername(trimmed);
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeGitHubUser(trimmed);
      onResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub verisi alınamadı.');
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
    const url = `${window.location.origin}${window.location.pathname}?module=github&user=${encodeURIComponent(data.username)}`;
    void navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  const isTr = lang === 'tr';

  return (
    <div className="space-y-6">
      <section className="studio-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-[22px] font-semibold text-zinc-100">
              {isTr ? 'GitHub Geliştirici Analizi' : 'GitHub Developer Analysis'}
            </h1>
            <p className="mt-1 text-[13.5px] text-zinc-400">
              {isTr
                ? 'Açık repolar, dil dağılımı, yıldız etkisi ve 5-eksenli geliştirici DNA’sı.'
                : 'Public repositories, language breakdown, star impact, and 5-axis Developer DNA.'}
            </p>
          </div>
          <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 font-mono text-[10.5px] text-zinc-400">
            GITHUB REST API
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
              placeholder={
                isTr ? 'GitHub kullanıcı adı (örn. amhetcnaa)' : 'GitHub username (e.g. amhetcnaa)'
              }
              className="w-full rounded-xl border border-white/[0.09] bg-[#09090B] py-2.5 pr-4 pl-10 text-[13.5px] text-zinc-100 placeholder-zinc-500 transition-colors focus:border-white/25 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !username.trim()}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-zinc-100 px-5 py-2.5 text-[13px] font-medium text-zinc-950 transition-all hover:bg-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-35"
          >
            {isTr ? 'Analiz Et' : 'Analyze'}
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </form>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="text-[11.5px] text-zinc-500">
            {isTr ? 'Hızlı dene:' : 'Quick try:'}
          </span>
          {SAMPLE_DEVS.map((sample) => (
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
            <ProgressBar
              label={
                isTr ? 'GitHub profili ve repoları çözümleniyor…' : 'Fetching GitHub profile & repos…'
              }
            />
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
          {/* Profile Banner */}
          <div className="studio-card flex flex-wrap items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-3.5">
              <img
                src={data.avatar}
                alt={data.displayName}
                className="h-12 w-12 rounded-2xl border border-white/10 object-cover"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[20px] font-semibold text-zinc-100">
                    {data.displayName}
                  </h2>
                  <span className="font-mono text-[12px] text-zinc-500">@{data.username}</span>
                </div>
                {data.bio && (
                  <p className="mt-0.5 max-w-[48ch] truncate text-[12px] text-zinc-400">
                    {data.bio}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[11.5px] font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
              {copied ? (isTr ? 'Link Kopyalandı' : 'Link Copied') : isTr ? 'Linki Kopyala' : 'Copy Link'}
            </button>
          </div>

          {/* KPIs */}
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">{isTr ? 'Toplam Yıldız' : 'Total Stars'}</div>
              <div className="mt-2 text-[28px] font-semibold leading-none text-zinc-100 tabular">
                {data.totalStars}
              </div>
            </div>
            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">{isTr ? 'Açık Repo' : 'Public Repos'}</div>
              <div className="mt-2 text-[28px] font-semibold leading-none text-zinc-100 tabular">
                {data.publicRepos}
              </div>
            </div>
            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">{isTr ? 'Takipçi' : 'Followers'}</div>
              <div className="mt-2 text-[28px] font-semibold leading-none text-zinc-100 tabular">
                {data.followers}
              </div>
            </div>
            <div className="studio-card p-5">
              <div className="text-[11.5px] text-zinc-400">{isTr ? 'Toplam Fork' : 'Total Forks'}</div>
              <div className="mt-2 text-[28px] font-semibold leading-none text-zinc-100 tabular">
                {data.totalForks}
              </div>
            </div>
          </section>

          {/* Languages & DNA */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {isTr ? 'Dil Dağılımı' : 'Language Breakdown'}
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">REPOS</span>
              </div>
              <div className="mt-4 space-y-3">
                {data.languages.length === 0 ? (
                  <p className="text-[12px] text-zinc-500">
                    {isTr ? 'Dil verisi bulunamadı.' : 'No language data.'}
                  </p>
                ) : (
                  data.languages.map((l, idx) => (
                    <div key={l.language} className="space-y-1">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-zinc-200">{l.language}</span>
                        <span className="font-mono text-[11px] text-zinc-400 tabular">
                          {l.count} repo (%{l.percentage.toFixed(0)})
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className={`h-full rounded-full ${idx === 0 ? 'bg-zinc-100' : 'bg-zinc-500'}`}
                          style={{ width: `${Math.max(5, l.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {isTr ? 'Geliştirici DNA (5 Eksen)' : 'Developer DNA (5 Axes)'}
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
                      <div
                        className="h-full rounded-full bg-zinc-200"
                        style={{ width: `${axis.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Top Repos */}
          {data.topRepos.length > 0 && (
            <section className="studio-card p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-[14px] font-medium text-zinc-100">
                  {isTr ? 'Öne Çıkan Repolar' : 'Top Repositories'}
                </h3>
                <span className="font-mono text-[10px] text-zinc-500">STARS</span>
              </div>
              <div className="mt-2 divide-y divide-white/[0.05]">
                {data.topRepos.map((repo) => (
                  <a
                    key={repo.name}
                    href={repo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 py-3 transition-colors hover:opacity-85"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-medium text-zinc-100">
                        {repo.name}
                      </div>
                      {repo.description && (
                        <div className="truncate text-[11.5px] text-zinc-500">
                          {repo.description}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] text-zinc-400 tabular">
                      {repo.language && (
                        <span className="hidden rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] sm:inline">
                          {repo.language}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-zinc-200">
                        <Star className="h-3 w-3" /> {repo.stars}
                      </span>
                      <span className="flex items-center gap-1">
                        <GitFork className="h-3 w-3" /> {repo.forks}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
