import type {
  BestWinRecord,
  CastlingStats,
  ChessAnalysisResult,
  ChessDnaAxis,
  ChessModeStat,
  ChessRecords,
  ColorPerformance,
  DayOfWeekStat,
  EloPoint,
  FirstMoveStat,
  GameLengthBucket,
  MonthlyBreakdownStat,
  OpeningStat,
  OutcomeAnatomyItem,
  PgnCombatStats,
  RatingBracketStat,
  RecentGameRow,
  RivalStat,
  TiltAnalysis,
  TimeClassMixStat,
  TimeOfDayStat,
} from './types';

interface ChessComProfile {
  username: string;
  name?: string;
  avatar?: string;
  title?: string;
  country?: string;
  joined?: number;
}

interface ChessComStatBlock {
  last?: { rating?: number };
  best?: { rating?: number };
  record?: { win?: number; loss?: number; draw?: number };
}

interface ChessComStats {
  chess_bullet?: ChessComStatBlock;
  chess_blitz?: ChessComStatBlock;
  chess_rapid?: ChessComStatBlock;
}

interface ChessComGameSide {
  username: string;
  rating: number;
  result: string;
}

interface ChessComGame {
  white: ChessComGameSide;
  black: ChessComGameSide;
  pgn?: string;
  time_class?: string;
  end_time?: number;
  accuracies?: {
    white?: number;
    black?: number;
  };
}

const API_BASE = 'https://api.chess.com/pub/player';

const DRAW_RESULTS = new Set([
  'agreed',
  'repetition',
  'stalemate',
  'insufficient',
  '50move',
  'timevsinsufficient',
]);

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });

  if (res.status === 404) {
    throw new Error('Kullanıcı bulunamadı. Chess.com kullanıcı adını kontrol edip tekrar deneyin.');
  }
  if (res.status === 429) {
    throw new Error('Chess.com API hız sınırına ulaşıldı. Birkaç saniye bekleyip tekrar deneyin.');
  }
  if (!res.ok) {
    throw new Error(`Chess.com API hatası (HTTP ${res.status}). Lütfen daha sonra tekrar deneyin.`);
  }
  return (await res.json()) as T;
}

function parsePgnHeader(pgn: string | undefined, key: string): string | null {
  if (!pgn) return null;
  const regex = new RegExp(`\\[${key}\\s+"([^"]+)"\\]`);
  const match = pgn.match(regex);
  return match ? match[1] : null;
}

function countPgnMoves(pgn: string | undefined): number | null {
  if (!pgn) return null;
  const matches = pgn.match(/\b(\d+)\.\s/g);
  if (!matches || matches.length === 0) return null;
  const last = matches[matches.length - 1];
  const num = Number.parseInt(last, 10);
  return Number.isFinite(num) && num > 0 && num < 400 ? num : null;
}

function extractWhiteFirstMove(pgn: string | undefined): string | null {
  if (!pgn) return null;
  const match = pgn.match(/\b1\.\s+([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8]|O-O(?:-O)?)/);
  return match ? `1. ${match[1]}` : null;
}

function extractBlackFirstMove(pgn: string | undefined): string | null {
  if (!pgn) return null;
  const match = pgn.match(/\b1\.\.\.\s+([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8])/);
  if (match) return `1... ${match[1]}`;
  const inline = pgn.match(/\b1\.\s+\S+\s+([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8])/);
  return inline ? `1... ${inline[1]}` : null;
}

function detectCastling(pgn: string | undefined): 'kingside' | 'queenside' | 'none' {
  if (!pgn) return 'none';
  if (/\bO-O-O\b/.test(pgn)) return 'queenside';
  if (/\bO-O\b/.test(pgn)) return 'kingside';
  return 'none';
}

function hasPromotion(pgn: string | undefined): boolean {
  if (!pgn) return false;
  return /=[QRBN]/.test(pgn);
}

function stripPgnHeadersAndComments(pgn: string | undefined): string {
  if (!pgn) return '';
  return pgn
    .replace(/^\[.*?\]\s*$/gm, '')
    .replace(/\{[^}]*\}/g, '');
}

function clampScore(val: number): number {
  return Math.max(5, Math.min(100, Math.round(val)));
}

function formatOpeningName(pgn: string | undefined): { eco: string; name: string } | null {
  if (!pgn) return null;
  const eco = parsePgnHeader(pgn, 'ECO') ?? '—';
  const ecoUrl = parsePgnHeader(pgn, 'ECOUrl');
  const openingHeader = parsePgnHeader(pgn, 'Opening');

  let rawName = openingHeader ?? '';
  if (!rawName && ecoUrl) {
    const slug = ecoUrl.split('/openings/')[1] ?? ecoUrl.split('/').pop() ?? '';
    rawName = decodeURIComponent(slug)
      .replace(/[-_]+/g, ' ')
      .replace(/\s+\d+\..*$/, '')
      .trim();
  }

  if (!rawName) return null;

  const cleaned = rawName
    .split(':')[0]
    .replace(/\b(Variation|Defense|Attack|Gambit|Opening|System|Game)\b.*$/i, (m) => m.split(' ')[0])
    .trim();

  const finalName = cleaned.length >= 4 ? cleaned : rawName.slice(0, 38);
  return { eco, name: finalName };
}

function classifyTermination(loserResult: string): 'checkmate' | 'timeout' | 'resigned' | 'other' {
  if (loserResult === 'checkmated') return 'checkmate';
  if (loserResult === 'timeout') return 'timeout';
  if (loserResult === 'resigned' || loserResult === 'abandoned') return 'resigned';
  return 'other';
}

function buildAnatomy(counts: Record<'checkmate' | 'timeout' | 'resigned' | 'other', number>): OutcomeAnatomyItem[] {
  const total = counts.checkmate + counts.timeout + counts.resigned + counts.other;
  const toPct = (n: number) => (total > 0 ? Math.round((n / total) * 1000) / 10 : 0);

  return [
    { key: 'checkmate', label: 'Mat', count: counts.checkmate, percentage: toPct(counts.checkmate) },
    { key: 'resigned', label: 'Terk', count: counts.resigned, percentage: toPct(counts.resigned) },
    { key: 'timeout', label: 'Süre Bitimi', count: counts.timeout, percentage: toPct(counts.timeout) },
    { key: 'other', label: 'Diğer', count: counts.other, percentage: toPct(counts.other) },
  ];
}

function extractModeStat(mode: 'Bullet' | 'Blitz' | 'Rapid', block?: ChessComStatBlock): ChessModeStat {
  const wins = block?.record?.win ?? 0;
  const losses = block?.record?.loss ?? 0;
  const draws = block?.record?.draw ?? 0;
  const total = wins + losses + draws;
  return {
    mode,
    current: block?.last?.rating ?? null,
    best: block?.best?.rating ?? null,
    wins,
    losses,
    draws,
    winRate: total > 0 ? Math.round((wins / total) * 1000) / 10 : 0,
  };
}

function formatArchiveMonth(url: string): string {
  const parts = url.split('/');
  const month = parts.pop() ?? '';
  const year = parts.pop() ?? '';
  return `${year}.${month}`;
}

function formatShortDate(unixSeconds?: number): string {
  if (!unixSeconds) return '';
  const d = new Date(unixSeconds * 1000);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function downsamplePoints(points: EloPoint[], maxCount: number): EloPoint[] {
  if (points.length <= maxCount) return points;
  const result: EloPoint[] = [];
  const step = (points.length - 1) / (maxCount - 1);
  for (let i = 0; i < maxCount; i++) {
    result.push(points[Math.round(i * step)]);
  }
  return result;
}

export async function analyzeChessPlayer(
  rawUsername: string,
  onProgress?: (stage: string) => void
): Promise<ChessAnalysisResult> {
  const username = rawUsername.trim().toLowerCase();
  if (!username || !/^[a-z0-9_-]{2,32}$/i.test(username)) {
    throw new Error('Geçerli bir Chess.com kullanıcı adı girin.');
  }

  onProgress?.('Profil ve reyting verileri alınıyor…');
  const [profile, stats, archivesRes] = await Promise.all([
    fetchJson<ChessComProfile>(`${API_BASE}/${encodeURIComponent(username)}`),
    fetchJson<ChessComStats>(`${API_BASE}/${encodeURIComponent(username)}/stats`),
    fetchJson<{ archives: string[] }>(`${API_BASE}/${encodeURIComponent(username)}/games/archives`),
  ]);

  const recentArchives = (archivesRes.archives ?? []).slice(-3);
  onProgress?.(`Son ${recentArchives.length} aylık oyun arşivi çözümleniyor…`);

  const archivePayloads = await Promise.all(
    recentArchives.map((url) =>
      fetchJson<{ games?: ChessComGame[] }>(url).catch(() => ({ games: [] as ChessComGame[] }))
    )
  );

  const games = archivePayloads
    .flatMap((p) => p.games ?? [])
    .sort((a, b) => (a.end_time ?? 0) - (b.end_time ?? 0));

  const winCounts = { checkmate: 0, timeout: 0, resigned: 0, other: 0 };
  const lossCounts = { checkmate: 0, timeout: 0, resigned: 0, other: 0 };

  const white: ColorPerformance = {
    color: 'white',
    label: 'Beyaz',
    games: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    winRate: 0,
    avgOpponentRating: null,
  };

  const black: ColorPerformance = {
    color: 'black',
    label: 'Siyah',
    games: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    winRate: 0,
    avgOpponentRating: null,
  };

  let whiteOppSum = 0;
  let blackOppSum = 0;
  let totalOppSum = 0;
  let totalMovesSum = 0;
  let totalMovesCount = 0;
  let accuracySum = 0;
  let reviewedGamesCount = 0;

  let currentWinStreak = 0;
  let longestWinStreak = 0;
  let currentLossStreak = 0;
  let longestLossStreak = 0;
  let bestWin: BestWinRecord | null = null;

  const eloByTimeClass = new Map<string, EloPoint[]>();

  const timeSlots = [
    { slot: 'Sabah', hours: '06–12', games: 0, wins: 0 },
    { slot: 'Öğle', hours: '12–18', games: 0, wins: 0 },
    { slot: 'Akşam', hours: '18–00', games: 0, wins: 0 },
    { slot: 'Gece', hours: '00–06', games: 0, wins: 0 },
  ];

  // Mon..Sun order
  const dayNames = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const dayBuckets = dayNames.map((day) => ({ day, games: 0, wins: 0 }));

  const bracketBuckets = [
    { label: 'Daha Düşük', sub: '-50+ Elo', games: 0, wins: 0, draws: 0, losses: 0 },
    { label: 'Eşit Seviye', sub: '±50 Elo', games: 0, wins: 0, draws: 0, losses: 0 },
    { label: 'Daha Yüksek', sub: '+50+ Elo', games: 0, wins: 0, draws: 0, losses: 0 },
  ];

  const lengthBuckets = [
    { label: 'Kısa Oyunlar', range: '<20 hamle', games: 0, wins: 0 },
    { label: 'Oyun Ortası', range: '20–40 hamle', games: 0, wins: 0 },
    { label: 'Oyun Sonu', range: '40+ hamle', games: 0, wins: 0 },
  ];

  const rivalMap = new Map<string, RivalStat>();
  const firstMoveMap = new Map<string, { games: number; wins: number }>();
  const blackMoveMap = new Map<string, { games: number; wins: number }>();
  const monthMap = new Map<string, { games: number; wins: number; draws: number; losses: number }>();
  const tcMixMap = new Map<string, { games: number; wins: number }>();
  const recentGamesAll: RecentGameRow[] = [];
  const recentPgnsAll: { pgn: string; color: 'white' | 'black' }[] = [];

  let castlingKingside = 0;
  let castlingQueenside = 0;
  let castlingNone = 0;
  let promotionsCount = 0;
  let fastestMate: { moves: number; opponent: string } | null = null;
  let longestGame: { moves: number; opponent: string; outcome: 'win' | 'draw' | 'loss' } | null = null;
  let peakAccuracy: { accuracy: number; opponent: string } | null = null;
  let biggestUpset: { diff: number; opponent: string; opponentRating: number } | null = null;
  let worstUpset: { diff: number; opponent: string; opponentRating: number } | null = null;

  let capturesSum = 0;
  let checksSum = 0;
  let pgnCombatCount = 0;
  let whiteMovesSum = 0;
  let whiteMovesCount = 0;
  let blackMovesSum = 0;
  let blackMovesCount = 0;

  let prevOutcome: 'win' | 'draw' | 'loss' | null = null;
  let afterWinGames = 0;
  let afterWinWins = 0;
  let afterLossGames = 0;
  let afterLossWins = 0;

  const openingMap = new Map<
    string,
    { eco: string; name: string; games: number; wins: number; draws: number; losses: number }
  >();

  let overallWins = 0;
  let overallDraws = 0;
  let overallLosses = 0;

  for (const game of games) {
    const isWhite = game.white.username.toLowerCase() === username;
    const isBlack = game.black.username.toLowerCase() === username;
    if (!isWhite && !isBlack) continue;

    const mySide = isWhite ? game.white : game.black;
    const oppSide = isWhite ? game.black : game.white;
    const colorBucket = isWhite ? white : black;

    colorBucket.games += 1;
    if (oppSide.rating > 0) {
      totalOppSum += oppSide.rating;
      if (isWhite) whiteOppSum += oppSide.rating;
      else blackOppSum += oppSide.rating;
    }

    const myAcc = isWhite ? game.accuracies?.white : game.accuracies?.black;
    if (typeof myAcc === 'number' && Number.isFinite(myAcc) && myAcc > 0) {
      accuracySum += myAcc;
      reviewedGamesCount += 1;
    }

    const moves = countPgnMoves(game.pgn);
    if (moves !== null) {
      totalMovesSum += moves;
      totalMovesCount += 1;
      if (isWhite) {
        whiteMovesSum += moves;
        whiteMovesCount += 1;
      } else {
        blackMovesSum += moves;
        blackMovesCount += 1;
      }
    }

    const moveText = stripPgnHeadersAndComments(game.pgn);
    if (moveText.length > 10) {
      pgnCombatCount += 1;
      capturesSum += (moveText.match(/x/g) ?? []).length;
      checksSum += (moveText.match(/[+#]/g) ?? []).length;
    }

    const tc = (game.time_class ?? 'other').toLowerCase();
    if (mySide.rating > 0 && (tc === 'bullet' || tc === 'blitz' || tc === 'rapid')) {
      const list = eloByTimeClass.get(tc) ?? [];
      list.push({ rating: mySide.rating, date: formatShortDate(game.end_time) });
      eloByTimeClass.set(tc, list);
    }

    let outcome: 'win' | 'draw' | 'loss';
    if (mySide.result === 'win') {
      outcome = 'win';
      overallWins += 1;
      colorBucket.wins += 1;
      winCounts[classifyTermination(oppSide.result)] += 1;

      currentWinStreak += 1;
      currentLossStreak = 0;
      if (currentWinStreak > longestWinStreak) longestWinStreak = currentWinStreak;

      if (!bestWin || oppSide.rating > bestWin.opponentRating) {
        bestWin = {
          opponent: oppSide.username,
          opponentRating: oppSide.rating,
          myRating: mySide.rating,
          timeClass: tc.toUpperCase(),
          date: formatShortDate(game.end_time),
        };
      }
    } else if (DRAW_RESULTS.has(mySide.result)) {
      outcome = 'draw';
      overallDraws += 1;
      colorBucket.draws += 1;
      currentWinStreak = 0;
      currentLossStreak = 0;
    } else {
      outcome = 'loss';
      overallLosses += 1;
      colorBucket.losses += 1;
      lossCounts[classifyTermination(mySide.result)] += 1;

      currentLossStreak += 1;
      currentWinStreak = 0;
      if (currentLossStreak > longestLossStreak) longestLossStreak = currentLossStreak;
    }

    // Tilt / Momentum tracking
    if (prevOutcome === 'win') {
      afterWinGames += 1;
      if (outcome === 'win') afterWinWins += 1;
    } else if (prevOutcome === 'loss') {
      afterLossGames += 1;
      if (outcome === 'win') afterLossWins += 1;
    }
    prevOutcome = outcome;

    // White & Black 1st move repertoire
    if (isWhite) {
      const firstMove = extractWhiteFirstMove(game.pgn);
      if (firstMove) {
        const fm = firstMoveMap.get(firstMove) ?? { games: 0, wins: 0 };
        fm.games += 1;
        if (outcome === 'win') fm.wins += 1;
        firstMoveMap.set(firstMove, fm);
      }
    } else {
      const blackMove = extractBlackFirstMove(game.pgn);
      if (blackMove) {
        const bm = blackMoveMap.get(blackMove) ?? { games: 0, wins: 0 };
        bm.games += 1;
        if (outcome === 'win') bm.wins += 1;
        blackMoveMap.set(blackMove, bm);
      }
    }

    // Castling, promotions, records
    const castlingType = detectCastling(game.pgn);
    if (castlingType === 'kingside') castlingKingside += 1;
    else if (castlingType === 'queenside') castlingQueenside += 1;
    else castlingNone += 1;

    if (hasPromotion(game.pgn)) promotionsCount += 1;

    if (outcome === 'win' && oppSide.result === 'checkmated' && moves !== null) {
      if (!fastestMate || moves < fastestMate.moves) {
        fastestMate = { moves, opponent: oppSide.username };
      }
    }
    if (mySide.rating > 0 && oppSide.rating > 0) {
      const diff = oppSide.rating - mySide.rating;
      if (outcome === 'win' && diff > 0 && (!biggestUpset || diff > biggestUpset.diff)) {
        biggestUpset = { diff, opponent: oppSide.username, opponentRating: oppSide.rating };
      }
      if (outcome === 'loss' && diff < 0 && (!worstUpset || diff < worstUpset.diff)) {
        worstUpset = { diff, opponent: oppSide.username, opponentRating: oppSide.rating };
      }
    }
    if (moves !== null && (!longestGame || moves > longestGame.moves)) {
      longestGame = { moves, opponent: oppSide.username, outcome };
    }
    if (typeof myAcc === 'number' && Number.isFinite(myAcc) && myAcc > 0) {
      if (!peakAccuracy || myAcc > peakAccuracy.accuracy) {
        peakAccuracy = { accuracy: Math.round(myAcc * 10) / 10, opponent: oppSide.username };
      }
    }

    // Monthly breakdown & time class mix
    if (game.end_time) {
      const dt = new Date(game.end_time * 1000);
      const mKey = `${dt.getFullYear()}.${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const mb = monthMap.get(mKey) ?? { games: 0, wins: 0, draws: 0, losses: 0 };
      mb.games += 1;
      if (outcome === 'win') mb.wins += 1;
      else if (outcome === 'draw') mb.draws += 1;
      else mb.losses += 1;
      monthMap.set(mKey, mb);
    }

    const tcLabel = tc.toUpperCase();
    const tcb = tcMixMap.get(tcLabel) ?? { games: 0, wins: 0 };
    tcb.games += 1;
    if (outcome === 'win') tcb.wins += 1;
    tcMixMap.set(tcLabel, tcb);

    // Recent games log
    const termKey =
      outcome === 'win'
        ? classifyTermination(oppSide.result)
        : outcome === 'loss'
          ? classifyTermination(mySide.result)
          : 'other';
    const termLabel =
      outcome === 'draw'
        ? 'Berabere'
        : termKey === 'checkmate'
          ? 'Mat'
          : termKey === 'timeout'
            ? 'Süre'
            : termKey === 'resigned'
              ? 'Terk'
              : 'Diğer';

    if (game.pgn) {
      recentPgnsAll.push({ pgn: game.pgn, color: isWhite ? 'white' : 'black' });
    }

    recentGamesAll.push({
      opponent: oppSide.username,
      opponentRating: oppSide.rating,
      color: isWhite ? 'white' : 'black',
      outcome,
      termination: termLabel,
      timeClass: tc.toUpperCase(),
      moves,
      accuracy: typeof myAcc === 'number' && Number.isFinite(myAcc) && myAcc > 0 ? Math.round(myAcc * 10) / 10 : null,
      date: formatShortDate(game.end_time),
    });

    // Opponent rating bracket
    if (mySide.rating > 0 && oppSide.rating > 0) {
      const diff = oppSide.rating - mySide.rating;
      const bIdx = diff < -50 ? 0 : diff <= 50 ? 1 : 2;
      bracketBuckets[bIdx].games += 1;
      if (outcome === 'win') bracketBuckets[bIdx].wins += 1;
      else if (outcome === 'draw') bracketBuckets[bIdx].draws += 1;
      else bracketBuckets[bIdx].losses += 1;
    }

    // Game length bracket
    if (moves !== null) {
      const lIdx = moves < 20 ? 0 : moves <= 40 ? 1 : 2;
      lengthBuckets[lIdx].games += 1;
      if (outcome === 'win') lengthBuckets[lIdx].wins += 1;
    }

    // Rival tracking
    const rivalKey = oppSide.username;
    const rival = rivalMap.get(rivalKey) ?? {
      opponent: rivalKey,
      games: 0,
      wins: 0,
      draws: 0,
      losses: 0,
    };
    rival.games += 1;
    if (outcome === 'win') rival.wins += 1;
    else if (outcome === 'draw') rival.draws += 1;
    else rival.losses += 1;
    rivalMap.set(rivalKey, rival);

    // Time of day & day of week
    if (game.end_time) {
      const d = new Date(game.end_time * 1000);
      const hour = d.getHours();
      const idx = hour >= 6 && hour < 12 ? 0 : hour >= 12 && hour < 18 ? 1 : hour >= 18 ? 2 : 3;
      timeSlots[idx].games += 1;
      if (outcome === 'win') timeSlots[idx].wins += 1;

      const jsDay = d.getDay(); // 0=Sun..6=Sat
      const monIdx = jsDay === 0 ? 6 : jsDay - 1;
      dayBuckets[monIdx].games += 1;
      if (outcome === 'win') dayBuckets[monIdx].wins += 1;
    }

    const parsedOpening = formatOpeningName(game.pgn);
    if (parsedOpening) {
      const key = parsedOpening.name;
      const existing = openingMap.get(key) ?? {
        eco: parsedOpening.eco,
        name: parsedOpening.name,
        games: 0,
        wins: 0,
        draws: 0,
        losses: 0,
      };
      existing.games += 1;
      if (outcome === 'win') existing.wins += 1;
      else if (outcome === 'draw') existing.draws += 1;
      else existing.losses += 1;
      openingMap.set(key, existing);
    }
  }

  white.winRate = white.games > 0 ? Math.round((white.wins / white.games) * 1000) / 10 : 0;
  black.winRate = black.games > 0 ? Math.round((black.wins / black.games) * 1000) / 10 : 0;
  white.avgOpponentRating = white.games > 0 ? Math.round(whiteOppSum / white.games) : null;
  black.avgOpponentRating = black.games > 0 ? Math.round(blackOppSum / black.games) : null;

  const totalGamesAnalyzed = overallWins + overallDraws + overallLosses;
  const overallWinRate =
    totalGamesAnalyzed > 0 ? Math.round((overallWins / totalGamesAnalyzed) * 1000) / 10 : 0;

  const primaryEntry = Array.from(eloByTimeClass.entries()).sort(
    (a, b) => b[1].length - a[1].length
  )[0];
  const primaryTimeClass = primaryEntry ? primaryEntry[0].toUpperCase() : 'BLITZ';
  const rawHistory = primaryEntry ? primaryEntry[1] : [];
  const eloHistory = downsamplePoints(rawHistory, 36);
  const ratingDelta =
    rawHistory.length >= 2
      ? rawHistory[rawHistory.length - 1].rating - rawHistory[0].rating
      : null;

  const timeOfDay: TimeOfDayStat[] = timeSlots.map((s) => ({
    ...s,
    winRate: s.games > 0 ? Math.round((s.wins / s.games) * 1000) / 10 : 0,
  }));

  const dayOfWeek: DayOfWeekStat[] = dayBuckets.map((d) => ({
    ...d,
    winRate: d.games > 0 ? Math.round((d.wins / d.games) * 1000) / 10 : 0,
  }));

  const ratingBrackets: RatingBracketStat[] = bracketBuckets.map((b) => ({
    ...b,
    winRate: b.games > 0 ? Math.round((b.wins / b.games) * 1000) / 10 : 0,
  }));

  const gameLengths: GameLengthBucket[] = lengthBuckets.map((l) => ({
    ...l,
    winRate: l.games > 0 ? Math.round((l.wins / l.games) * 1000) / 10 : 0,
  }));

  const topRivals = Array.from(rivalMap.values())
    .filter((r) => r.games >= 2)
    .sort((a, b) => b.games - a.games)
    .slice(0, 4);

  const afterWinRate = afterWinGames > 0 ? Math.round((afterWinWins / afterWinGames) * 1000) / 10 : 0;
  const afterLossRate = afterLossGames > 0 ? Math.round((afterLossWins / afterLossGames) * 1000) / 10 : 0;
  const tiltDiff = afterLossRate - overallWinRate;
  const tilt: TiltAnalysis = {
    afterWinGames,
    afterWinRate,
    afterLossGames,
    afterLossRate,
    label:
      afterLossGames < 5
        ? 'Yetersiz Örneklem'
        : tiltDiff <= -6
          ? 'Tilt Eğilimi'
          : tiltDiff >= 4
            ? 'Çelik Sinir'
            : 'Dengeli Psikoloji',
  };

  const whiteFirstMoves: FirstMoveStat[] = Array.from(firstMoveMap.entries())
    .map(([move, d]) => ({
      move,
      games: d.games,
      wins: d.wins,
      winRate: d.games > 0 ? Math.round((d.wins / d.games) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.games - a.games)
    .slice(0, 4);

  const blackFirstMoves: FirstMoveStat[] = Array.from(blackMoveMap.entries())
    .map(([move, d]) => ({
      move,
      games: d.games,
      wins: d.wins,
      winRate: d.games > 0 ? Math.round((d.wins / d.games) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.games - a.games)
    .slice(0, 4);

  const monthlyBreakdown: MonthlyBreakdownStat[] = Array.from(monthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, d]) => ({
      month,
      ...d,
      winRate: d.games > 0 ? Math.round((d.wins / d.games) * 1000) / 10 : 0,
    }));

  const timeClassMix: TimeClassMixStat[] = Array.from(tcMixMap.entries())
    .map(([timeClass, d]) => ({
      timeClass,
      games: d.games,
      wins: d.wins,
      winRate: d.games > 0 ? Math.round((d.wins / d.games) * 1000) / 10 : 0,
      sharePct: totalGamesAnalyzed > 0 ? Math.round((d.games / totalGamesAnalyzed) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.games - a.games);

  const castlingTotal = castlingKingside + castlingQueenside + castlingNone;
  const castling: CastlingStats = {
    kingsidePct: castlingTotal > 0 ? Math.round((castlingKingside / castlingTotal) * 1000) / 10 : 0,
    queensidePct: castlingTotal > 0 ? Math.round((castlingQueenside / castlingTotal) * 1000) / 10 : 0,
    nonePct: castlingTotal > 0 ? Math.round((castlingNone / castlingTotal) * 1000) / 10 : 0,
  };

  const records: ChessRecords = {
    fastestMate,
    longestGame,
    peakAccuracy,
    promotionsCount,
    biggestUpset,
    worstUpset,
  };

  const winAnatomyBuilt = buildAnatomy(winCounts);
  const lossAnatomyBuilt = buildAnatomy(lossCounts);
  const mateWinPct = winAnatomyBuilt.find((a) => a.key === 'checkmate')?.percentage ?? 0;
  const timeoutLossPct = lossAnatomyBuilt.find((a) => a.key === 'timeout')?.percentage ?? 0;
  const shortGamesPct = totalGamesAnalyzed > 0 ? (lengthBuckets[0].games / totalGamesAnalyzed) * 100 : 0;
  const endgameWinRate = gameLengths[2]?.winRate ?? overallWinRate;
  const giantKillerRate = ratingBrackets[2]?.winRate ?? 0;

  const dna: ChessDnaAxis[] = [
    {
      label: 'Agresiflik',
      score: clampScore(mateWinPct * 1.15 + shortGamesPct * 0.9),
      detail: `%${mateWinPct.toFixed(0)} mat bitişi`,
    },
    {
      label: 'Oyun Sonu Gücü',
      score: clampScore(endgameWinRate),
      detail: `40+ hamle %${endgameWinRate.toFixed(0)}G`,
    },
    {
      label: 'Zaman Yönetimi',
      score: clampScore(100 - timeoutLossPct * 1.35),
      detail: `%${timeoutLossPct.toFixed(0)} süre kaybı`,
    },
    {
      label: 'Dev Katili',
      score: clampScore(giantKillerRate * 1.45),
      detail: `+50 Elo %${giantKillerRate.toFixed(0)}G`,
    },
    {
      label: 'Mental Direnç',
      score: clampScore(50 + (afterLossRate - overallWinRate) * 2.5),
      detail: `Kayıp sonrası %${afterLossRate.toFixed(0)}G`,
    },
  ];

  const combat: PgnCombatStats = {
    avgCapturesPerGame:
      pgnCombatCount > 0 ? Math.round((capturesSum / pgnCombatCount) * 10) / 10 : null,
    avgChecksPerGame:
      pgnCombatCount > 0 ? Math.round((checksSum / pgnCombatCount) * 10) / 10 : null,
    whiteAvgMoves:
      whiteMovesCount > 0 ? Math.round(whiteMovesSum / whiteMovesCount) : null,
    blackAvgMoves:
      blackMovesCount > 0 ? Math.round(blackMovesSum / blackMovesCount) : null,
  };

  const recentGames = recentGamesAll.slice(-8).reverse();

  // Weekly Digest (Last 7 days)
  const sevenDaysAgo = Math.floor(Date.now() / 1000) - 7 * 24 * 3600;
  let wGames = 0;
  let wWins = 0;
  let wDraws = 0;
  let wLosses = 0;
  let wFirstRating: number | null = null;
  let wLastRating: number | null = null;
  for (const g of games) {
    if (!g.end_time || g.end_time < sevenDaysAgo) continue;
    const isW = g.white.username.toLowerCase() === username;
    const isB = g.black.username.toLowerCase() === username;
    if (!isW && !isB) continue;
    const side = isW ? g.white : g.black;
    wGames += 1;
    if (side.rating > 0) {
      if (wFirstRating === null) wFirstRating = side.rating;
      wLastRating = side.rating;
    }
    if (side.result === 'win') wWins += 1;
    else if (DRAW_RESULTS.has(side.result)) wDraws += 1;
    else wLosses += 1;
  }
  const weeklyDigest = {
    games: wGames,
    wins: wWins,
    draws: wDraws,
    losses: wLosses,
    winRate: wGames > 0 ? Math.round((wWins / wGames) * 1000) / 10 : 0,
    ratingDelta:
      wFirstRating !== null && wLastRating !== null && wGames >= 2
        ? wLastRating - wFirstRating
        : null,
  };

  const allOpenings: OpeningStat[] = Array.from(openingMap.values()).map((o) => ({
    ...o,
    winRate: o.games > 0 ? Math.round((o.wins / o.games) * 1000) / 10 : 0,
    lossRate: o.games > 0 ? Math.round((o.losses / o.games) * 1000) / 10 : 0,
  }));

  const minSample = allOpenings.filter((o) => o.games >= 3).length >= 3 ? 3 : 1;
  const qualified = allOpenings.filter((o) => o.games >= minSample);

  const bestOpenings = [...qualified]
    .sort((a, b) => b.winRate - a.winRate || b.wins - a.wins)
    .slice(0, 3);

  const worstOpenings = [...qualified]
    .filter((o) => o.losses > 0)
    .sort((a, b) => b.lossRate - a.lossRate || b.losses - a.losses)
    .slice(0, 3);

  const mostPlayedOpenings = [...allOpenings]
    .sort((a, b) => b.games - a.games)
    .slice(0, 5);

  const countryCode = profile.country ? profile.country.split('/').pop() : undefined;
  const joinedDate = profile.joined
    ? new Date(profile.joined * 1000).getFullYear().toString()
    : undefined;

  return {
    username: profile.username,
    displayName: profile.name || profile.username,
    avatar: profile.avatar,
    title: profile.title,
    countryCode,
    joinedDate,
    analyzedMonths: recentArchives.map(formatArchiveMonth),
    totalGamesAnalyzed,
    overallWins,
    overallDraws,
    overallLosses,
    overallWinRate,
    modes: [
      extractModeStat('Bullet', stats.chess_bullet),
      extractModeStat('Blitz', stats.chess_blitz),
      extractModeStat('Rapid', stats.chess_rapid),
    ],
    winAnatomy: buildAnatomy(winCounts),
    lossAnatomy: buildAnatomy(lossCounts),
    colorPerformance: { white, black },
    bestOpenings,
    worstOpenings,
    mostPlayedOpenings,
    bestWin,
    longestWinStreak,
    longestLossStreak,
    avgOpponentRating:
      totalGamesAnalyzed > 0 ? Math.round(totalOppSum / totalGamesAnalyzed) : null,
    avgMoves: totalMovesCount > 0 ? Math.round(totalMovesSum / totalMovesCount) : null,
    avgAccuracy:
      reviewedGamesCount > 0 ? Math.round((accuracySum / reviewedGamesCount) * 10) / 10 : null,
    reviewedGamesCount,
    primaryTimeClass,
    eloHistory,
    ratingDelta,
    timeOfDay,
    dayOfWeek,
    ratingBrackets,
    gameLengths,
    topRivals,
    tilt,
    whiteFirstMoves,
    blackFirstMoves,
    recentGames,
    monthlyBreakdown,
    timeClassMix,
    castling,
    records,
    dna,
    combat,
    weeklyDigest,
    recentPgns: recentPgnsAll.slice(-10).reverse(),
  };
}
