import JSZip from 'jszip';
import type {
  SpotifyAnalysisResult,
  SpotifyDnaAxis,
  SpotifyStreamEntry,
  SpotifyTimeSlot,
  SpotifyTopItem,
} from './types';

interface RawSpotifyItem {
  endTime?: string;
  ts?: string;
  artistName?: string;
  master_metadata_album_artist_name?: string;
  trackName?: string;
  master_metadata_track_name?: string;
  msPlayed?: number;
  ms_played?: number;
}

const DEMO_STREAMS: SpotifyStreamEntry[] = [
  { endTime: '2025-11-01 23:15', artistName: 'Radiohead', trackName: 'Weird Fishes/Arpeggi', msPlayed: 318000 },
  { endTime: '2025-11-01 23:22', artistName: 'Radiohead', trackName: 'Nude', msPlayed: 255000 },
  { endTime: '2025-11-02 00:10', artistName: 'Radiohead', trackName: 'Reckoner', msPlayed: 290000 },
  { endTime: '2025-11-02 01:05', artistName: 'Frank Ocean', trackName: 'Nights', msPlayed: 307000 },
  { endTime: '2025-11-02 01:12', artistName: 'Frank Ocean', trackName: 'Self Control', msPlayed: 249000 },
  { endTime: '2025-11-03 14:30', artistName: 'Tame Impala', trackName: 'Let It Happen', msPlayed: 467000 },
  { endTime: '2025-11-03 14:40', artistName: 'Tame Impala', trackName: 'Eventually', msPlayed: 318000 },
  { endTime: '2025-11-04 19:20', artistName: 'Daft Punk', trackName: 'Instant Crush', msPlayed: 337000 },
  { endTime: '2025-11-04 19:28', artistName: 'Daft Punk', trackName: 'Touch', msPlayed: 498000 },
  { endTime: '2025-11-05 22:45', artistName: 'Kendrick Lamar', trackName: 'Wesley’s Theory', msPlayed: 287000 },
  { endTime: '2025-11-05 22:55', artistName: 'Kendrick Lamar', trackName: 'Money Trees', msPlayed: 386000 },
  { endTime: '2025-11-06 09:15', artistName: 'Nujabes', trackName: 'Feather', msPlayed: 175000 },
  { endTime: '2025-11-06 09:22', artistName: 'Nujabes', trackName: 'Aruarian Dance', msPlayed: 250000 },
  { endTime: '2025-11-07 21:05', artistName: 'Massive Attack', trackName: 'Teardrop', msPlayed: 329000 },
  { endTime: '2025-11-08 23:40', artistName: 'Radiohead', trackName: 'Jigsaw Falling Into Place', msPlayed: 248000 },
  { endTime: '2025-11-09 00:30', artistName: 'Frank Ocean', trackName: 'Pyramids', msPlayed: 592000 },
  { endTime: '2025-11-10 16:10', artistName: 'Arctic Monkeys', trackName: '505', msPlayed: 253000 },
  { endTime: '2025-11-11 20:15', artistName: 'Ryuichi Sakamoto', trackName: 'Merry Christmas Mr. Lawrence', msPlayed: 285000 },
  { endTime: '2025-11-12 23:50', artistName: 'Radiohead', trackName: 'Weird Fishes/Arpeggi', msPlayed: 318000 },
  { endTime: '2025-11-13 01:18', artistName: 'Frank Ocean', trackName: 'Nights', msPlayed: 307000 },
  { endTime: '2025-11-14 18:45', artistName: 'Tame Impala', trackName: 'Let It Happen', msPlayed: 467000 },
  { endTime: '2025-11-15 22:10', artistName: 'Daft Punk', trackName: 'Veridis Quo', msPlayed: 344000 },
];

function clamp(n: number): number {
  return Math.max(5, Math.min(100, Math.round(n)));
}

function normalizeRaw(items: RawSpotifyItem[]): SpotifyStreamEntry[] {
  const out: SpotifyStreamEntry[] = [];
  for (const r of items) {
    const artistName = (r.artistName ?? r.master_metadata_album_artist_name ?? '').trim();
    const trackName = (r.trackName ?? r.master_metadata_track_name ?? '').trim();
    const msPlayed = Number(r.msPlayed ?? r.ms_played ?? 0);
    const endTime = (r.endTime ?? r.ts ?? '').trim();
    if (!artistName || !trackName || msPlayed < 15000) continue; // skip <15s skips
    out.push({ endTime, artistName, trackName, msPlayed });
  }
  return out;
}

export function analyzeSpotifyStreams(
  streams: SpotifyStreamEntry[],
  sourceLabel: string,
  isDemo = false
): SpotifyAnalysisResult {
  if (streams.length === 0) {
    throw new Error('Geçerli Spotify dinleme kaydı bulunamadı (StreamingHistory*.json veya ZIP).');
  }

  const totalMs = streams.reduce((s, e) => s + e.msPlayed, 0);
  const totalHours = Math.round((totalMs / 3600000) * 10) / 10;
  const avgTrackMinutes = Math.round((totalMs / streams.length / 60000) * 10) / 10;

  const artistMap = new Map<string, { plays: number; ms: number }>();
  const trackMap = new Map<string, { artist: string; plays: number; ms: number }>();
  const slots = [
    { slot: 'Morning', hours: '06–12', ms: 0 },
    { slot: 'Afternoon', hours: '12–18', ms: 0 },
    { slot: 'Evening', hours: '18–00', ms: 0 },
    { slot: 'Night', hours: '00–06', ms: 0 },
  ];

  for (const s of streams) {
    const a = artistMap.get(s.artistName) ?? { plays: 0, ms: 0 };
    a.plays += 1;
    a.ms += s.msPlayed;
    artistMap.set(s.artistName, a);

    const tKey = `${s.trackName}|||${s.artistName}`;
    const t = trackMap.get(tKey) ?? { artist: s.artistName, plays: 0, ms: 0 };
    t.plays += 1;
    t.ms += s.msPlayed;
    trackMap.set(tKey, t);

    const hourMatch = s.endTime.match(/(?:T|\s)(\d{2}):/);
    if (hourMatch) {
      const h = Number.parseInt(hourMatch[1], 10);
      const idx = h >= 6 && h < 12 ? 0 : h >= 12 && h < 18 ? 1 : h >= 18 ? 2 : 3;
      slots[idx].ms += s.msPlayed;
    }
  }

  const topArtists: SpotifyTopItem[] = Array.from(artistMap.entries())
    .sort((a, b) => b[1].ms - a[1].ms)
    .slice(0, 5)
    .map(([name, d]) => ({
      name,
      plays: d.plays,
      minutes: Math.round(d.ms / 60000),
    }));

  const topTracks: SpotifyTopItem[] = Array.from(trackMap.entries())
    .sort((a, b) => b[1].ms - a[1].ms)
    .slice(0, 5)
    .map(([key, d]) => ({
      name: key.split('|||')[0],
      sub: d.artist,
      plays: d.plays,
      minutes: Math.round(d.ms / 60000),
    }));

  const timeOfDay: SpotifyTimeSlot[] = slots.map((s) => ({
    slot: s.slot,
    hours: s.hours,
    minutes: Math.round(s.ms / 60000),
    pct: totalMs > 0 ? Math.round((s.ms / totalMs) * 1000) / 10 : 0,
  }));

  const nightPct = timeOfDay[3].pct + timeOfDay[2].pct;
  const topArtistShare =
    topArtists[0] && totalMs > 0
      ? Math.round(((topArtists[0].minutes * 60000) / totalMs) * 100)
      : 0;

  const persona =
    nightPct >= 60
      ? 'Nocturnal Audiophile'
      : artistMap.size / streams.length >= 0.45
        ? 'Sonic Explorer'
        : 'Devoted Listener';

  const personaDesc =
    nightPct >= 60
      ? 'Peak listening happens after sunset — deep evening and late-night sessions.'
      : artistMap.size / streams.length >= 0.45
        ? 'High artist discovery rate across a wide sonic catalog.'
        : 'Strong loyalty to a signature rotation of favorite artists.';

  const dna: SpotifyDnaAxis[] = [
    {
      label: 'Listening Volume',
      score: clamp(Math.log10(totalHours + 1) * 38),
      detail: `${totalHours}h total`,
    },
    {
      label: 'Artist Diversity',
      score: clamp((artistMap.size / Math.max(1, streams.length)) * 140),
      detail: `${artistMap.size} artists`,
    },
    {
      label: 'Artist Loyalty',
      score: clamp(topArtistShare * 2.2),
      detail: topArtists[0] ? `${topArtists[0].name} (%${topArtistShare})` : '—',
    },
    {
      label: 'Night Rhythm',
      score: clamp(nightPct),
      detail: `%${nightPct.toFixed(0)} after 18:00`,
    },
    {
      label: 'Deep Focus',
      score: clamp((avgTrackMinutes / 5.5) * 100),
      detail: `Avg ${avgTrackMinutes}m/track`,
    },
  ];

  return {
    sourceLabel,
    isDemo,
    totalStreams: streams.length,
    totalHours,
    uniqueArtists: artistMap.size,
    uniqueTracks: trackMap.size,
    avgTrackMinutes,
    persona,
    personaDesc,
    topArtists,
    topTracks,
    timeOfDay,
    dna,
  };
}

export async function parseSpotifyFile(file: File): Promise<SpotifyAnalysisResult> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file);
    const jsonFiles = zip.file(/(StreamingHistory|endsong).*\.json$/i);
    if (jsonFiles.length === 0) {
      throw new Error('ZIP içinde StreamingHistory*.json veya endsong*.json bulunamadı.');
    }
    const allRaw: RawSpotifyItem[] = [];
    for (const jf of jsonFiles) {
      const txt = await jf.async('string');
      const parsed = JSON.parse(txt) as RawSpotifyItem[];
      if (Array.isArray(parsed)) allRaw.push(...parsed);
    }
    return analyzeSpotifyStreams(normalizeRaw(allRaw), file.name, false);
  }

  if (lower.endsWith('.json')) {
    const txt = await file.text();
    const parsed = JSON.parse(txt) as RawSpotifyItem[];
    if (!Array.isArray(parsed)) {
      throw new Error('Geçersiz Spotify JSON formatı.');
    }
    return analyzeSpotifyStreams(normalizeRaw(parsed), file.name, false);
  }

  throw new Error('Lütfen Spotify .zip veya StreamingHistory .json dosyası seçin.');
}

export function getDemoSpotifyAnalysis(): SpotifyAnalysisResult {
  return analyzeSpotifyStreams(DEMO_STREAMS, 'Demo Audiophile Archive', true);
}
