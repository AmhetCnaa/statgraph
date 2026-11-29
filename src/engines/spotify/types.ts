export interface SpotifyStreamEntry {
  endTime: string; // YYYY-MM-DD HH:MM or ISO
  artistName: string;
  trackName: string;
  msPlayed: number;
}

export interface SpotifyTopItem {
  name: string;
  sub?: string;
  plays: number;
  minutes: number;
}

export interface SpotifyTimeSlot {
  slot: string;
  hours: string;
  minutes: number;
  pct: number;
}

export interface SpotifyDnaAxis {
  label: string;
  score: number;
  detail: string;
}

export interface SpotifyAnalysisResult {
  sourceLabel: string;
  isDemo: boolean;
  totalStreams: number;
  totalHours: number;
  uniqueArtists: number;
  uniqueTracks: number;
  avgTrackMinutes: number;
  persona: string;
  personaDesc: string;
  topArtists: SpotifyTopItem[];
  topTracks: SpotifyTopItem[];
  timeOfDay: SpotifyTimeSlot[];
  dna: SpotifyDnaAxis[];
}
