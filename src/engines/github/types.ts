export interface GitHubLanguageStat {
  language: string;
  count: number;
  percentage: number;
}

export interface GitHubRepoHighlight {
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  url: string;
}

export interface GitHubDnaAxis {
  label: string;
  score: number;
  detail: string;
}

export interface GitHubAnalysisResult {
  username: string;
  displayName: string;
  avatar: string;
  bio: string | null;
  joinedYear: number;
  accountAgeYears: number;
  publicRepos: number;
  followers: number;
  following: number;
  totalStars: number;
  totalForks: number;
  languages: GitHubLanguageStat[];
  topRepos: GitHubRepoHighlight[];
  dna: GitHubDnaAxis[];
}
