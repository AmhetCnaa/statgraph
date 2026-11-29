import type {
  LichessAnalysisResult,
  LichessColorStat,
  LichessDnaAxis,
  LichessOpeningStat,
  LichessPerfStat,
  LichessRecentGame,
} from './types';

interface LichessRawPerf {
  games?: number;
  rating?: number;
  prog?: number;
}

interface LichessRawUser {
  id: string;
  username: string;
  title?: string;
  createdAt?: number;
  playTime?: { total?: number };
  count?: {
    all?: number;
    win?: number;
    loss?: number;
    draw?: number;
  };
  perfs?: {
    bullet?: LichessRawPerf;
    blitz?: LichessRawPerf;
    rapid?: LichessRawPerf;
    classical?: LichessRawPerf;
    puzzle?: LichessRawPerf;
  };
}

interface LichessRawPlayerAnalysis {
  inaccuracy?: number;
  mistake?: number;
  blunder?: number;
  acpl?: number;
}

interface LichessRawGame {
  speed?: string;
  status?: string;
  createdAt?: number;
  winner?: 'white' | 'black';
  moves?: string;
  opening?: { eco?: string; name?: string };
  players?: {
    white?: { user?: { name?: string }; rating?: number; analysis?: LichessRawPlayerAnalysis };
    black?: { user?: { name?: string }; rating?: number; analysis?: LichessRawPlayerAnalysis };
  };
}

function clamp(n: number): number {
  return Math.max(5, Math.min(100, Math.round(n)));
}

export async function analyzeLichessPlayer(rawUsername: string): Promise<LichessAnalysisResult> {
  const username = rawUsername.trim();
  if (!username || !/^[a-zA-Z0-9_-]{2,32}$/.test(username)) {
    throw new Error('Geçerli bir Lichess kullanıcı adı girin.');
  }

  const [userRes, gamesRes] = await Promise.all([
    fetch(`https://lichess.org/api/user/${encodeURIComponent(username)}`, {
      headers: { Accept: 'application/json' },
    }),
    fetch(
      `https://lichess.org/api/games/user/${encodeURIComponent(username)}?max=120&opening=true&evals=true`,
      { headers: { Accept: 'application/x-ndjson' } }
    ).catch(() => null),
  ]);

  if (userRes.status === 404) {
    throw new Error('Lichess kullanıcısı bulunamadı.');
  }
  if (!userRes.ok) {
    throw new Error(`Lichess API hatası (HTTP ${userRes.status}).`);
  }

  const u = (await userRes.json()) as LichessRawUser;
  const totalGames = u.count?.all ?? 0;
  const wins = u.count?.win ?? 0;
  const draws = u.count?.draw ?? 0;
  const losses = u.count?.loss ?? 0;
  const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 1000) / 10 : 0;
  const playTimeHours = Math.round((u.playTime?.total ?? 0) / 3600);
  const createdAtYear = u.createdAt ? new Date(u.createdAt).getFullYear() : new Date().getFullYear();

  const perfs: LichessPerfStat[] = [];
  const entries: [string, LichessRawPerf | undefined][] = [
    ['Bullet', u.perfs?.bullet],
    ['Blitz', u.perfs?.blitz],
    ['Rapid', u.perfs?.rapid],
    ['Classical', u.perfs?.classical],
  ];
  for (const [mode, p] of entries) {
    if (p && (p.games ?? 0) > 0 && p.rating) {
      perfs.push({ mode, rating: p.rating, games: p.games ?? 0, prog: p.prog ?? 0 });
    }
  }

  // Parse recent NDJSON games
  const recentRawGames: LichessRawGame[] = [];
  if (gamesRes && gamesRes.ok) {
    const ndjson = await gamesRes.text();
    for (const line of ndjson.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        recentRawGames.push(JSON.parse(trimmed) as LichessRawGame);
      } catch {
        // skip malformed line
      }
    }
  }

  const lowerUser = u.username.toLowerCase();
  const sevenDaysAgoMs = Date.now() - 7 * 24 * 3600 * 1000;

  let weeklyGames = 0;
  let weeklyWins = 0;
  let weeklyLosses = 0;
  let curStreak = 0;
  let longestWinStreak = 0;
  let bestWin: { opponent: string; rating: number } | null = null;
  let movesSum = 0;
  let movesCount = 0;
  let analyzedGames = 0;
  let inaccuracies = 0;
  let mistakes = 0;
  let blunders = 0;
  let acplSum = 0;
  let acplCount = 0;

  const white: LichessColorStat = { label: 'Beyaz', games: 0, wins: 0, draws: 0, losses: 0, winRate: 0 };
  const black: LichessColorStat = { label: 'Siyah', games: 0, wins: 0, draws: 0, losses: 0, winRate: 0 };
  const winStatusCounts = { mate: 0, resign: 0, outoftime: 0, other: 0 };
  const openingMap = new Map<string, { eco: string; name: string; games: number; wins: number; draws: number; losses: number }>();
  const recentGames: LichessRecentGame[] = [];

  // Process oldest-to-newest for streak
  const chronological = [...recentRawGames].reverse();
  for (const g of chronological) {
    const wName = g.players?.white?.user?.name?.toLowerCase() ?? '';
    const bName = g.players?.black?.user?.name?.toLowerCase() ?? '';
    const isWhite = wName === lowerUser;
    const isBlack = bName === lowerUser;
    if (!isWhite && !isBlack) continue;

    const oppName = isWhite
      ? g.players?.black?.user?.name ?? 'Anon'
      : g.players?.white?.user?.name ?? 'Anon';
    const oppRating = isWhite
      ? g.players?.black?.rating ?? 0
      : g.players?.white?.rating ?? 0;

    const myColor = isWhite ? 'white' : 'black';
    const myAnalysis = isWhite ? g.players?.white?.analysis : g.players?.black?.analysis;
    if (myAnalysis) {
      analyzedGames += 1;
      inaccuracies += myAnalysis.inaccuracy ?? 0;
      mistakes += myAnalysis.mistake ?? 0;
      blunders += myAnalysis.blunder ?? 0;
      if (typeof myAnalysis.acpl === 'number') {
        acplSum += myAnalysis.acpl;
        acplCount += 1;
      }
    }
    const outcome: 'win' | 'draw' | 'loss' = !g.winner
      ? 'draw'
      : g.winner === myColor
        ? 'win'
        : 'loss';

    const bucket = isWhite ? white : black;
    bucket.games += 1;
    if (outcome === 'win') {
      bucket.wins += 1;
      curStreak += 1;
      if (curStreak > longestWinStreak) longestWinStreak = curStreak;
      if (oppRating > 0 && (!bestWin || oppRating > bestWin.rating)) {
        bestWin = { opponent: oppName, rating: oppRating };
      }
      if (g.status === 'mate') winStatusCounts.mate += 1;
      else if (g.status === 'resign') winStatusCounts.resign += 1;
      else if (g.status === 'outoftime') winStatusCounts.outoftime += 1;
      else winStatusCounts.other += 1;
    } else if (outcome === 'draw') {
      bucket.draws += 1;
      curStreak = 0;
    } else {
      bucket.losses += 1;
      curStreak = 0;
    }

    if (g.createdAt && g.createdAt >= sevenDaysAgoMs) {
      weeklyGames += 1;
      if (outcome === 'win') weeklyWins += 1;
      else if (outcome === 'loss') weeklyLosses += 1;
    }

    const moveCount = g.moves ? Math.ceil(g.moves.trim().split(/\s+/).length / 2) : 0;
    if (moveCount > 0) {
      movesSum += moveCount;
      movesCount += 1;
    }

    if (g.opening?.name) {
      const shortName = g.opening.name.split(':')[0].trim();
      const op = openingMap.get(shortName) ?? {
        eco: g.opening.eco ?? '—',
        name: shortName,
        games: 0,
        wins: 0,
        draws: 0,
        losses: 0,
      };
      op.games += 1;
      if (outcome === 'win') op.wins += 1;
      else if (outcome === 'draw') op.draws += 1;
      else op.losses += 1;
      openingMap.set(shortName, op);
    }

    recentGames.push({
      opponent: oppName,
      opponentRating: oppRating,
      color: myColor,
      outcome,
      status: g.status ?? '—',
      speed: (g.speed ?? '—').toUpperCase(),
      moves: moveCount,
    });
  }

  white.winRate = white.games > 0 ? Math.round((white.wins / white.games) * 1000) / 10 : 0;
  black.winRate = black.games > 0 ? Math.round((black.wins / black.games) * 1000) / 10 : 0;

  const allOpenings: LichessOpeningStat[] = Array.from(openingMap.values()).map((o) => ({
    ...o,
    winRate: o.games > 0 ? Math.round((o.wins / o.games) * 1000) / 10 : 0,
    lossRate: o.games > 0 ? Math.round((o.losses / o.games) * 1000) / 10 : 0,
  }));
  const qualified = allOpenings.filter((o) => o.games >= 2).length >= 3
    ? allOpenings.filter((o) => o.games >= 2)
    : allOpenings;

  const bestOpenings = [...qualified]
    .sort((a, b) => b.winRate - a.winRate || b.wins - a.wins)
    .slice(0, 3);
  const worstOpenings = [...qualified]
    .filter((o) => o.losses > 0)
    .sort((a, b) => b.lossRate - a.lossRate || b.losses - a.losses)
    .slice(0, 3);

  const puzzleRating = u.perfs?.puzzle?.rating ?? null;
  const puzzleGames = u.perfs?.puzzle?.games ?? 0;
  const peakRating = Math.max(0, ...perfs.map((p) => p.rating));
  const avgProg = perfs.length > 0 ? perfs.reduce((s, p) => s + p.prog, 0) / perfs.length : 0;

  const dna: LichessDnaAxis[] = [
    {
      label: 'Reyting Gücü',
      score: clamp((peakRating / 2600) * 100),
      detail: peakRating > 0 ? `${peakRating} Elo` : '—',
    },
    {
      label: 'Kazanma Verimi',
      score: clamp(winRate * 1.4),
      detail: `%${winRate.toFixed(1)}G`,
    },
    {
      label: 'Taktik (Puzzle)',
      score: clamp(puzzleRating ? (puzzleRating / 2800) * 100 : 20),
      detail: puzzleRating ? `${puzzleRating} Elo` : 'Puzzle yok',
    },
    {
      label: 'Form İvmesi',
      score: clamp(50 + avgProg * 1.2),
      detail: avgProg >= 0 ? `+${Math.round(avgProg)} trend` : `${Math.round(avgProg)} trend`,
    },
    {
      label: 'Tecrübe',
      score: clamp(Math.log10(totalGames + 1) * 24),
      detail: `${totalGames.toLocaleString()} oyun`,
    },
  ];

  return {
    username: u.username,
    title: u.title,
    createdAtYear,
    totalGames,
    wins,
    draws,
    losses,
    winRate,
    playTimeHours,
    puzzleRating,
    puzzleGames,
    perfs,
    dna,
    analyzedRecentCount: recentGames.length,
    weeklyGames,
    weeklyWins,
    weeklyLosses,
    weeklyWinRate: weeklyGames > 0 ? Math.round((weeklyWins / weeklyGames) * 1000) / 10 : 0,
    longestWinStreak,
    bestWin,
    avgMoves: movesCount > 0 ? Math.round(movesSum / movesCount) : null,
    colorStats: { white, black },
    winStatusCounts,
    bestOpenings,
    worstOpenings,
    recentGames: recentGames.slice(-8).reverse(),
    moveQuality: {
      analyzedGames,
      inaccuracies,
      mistakes,
      blunders,
      avgAcpl: acplCount > 0 ? Math.round(acplSum / acplCount) : null,
    },
  };
}
