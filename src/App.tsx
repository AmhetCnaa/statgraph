import { useEffect, useMemo, useState } from 'react';
import { Github, Instagram } from 'lucide-react';
import { CommandPalette } from './components/CommandPalette';
import { Header } from './components/Header';
import { PosterStudio } from './components/PosterStudio';
import { ProModal } from './components/ProModal';
import { SideDrawer } from './components/SideDrawer';
import { SplashScreen } from './components/SplashScreen';
import { WrappedModal } from './components/WrappedModal';
import { isProUnlocked } from './utils/pro';
import { ChessView } from './engines/chess/ChessView';
import type { ChessAnalysisResult } from './engines/chess/types';
import { GitHubView } from './engines/github/GitHubView';
import type { GitHubAnalysisResult } from './engines/github/types';
import { getDemoGoodreadsAnalysis } from './engines/goodreads/goodreadsEngine';
import { GoodreadsView } from './engines/goodreads/GoodreadsView';
import type { GoodreadsAnalysisResult } from './engines/goodreads/types';
import { getDemoLetterboxdAnalysis } from './engines/letterboxd/letterboxdEngine';
import { LetterboxdView } from './engines/letterboxd/LetterboxdView';
import type { LetterboxdAnalysisResult } from './engines/letterboxd/types';
import { LichessView } from './engines/lichess/LichessView';
import type { LichessAnalysisResult } from './engines/lichess/types';
import {
  computePassportSynthesis,
  PassportView,
  type PassportSynthesis,
} from './engines/passport/PassportView';
import { SpotifyView } from './engines/spotify/SpotifyView';
import type { SpotifyAnalysisResult } from './engines/spotify/types';
import { COPY, type Lang } from './i18n';
import type { ModuleId, PosterPayload } from './types/studio';

function readInitialUrlParams(): { module: ModuleId; user?: string } {
  const params = new URLSearchParams(window.location.search);
  const rawModule = params.get('module');
  const user = params.get('user')?.trim() || undefined;
  const module: ModuleId =
    rawModule === 'letterboxd' ||
    rawModule === 'github' ||
    rawModule === 'lichess' ||
    rawModule === 'goodreads'
      ? rawModule
      : 'chess';
  return { module, user };
}

function buildChessPoster(data: ChessAnalysisResult): PosterPayload {
  const bestMode = [...data.modes]
    .filter((m) => m.current !== null)
    .sort((a, b) => (b.current ?? 0) - (a.current ?? 0))[0];

  const maxGames = Math.max(1, ...data.mostPlayedOpenings.map((o) => o.games));

  return {
    module: 'chess',
    eyebrow: 'CHESS.COM // ARCHIVE REPORT',
    title: data.displayName,
    subtitle: `@${data.username} · ${data.totalGamesAnalyzed} games`,
    periodLabel: data.analyzedMonths.join(' – ') || 'LAST 3 MO',
    heroLabel: bestMode ? `PEAK ACTIVE (${bestMode.mode.toUpperCase()})` : 'WIN RATE',
    heroValue: bestMode?.current
      ? String(bestMode.current)
      : `${data.overallWinRate.toFixed(1)}%`,
    heroMeta: `${data.overallWinRate.toFixed(1)}% WIN`,
    metrics: [
      {
        label: 'BULLET',
        value: data.modes[0]?.current ? String(data.modes[0].current) : '—',
        sub: data.modes[0]?.best ? `MAX ${data.modes[0].best}` : undefined,
      },
      {
        label: 'BLITZ',
        value: data.modes[1]?.current ? String(data.modes[1].current) : '—',
        sub: data.modes[1]?.best ? `MAX ${data.modes[1].best}` : undefined,
      },
      {
        label: 'RAPID',
        value: data.modes[2]?.current ? String(data.modes[2].current) : '—',
        sub: data.modes[2]?.best ? `MAX ${data.modes[2].best}` : undefined,
      },
    ],
    barsTitle: 'TOP OPENINGS (ECO)',
    bars: data.mostPlayedOpenings.map((op, idx) => ({
      label: `${op.eco} · ${op.name}`,
      value: op.games,
      maxValue: maxGames,
      displayValue: `${op.games} · ${op.winRate.toFixed(0)}%W`,
      accent: idx === 0,
    })),
    dnaBarsTitle: 'PLAYER DNA (5-AXIS)',
    dnaBars: data.dna.map((axis, idx) => ({
      label: axis.label,
      value: axis.score,
      maxValue: 100,
      displayValue: `${axis.score}/100`,
      accent: idx === 0,
    })),
    footnote: `STREAK ${data.longestWinStreak}W · W ${data.colorPerformance.white.winRate.toFixed(0)}% / B ${data.colorPerformance.black.winRate.toFixed(0)}%`,
  };
}

function buildLetterboxdPoster(data: LetterboxdAnalysisResult): PosterPayload {
  const topDecades = [...data.decadeDistribution]
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const maxCount = Math.max(1, ...topDecades.map((d) => d.count));

  return {
    module: 'letterboxd',
    eyebrow: 'LETTERBOXD // CINEMA MONOGRAPH',
    title: data.isDemo ? 'Cinephile Archive' : 'Cinema Profile',
    subtitle: data.sourceLabel,
    periodLabel: data.mostProductiveYear?.year ?? 'ARCHIVE',
    heroLabel: 'AVERAGE RATING',
    heroValue: data.averageRating !== null ? data.averageRating.toFixed(2) : '—',
    heroMeta: `${data.fiveStarCount} × 5.0★`,
    metrics: [
      {
        label: 'FILMS',
        value: String(data.totalFilms),
        sub: `${data.ratedFilms} rated`,
      },
      {
        label: 'PEAK YEAR',
        value: data.mostProductiveYear?.year ?? '—',
        sub: data.mostProductiveYear ? `${data.mostProductiveYear.count} films` : undefined,
      },
      {
        label: 'TOP ERA',
        value: data.topDecade?.decade ?? '—',
        sub: data.topDecade ? `${data.topDecade.percentage.toFixed(0)}%` : undefined,
      },
    ],
    barsTitle: 'DECADE DISTRIBUTION',
    bars: topDecades.map((d, idx) => ({
      label: d.decade,
      value: d.count,
      maxValue: maxCount,
      displayValue: `${d.count} · ${d.percentage.toFixed(0)}%`,
      accent: idx === 0,
    })),
    dnaBarsTitle: 'CINEPHILE DNA (5-AXIS)',
    dnaBars: data.dna.map((axis, idx) => ({
      label: axis.label,
      value: axis.score,
      maxValue: 100,
      displayValue: `${axis.score}/100`,
      accent: idx === 0,
    })),
    footnote: data.mostProductiveMonth
      ? `PEAK MONTH ${data.mostProductiveMonth.month} (${data.mostProductiveMonth.count})`
      : 'STATGRAPH STUDIO',
  };
}

function buildGitHubPoster(data: GitHubAnalysisResult): PosterPayload {
  const maxLang = Math.max(1, ...data.languages.map((l) => l.count));
  return {
    module: 'github',
    eyebrow: 'GITHUB // DEVELOPER MONOGRAPH',
    title: data.displayName,
    subtitle: `@${data.username} · since ${data.joinedYear}`,
    periodLabel: `${data.accountAgeYears}Y ACTIVE`,
    heroLabel: 'TOTAL STARS',
    heroValue: String(data.totalStars),
    heroMeta: `${data.publicRepos} REPOS`,
    metrics: [
      { label: 'REPOS', value: String(data.publicRepos) },
      { label: 'FOLLOWERS', value: String(data.followers) },
      { label: 'FORKS', value: String(data.totalForks) },
    ],
    barsTitle: 'TOP LANGUAGES',
    bars: data.languages.map((l, idx) => ({
      label: l.language,
      value: l.count,
      maxValue: maxLang,
      displayValue: `${l.count} · ${l.percentage.toFixed(0)}%`,
      accent: idx === 0,
    })),
    dnaBarsTitle: 'DEVELOPER DNA (5-AXIS)',
    dnaBars: data.dna.map((axis, idx) => ({
      label: axis.label,
      value: axis.score,
      maxValue: 100,
      displayValue: `${axis.score}/100`,
      accent: idx === 0,
    })),
    footnote: `GITHUB.COM/${data.username.toUpperCase()}`,
  };
}

function buildLichessPoster(data: LichessAnalysisResult): PosterPayload {
  const maxG = Math.max(1, ...data.perfs.map((p) => p.games));
  const peak = [...data.perfs].sort((a, b) => b.rating - a.rating)[0];
  return {
    module: 'lichess',
    eyebrow: 'LICHESS.ORG // ARCHIVE REPORT',
    title: data.username,
    subtitle: `${data.totalGames.toLocaleString()} games · ${data.playTimeHours}h played`,
    periodLabel: `SINCE ${data.createdAtYear}`,
    heroLabel: peak ? `PEAK (${peak.mode.toUpperCase()})` : 'WIN RATE',
    heroValue: peak ? String(peak.rating) : `${data.winRate.toFixed(1)}%`,
    heroMeta: `${data.winRate.toFixed(1)}% WIN`,
    metrics: [
      { label: 'PUZZLE', value: data.puzzleRating ? String(data.puzzleRating) : '—' },
      { label: 'HOURS', value: `${data.playTimeHours}h` },
      { label: 'GAMES', value: String(data.totalGames) },
    ],
    barsTitle: 'MODE RATINGS',
    bars: data.perfs.map((p, idx) => ({
      label: p.mode,
      value: p.games,
      maxValue: maxG,
      displayValue: `${p.rating} Elo`,
      accent: idx === 0,
    })),
    dnaBarsTitle: 'LICHESS DNA (5-AXIS)',
    dnaBars: data.dna.map((a, idx) => ({
      label: a.label,
      value: a.score,
      maxValue: 100,
      displayValue: `${a.score}/100`,
      accent: idx === 0,
    })),
    footnote: `LICHESS.ORG/@/${data.username.toUpperCase()}`,
  };
}

function buildGoodreadsPoster(data: GoodreadsAnalysisResult): PosterPayload {
  const maxA = Math.max(1, ...data.topAuthors.map((a) => a.count));
  return {
    module: 'goodreads',
    eyebrow: 'GOODREADS // READING MONOGRAPH',
    title: data.isDemo ? 'Kitaplık Arşivi' : 'Reading Profile',
    subtitle: `${data.totalBooksRead} books · ${data.totalPages.toLocaleString()} pages`,
    periodLabel: data.topYear?.year ?? 'LIBRARY',
    heroLabel: 'AVERAGE RATING',
    heroValue: data.averageRating !== null ? data.averageRating.toFixed(2) : '—',
    heroMeta: `${data.fiveStarCount} × 5★`,
    metrics: [
      { label: 'BOOKS', value: String(data.totalBooksRead) },
      { label: 'PAGES', value: data.totalPages.toLocaleString() },
      { label: 'AVG PG', value: data.avgPages ? String(data.avgPages) : '—' },
    ],
    barsTitle: 'TOP AUTHORS',
    bars: data.topAuthors.map((a, idx) => ({
      label: a.author,
      value: a.count,
      maxValue: maxA,
      displayValue: `${a.count} books`,
      accent: idx === 0,
    })),
    dnaBarsTitle: 'READING DNA (5-AXIS)',
    dnaBars: data.dna.map((a, idx) => ({
      label: a.label,
      value: a.score,
      maxValue: 100,
      displayValue: `${a.score}/100`,
      accent: idx === 0,
    })),
    footnote: 'STATGRAPH STUDIO',
  };
}

function buildPassportPoster(s: PassportSynthesis): PosterPayload {
  return {
    module: 'passport',
    eyebrow: 'STATGRAPH // DIGITAL PASSPORT',
    title: s.personaTitle,
    subtitle: `${s.connectedCount}/5 platforms synthesized`,
    periodLabel: 'UNIFIED ID',
    heroLabel: 'COMPOSITE INDEX',
    heroValue: String(s.overallIndex),
    heroMeta: `${s.connectedCount}/5 SYNCED`,
    metrics: s.axes.slice(0, 3).map((a) => ({
      label: a.label.toUpperCase(),
      value: `${a.score}`,
      sub: a.detail,
    })),
    barsTitle: '5-AXIS MIND RADAR',
    bars: s.axes.map((a, idx) => ({
      label: a.label,
      value: a.score,
      maxValue: 100,
      displayValue: `${a.score}/100`,
      accent: idx === 0,
    })),
    footnote: 'CROSS-PLATFORM DIGITAL IDENTITY',
  };
}

function buildSpotifyPoster(data: SpotifyAnalysisResult): PosterPayload {
  const maxM = Math.max(1, ...data.topArtists.map((a) => a.minutes));
  return {
    module: 'spotify',
    eyebrow: 'SPOTIFY // SONIC MONOGRAPH',
    title: data.persona,
    subtitle: `${data.totalHours}h · ${data.totalStreams.toLocaleString()} streams`,
    periodLabel: `${data.uniqueArtists} ARTISTS`,
    heroLabel: 'TOTAL HOURS',
    heroValue: `${data.totalHours}h`,
    heroMeta: `${data.uniqueTracks} TRACKS`,
    metrics: [
      { label: 'STREAMS', value: String(data.totalStreams) },
      { label: 'ARTISTS', value: String(data.uniqueArtists) },
      { label: 'AVG LEN', value: `${data.avgTrackMinutes}m` },
    ],
    barsTitle: 'TOP ARTISTS',
    bars: data.topArtists.map((a, idx) => ({
      label: a.name,
      value: a.minutes,
      maxValue: maxM,
      displayValue: `${a.minutes}m`,
      accent: idx === 0,
    })),
    dnaBarsTitle: 'MUSIC DNA (5-AXIS)',
    dnaBars: data.dna.map((a, idx) => ({
      label: a.label,
      value: a.score,
      maxValue: 100,
      displayValue: `${a.score}/100`,
      accent: idx === 0,
    })),
    footnote: 'STATGRAPH STUDIO',
  };
}

export default function App() {
  const initial = useMemo(() => readInitialUrlParams(), []);
  const [showSplash, setShowSplash] = useState(!initial.user);
  const [lang, setLang] = useState<Lang>('en');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [isPro, setIsPro] = useState<boolean>(() => isProUnlocked());
  const [mobileView, setMobileView] = useState<'report' | 'poster'>('report');
  const [activeModule, setActiveModule] = useState<ModuleId>(initial.module);
  const [mousePos, setMousePos] = useState({ x: -600, y: -600 });

  useEffect(() => {
    function onMove(e: MouseEvent) {
      setMousePos({ x: e.clientX, y: e.clientY });
    }
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  const [chessData, setChessData] = useState<ChessAnalysisResult | null>(null);
  const [lichessData, setLichessData] = useState<LichessAnalysisResult | null>(null);
  const [letterboxdData, setLetterboxdData] =
    useState<LetterboxdAnalysisResult | null>(null);
  const [goodreadsData, setGoodreadsData] = useState<GoodreadsAnalysisResult | null>(null);
  const [spotifyData, setSpotifyData] = useState<SpotifyAnalysisResult | null>(null);
  const [githubData, setGithubData] = useState<GitHubAnalysisResult | null>(null);

  const t = COPY[lang];

  const passportSynthesis = useMemo(
    () =>
      computePassportSynthesis(
        chessData,
        lichessData,
        letterboxdData,
        goodreadsData,
        githubData,
        lang
      ),
    [chessData, lichessData, letterboxdData, goodreadsData, githubData, lang]
  );

  const posterPayload = useMemo<PosterPayload | null>(() => {
    if (activeModule === 'passport') return buildPassportPoster(passportSynthesis);
    if (activeModule === 'chess') return chessData ? buildChessPoster(chessData) : null;
    if (activeModule === 'lichess') return lichessData ? buildLichessPoster(lichessData) : null;
    if (activeModule === 'letterboxd') return letterboxdData ? buildLetterboxdPoster(letterboxdData) : null;
    if (activeModule === 'goodreads') return goodreadsData ? buildGoodreadsPoster(goodreadsData) : null;
    if (activeModule === 'spotify') return spotifyData ? buildSpotifyPoster(spotifyData) : null;
    return githubData ? buildGitHubPoster(githubData) : null;
  }, [activeModule, passportSynthesis, chessData, lichessData, letterboxdData, goodreadsData, spotifyData, githubData]);

  return (
    <div className="relative min-h-screen overflow-x-clip text-zinc-100">
      {/* Interactive Global Mouse Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 hidden transition-opacity duration-300 md:block"
        style={{
          background: `radial-gradient(520px circle at ${mousePos.x}px ${mousePos.y}px, rgba(255, 255, 255, 0.045), transparent 65%)`,
        }}
      />
      {showSplash && (
        <SplashScreen lang={lang} onFinish={() => setShowSplash(false)} />
      )}

      <SideDrawer
        open={drawerOpen}
        lang={lang}
        onClose={() => setDrawerOpen(false)}
      />

      <CommandPalette
        open={paletteOpen}
        lang={lang}
        onClose={() => setPaletteOpen(false)}
        onSelectModule={setActiveModule}
        onToggleLang={() => setLang((prev) => (prev === 'tr' ? 'en' : 'tr'))}
        onOpenDrawer={() => setDrawerOpen(true)}
      />

      <ProModal
        open={proModalOpen}
        lang={lang}
        isPro={isPro}
        onClose={() => setProModalOpen(false)}
        onUnlocked={() => setIsPro(true)}
      />

      <WrappedModal
        open={wrappedOpen}
        lang={lang}
        onClose={() => setWrappedOpen(false)}
        synthesis={passportSynthesis}
        chess={chessData}
        letterboxd={letterboxdData}
        spotify={spotifyData}
      />

      <Header
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'tr' ? 'en' : 'tr'))}
        onOpenDrawer={() => setDrawerOpen(true)}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenWrapped={() => {
          if (!isPro) {
            setProModalOpen(true);
            return;
          }
          setWrappedOpen(true);
        }}
        isPro={isPro}
        onOpenPro={() => setProModalOpen(true)}
        mobileView={mobileView}
        onSelectMobileView={setMobileView}
      />

      <main className="mx-auto max-w-[1380px] px-4 py-6 pb-24 sm:px-8 md:pb-12 lg:py-12">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <div
            key={`${activeModule}-${mobileView}`}
            className={`animate-view-enter lg:col-span-7 xl:col-span-8 ${
              mobileView === 'poster' ? 'hidden lg:block' : 'block'
            }`}
          >
            {activeModule === 'chess' ? (
              <ChessView
                data={chessData}
                onResult={setChessData}
                lang={lang}
                initialUsername={initial.module === 'chess' ? initial.user : undefined}
                isPro={isPro}
                onRequirePro={() => setProModalOpen(true)}
              />
            ) : activeModule === 'lichess' ? (
              <LichessView
                data={lichessData}
                onResult={setLichessData}
                lang={lang}
                initialUsername={initial.module === 'lichess' ? initial.user : undefined}
              />
            ) : activeModule === 'letterboxd' ? (
              <LetterboxdView
                data={letterboxdData}
                onResult={setLetterboxdData}
                lang={lang}
                initialUsername={initial.module === 'letterboxd' ? initial.user : undefined}
              />
            ) : activeModule === 'goodreads' ? (
              <GoodreadsView
                data={goodreadsData}
                onResult={setGoodreadsData}
                lang={lang}
              />
            ) : activeModule === 'spotify' ? (
              <SpotifyView
                data={spotifyData}
                onResult={setSpotifyData}
                lang={lang}
              />
            ) : activeModule === 'passport' ? (
              <PassportView
                synthesis={passportSynthesis}
                connected={{
                  chess: Boolean(chessData),
                  lichess: Boolean(lichessData),
                  letterboxd: Boolean(letterboxdData),
                  goodreads: Boolean(goodreadsData),
                  spotify: Boolean(spotifyData),
                  github: Boolean(githubData),
                }}
                lang={lang}
                onJumpModule={setActiveModule}
                onLoadAllDemo={() => {
                  if (!letterboxdData) setLetterboxdData(getDemoLetterboxdAnalysis());
                  if (!goodreadsData) setGoodreadsData(getDemoGoodreadsAnalysis());
                }}
              />
            ) : (
              <GitHubView
                data={githubData}
                onResult={setGithubData}
                lang={lang}
                initialUsername={initial.module === 'github' ? initial.user : undefined}
              />
            )}
          </div>

          <div
            className={`lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4 ${
              mobileView === 'poster' ? 'animate-view-enter block' : 'hidden lg:block'
            }`}
          >
            <PosterStudio
              payload={posterPayload}
              lang={lang}
              isPro={isPro}
              onRequirePro={() => setProModalOpen(true)}
            />
          </div>
        </div>
      </main>

      <footer className="mt-8 border-t border-white/[0.06] pb-24 md:mt-16 md:pb-0">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-5 py-6 text-[12px] text-zinc-500 sm:px-8">
          <span>{t.footerLeft}</span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-zinc-500">{t.footerFollow}</span>
            <a
              href="https://instagram.com/amhetcna"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
            >
              <Instagram className="h-3.5 w-3.5" strokeWidth={1.6} />
              <strong className="font-mono text-zinc-100">@amhetcna</strong>
            </a>
            <a
              href="https://github.com/amhetcnaa"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
            >
              <Github className="h-3.5 w-3.5" strokeWidth={1.6} />
              <strong className="font-mono text-zinc-100">@amhetcnaa</strong>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
