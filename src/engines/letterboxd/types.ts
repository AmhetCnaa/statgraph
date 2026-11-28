export interface LetterboxdFilmEntry {
  title: string;
  year: number | null;
  rating: number | null;
  watchedDate: string | null; // YYYY-MM-DD
}

export interface RatingBucket {
  rating: number;
  label: string;
  count: number;
  percentage: number;
}

export interface DecadeBucket {
  decade: string; // e.g. "1990s"
  yearStart: number;
  count: number;
  percentage: number;
  avgRating: number | null;
}

export interface EraSplitStat {
  classicCount: number;
  classicPct: number;
  classicAvgRating: number | null;
  modernCount: number;
  modernPct: number;
  modernAvgRating: number | null;
}

export interface WeekdayWatchStat {
  day: string;
  count: number;
}

export interface YearlyWatchStat {
  year: string;
  count: number;
  avgRating: number | null;
}

export interface SeasonalWatchStat {
  season: string;
  count: number;
  avgRating: number | null;
}

export interface CinephileDnaAxis {
  label: string;
  score: number; // 0-100
  detail: string;
}

export interface LetterboxdAnalysisResult {
  sourceLabel: string;
  isDemo: boolean;
  isRssPreview: boolean;
  archetype: string;
  archetypeDesc: string;
  totalFilms: number;
  ratedFilms: number;
  averageRating: number | null;
  medianRating: number | null;
  modeRating: number | null;
  ratingStdDev: number | null;
  halfStarPct: number;
  highRatingPct: number; // >= 4.0
  lowRatingPct: number;  // <= 2.0
  avgReleaseYear: number | null;
  oldestFilm: LetterboxdFilmEntry | null;
  newestFilm: LetterboxdFilmEntry | null;
  estimatedHours: number;
  longestStreakDays: number;
  avgPerMonth: number | null;
  bingeDay: { date: string; count: number } | null;
  yearlyActivity: YearlyWatchStat[];
  weekdayRhythm: WeekdayWatchStat[];
  mostProductiveYear: { year: string; count: number } | null;
  mostProductiveMonth: { month: string; count: number } | null;
  fiveStarCount: number;
  ratingDistribution: RatingBucket[];
  decadeDistribution: DecadeBucket[];
  topDecade: DecadeBucket | null;
  eraSplit: EraSplitStat;
  recentHighlights: LetterboxdFilmEntry[];
  lowestRated: LetterboxdFilmEntry[];
  seasonalRhythm: SeasonalWatchStat[];
  dna: CinephileDnaAxis[];
  yearSpan: number | null;
  avgFilmAge: number | null;
  fiveStarEveryN: number | null;
  bestRatedDecade: DecadeBucket | null;
  worstRatedDecade: DecadeBucket | null;
}
