export type ModuleId =
  | 'chess'
  | 'lichess'
  | 'letterboxd'
  | 'goodreads'
  | 'spotify'
  | 'github'
  | 'passport';

export type PosterFormat = '9:16' | '4:5';

export type PosterTheme = 'obsidian' | 'swiss-paper' | 'archive-mono' | 'emerald-noir';

export type PosterContentMode = 'summary' | 'dna';

export interface PosterMetric {
  label: string;
  value: string;
  sub?: string;
}

export interface PosterBarItem {
  label: string;
  value: number;
  maxValue: number;
  displayValue: string;
  accent?: boolean;
}

export interface PosterPayload {
  module: ModuleId;
  eyebrow: string;
  title: string;
  subtitle: string;
  periodLabel: string;
  heroLabel: string;
  heroValue: string;
  heroMeta: string;
  metrics: PosterMetric[];
  barsTitle: string;
  bars: PosterBarItem[];
  dnaBarsTitle?: string;
  dnaBars?: PosterBarItem[];
  footnote: string;
}
