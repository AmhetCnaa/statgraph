export interface ChessModeStat {
  mode: 'Bullet' | 'Blitz' | 'Rapid';
  current: number | null;
  best: number | null;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export interface OutcomeAnatomyItem {
  key: 'checkmate' | 'timeout' | 'resigned' | 'other';
  label: string;
  count: number;
  percentage: number;
}

export interface ColorPerformance {
  color: 'white' | 'black';
  label: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  avgOpponentRating: number | null;
}

export interface OpeningStat {
  eco: string;
  name: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  lossRate: number;
}

export interface EloPoint {
  rating: number;
  date: string;
}

export interface BestWinRecord {
  opponent: string;
  opponentRating: number;
  myRating: number;
  timeClass: string;
  date: string;
}

export interface TimeOfDayStat {
  slot: string;
  hours: string;
  games: number;
  wins: number;
  winRate: number;
}

export interface DayOfWeekStat {
  day: string;
  games: number;
  wins: number;
  winRate: number;
}

export interface RatingBracketStat {
  label: string;
  sub: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
}

export interface GameLengthBucket {
  label: string;
  range: string;
  games: number;
  wins: number;
  winRate: number;
}

export interface RivalStat {
  opponent: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
}

export interface TiltAnalysis {
  afterWinGames: number;
  afterWinRate: number;
  afterLossGames: number;
  afterLossRate: number;
  label: string;
}

export interface FirstMoveStat {
  move: string;
  games: number;
  wins: number;
  winRate: number;
}

export interface RecentGameRow {
  opponent: string;
  opponentRating: number;
  color: 'white' | 'black';
  outcome: 'win' | 'draw' | 'loss';
  termination: string;
  timeClass: string;
  moves: number | null;
  accuracy: number | null;
  date: string;
}

export interface MonthlyBreakdownStat {
  month: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
}

export interface TimeClassMixStat {
  timeClass: string;
  games: number;
  wins: number;
  winRate: number;
  sharePct: number;
}

export interface CastlingStats {
  kingsidePct: number;
  queensidePct: number;
  nonePct: number;
}

export interface ChessRecords {
  fastestMate: { moves: number; opponent: string } | null;
  longestGame: { moves: number; opponent: string; outcome: 'win' | 'draw' | 'loss' } | null;
  peakAccuracy: { accuracy: number; opponent: string } | null;
  promotionsCount: number;
  biggestUpset: { diff: number; opponent: string; opponentRating: number } | null;
  worstUpset: { diff: number; opponent: string; opponentRating: number } | null;
}

export interface ChessDnaAxis {
  label: string;
  score: number; // 0-100
  detail: string;
}

export interface PgnCombatStats {
  avgCapturesPerGame: number | null;
  avgChecksPerGame: number | null;
  whiteAvgMoves: number | null;
  blackAvgMoves: number | null;
}

export interface WeeklyDigestStat {
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  ratingDelta: number | null;
}

export interface ChessAnalysisResult {
  username: string;
  displayName: string;
  avatar?: string;
  title?: string;
  countryCode?: string;
  joinedDate?: string;
  analyzedMonths: string[];
  totalGamesAnalyzed: number;
  overallWins: number;
  overallDraws: number;
  overallLosses: number;
  overallWinRate: number;
  modes: ChessModeStat[];
  winAnatomy: OutcomeAnatomyItem[];
  lossAnatomy: OutcomeAnatomyItem[];
  colorPerformance: {
    white: ColorPerformance;
    black: ColorPerformance;
  };
  bestOpenings: OpeningStat[];
  worstOpenings: OpeningStat[];
  mostPlayedOpenings: OpeningStat[];
  bestWin: BestWinRecord | null;
  longestWinStreak: number;
  longestLossStreak: number;
  avgOpponentRating: number | null;
  avgMoves: number | null;
  avgAccuracy: number | null;
  reviewedGamesCount: number;
  primaryTimeClass: string;
  eloHistory: EloPoint[];
  ratingDelta: number | null;
  timeOfDay: TimeOfDayStat[];
  dayOfWeek: DayOfWeekStat[];
  ratingBrackets: RatingBracketStat[];
  gameLengths: GameLengthBucket[];
  topRivals: RivalStat[];
  tilt: TiltAnalysis;
  whiteFirstMoves: FirstMoveStat[];
  blackFirstMoves: FirstMoveStat[];
  recentGames: RecentGameRow[];
  monthlyBreakdown: MonthlyBreakdownStat[];
  timeClassMix: TimeClassMixStat[];
  castling: CastlingStats;
  records: ChessRecords;
  dna: ChessDnaAxis[];
  combat: PgnCombatStats;
  weeklyDigest: WeeklyDigestStat;
  recentPgns: { pgn: string; color: 'white' | 'black' }[];
}
