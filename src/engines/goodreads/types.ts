export interface GoodreadsBookEntry {
  title: string;
  author: string;
  rating: number | null; // 1-5
  pages: number | null;
  yearPublished: number | null;
  dateRead: string | null; // YYYY-MM-DD
  shelf: string;
}

export interface GoodreadsAuthorStat {
  author: string;
  count: number;
  avgRating: number | null;
}

export interface GoodreadsDnaAxis {
  label: string;
  score: number;
  detail: string;
}

export interface GoodreadsAnalysisResult {
  sourceLabel: string;
  isDemo: boolean;
  totalBooksRead: number;
  totalPages: number;
  avgPages: number | null;
  averageRating: number | null;
  fiveStarCount: number;
  thickestBook: { title: string; pages: number } | null;
  topYear: { year: string; count: number } | null;
  ratingDistribution: { stars: number; count: number }[];
  topAuthors: GoodreadsAuthorStat[];
  yearlyActivity: { year: string; count: number }[];
  dna: GoodreadsDnaAxis[];
  favorites: GoodreadsBookEntry[];
}
