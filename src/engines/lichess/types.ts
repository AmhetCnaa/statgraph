export interface LichessPerfStat {
  mode: string;
  rating: number;
  games: number;
  prog: number;
}

export interface LichessDnaAxis {
  label: string;
  score: number;
  detail: string;
}

export interface LichessOpeningStat {
  eco: string;
  name: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  lossRate: number;
}

export interface LichessColorStat {
  label: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
}

export interface LichessRecentGame {
  opponent: string;
  opponentRating: number;
  color: 'white' | 'black';
  outcome: 'win' | 'draw' | 'loss';
  status: string;
  speed: string;
  moves: number;
}

export interface LichessAnalysisResult {
  username: string;
  title?: string;
  createdAtYear: number;
  totalGames: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  playTimeHours: number;
  puzzleRating: number | null;
  puzzleGames: number;
  perfs: LichessPerfStat[];
  dna: LichessDnaAxis[];
  // Deep parity stats from last 150 games
  analyzedRecentCount: number;
  weeklyGames: number;
  weeklyWins: number;
  weeklyLosses: number;
  weeklyWinRate: number;
  longestWinStreak: number;
  bestWin: { opponent: string; rating: number } | null;
  avgMoves: number | null;
  colorStats: { white: LichessColorStat; black: LichessColorStat };
  winStatusCounts: { mate: number; resign: number; outoftime: number; other: number };
  bestOpenings: LichessOpeningStat[];
  worstOpenings: LichessOpeningStat[];
  recentGames: LichessRecentGame[];
  moveQuality: {
    analyzedGames: number;
    inaccuracies: number;
    mistakes: number;
    blunders: number;
    avgAcpl: number | null;
  };
}
