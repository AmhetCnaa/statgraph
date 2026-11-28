import JSZip from 'jszip';
import Papa from 'papaparse';
import { AMHETCNA_LETTERBOXD_ENTRIES } from './amhetcnaData';
import { DEMO_LETTERBOXD_ENTRIES } from './demoData';
import type {
  DecadeBucket,
  EraSplitStat,
  LetterboxdAnalysisResult,
  LetterboxdFilmEntry,
  RatingBucket,
} from './types';

interface RawCsvRow {
  Name?: string;
  Title?: string;
  Year?: string;
  Rating?: string;
  'Watched Date'?: string;
  Date?: string;
}

const RATING_STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

function parseCsvText(csvText: string): LetterboxdFilmEntry[] {
  const parsed = Papa.parse<RawCsvRow>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error('CSV dosyası ayrıştırılamadı. Dosya biçiminin bozuk olmadığından emin olun.');
  }

  const entries: LetterboxdFilmEntry[] = [];
  for (const row of parsed.data) {
    const title = (row.Name ?? row.Title ?? '').trim();
    if (!title) continue;

    const yearNum = row.Year ? Number.parseInt(row.Year.trim(), 10) : NaN;
    const year = Number.isFinite(yearNum) && yearNum >= 1888 && yearNum <= 2100 ? yearNum : null;

    const ratingNum = row.Rating ? Number.parseFloat(row.Rating.trim()) : NaN;
    const rating =
      Number.isFinite(ratingNum) && ratingNum >= 0.5 && ratingNum <= 5.0
        ? Math.round(ratingNum * 2) / 2
        : null;

    const rawDate = (row['Watched Date'] ?? row.Date ?? '').trim();
    const watchedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : null;

    entries.push({ title, year, rating, watchedDate });
  }

  return entries;
}

function getXmlTagText(item: Element, localName: string): string | null {
  const byNs = item.getElementsByTagNameNS('*', localName)[0];
  if (byNs?.textContent) return byNs.textContent.trim();
  const byTag = item.getElementsByTagName(localName)[0];
  return byTag?.textContent ? byTag.textContent.trim() : null;
}

function parseRssXml(xmlText: string): LetterboxdFilmEntry[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('Letterboxd RSS verisi okunamadı.');
  }

  const items = Array.from(doc.querySelectorAll('item'));
  const entries: LetterboxdFilmEntry[] = [];

  for (const item of items) {
    const title = getXmlTagText(item, 'filmTitle');
    if (!title) continue;

    const yearRaw = getXmlTagText(item, 'filmYear');
    const yearNum = yearRaw ? Number.parseInt(yearRaw, 10) : NaN;
    const year = Number.isFinite(yearNum) && yearNum >= 1888 && yearNum <= 2100 ? yearNum : null;

    const ratingRaw = getXmlTagText(item, 'memberRating');
    const ratingNum = ratingRaw ? Number.parseFloat(ratingRaw) : NaN;
    const rating =
      Number.isFinite(ratingNum) && ratingNum >= 0.5 && ratingNum <= 5.0
        ? Math.round(ratingNum * 2) / 2
        : null;

    const watchedRaw = getXmlTagText(item, 'watchedDate');
    let watchedDate: string | null = null;
    if (watchedRaw && /^\d{4}-\d{2}-\d{2}$/.test(watchedRaw)) {
      watchedDate = watchedRaw;
    } else {
      const pubDate = getXmlTagText(item, 'pubDate');
      if (pubDate) {
        const d = new Date(pubDate);
        if (!Number.isNaN(d.getTime())) {
          watchedDate = d.toISOString().slice(0, 10);
        }
      }
    }

    entries.push({ title, year, rating, watchedDate });
  }

  return entries;
}

function deriveArchetype(
  avgRating: number | null,
  classicPct: number
): { archetype: string; archetypeDesc: string } {
  if (classicPct >= 45) {
    return {
      archetype: 'Klasik Arşivci',
      archetypeDesc: '2000 öncesi sinema tarihine güçlü bir ilgisi var.',
    };
  }
  if (avgRating !== null && avgRating <= 3.1) {
    return {
      archetype: 'Seçici Eleştirmen',
      archetypeDesc: 'Yüksek puanları nadir veren, keskin bir beğeni çizgisi.',
    };
  }
  if (avgRating !== null && avgRating >= 4.1) {
    return {
      archetype: 'Tutkulu Sinefil',
      archetypeDesc: 'Seçtiği filmlerden yüksek keyif alan küratör yaklaşımı.',
    };
  }
  return {
    archetype: 'Dengeli Küratör',
    archetypeDesc: 'Klasik ve çağdaş sinema arasında dengeli bir izleme ritmi.',
  };
}

export function analyzeLetterboxdEntries(
  entries: LetterboxdFilmEntry[],
  sourceLabel: string,
  isDemo = false,
  isRssPreview = false
): LetterboxdAnalysisResult {
  if (entries.length === 0) {
    throw new Error(
      'Geçerli film kaydı bulunamadı. Profilin herkese açık olduğundan veya geçerli bir dışa aktarım dosyası seçtiğinizden emin olun.'
    );
  }

  const rated = entries.filter((e): e is LetterboxdFilmEntry & { rating: number } => e.rating !== null);
  const averageRating =
    rated.length > 0
      ? Math.round((rated.reduce((sum, e) => sum + e.rating, 0) / rated.length) * 100) / 100
      : null;

  const sortedRatings = rated.map((r) => r.rating).sort((a, b) => a - b);
  const medianRating =
    sortedRatings.length > 0
      ? sortedRatings.length % 2 === 1
        ? sortedRatings[Math.floor(sortedRatings.length / 2)]
        : Math.round(((sortedRatings[sortedRatings.length / 2 - 1] + sortedRatings[sortedRatings.length / 2]) / 2) * 100) / 100
      : null;

  const highRatingPct =
    rated.length > 0
      ? Math.round((rated.filter((r) => r.rating >= 4.0).length / rated.length) * 1000) / 10
      : 0;
  const lowRatingPct =
    rated.length > 0
      ? Math.round((rated.filter((r) => r.rating <= 2.0).length / rated.length) * 1000) / 10
      : 0;

  const ratingStdDev =
    rated.length > 1 && averageRating !== null
      ? Math.round(
          Math.sqrt(
            rated.reduce((sum, r) => sum + (r.rating - averageRating) ** 2, 0) / rated.length
          ) * 100
        ) / 100
      : null;

  const halfStarPct =
    rated.length > 0
      ? Math.round((rated.filter((r) => r.rating % 1 !== 0).length / rated.length) * 1000) / 10
      : 0;

  const fiveStarCount = rated.filter((e) => e.rating === 5).length;

  const ratingCounts = new Map<number, number>();
  for (const step of RATING_STEPS) ratingCounts.set(step, 0);
  for (const entry of rated) {
    ratingCounts.set(entry.rating, (ratingCounts.get(entry.rating) ?? 0) + 1);
  }

  const ratingDistribution: RatingBucket[] = RATING_STEPS.map((step) => {
    const count = ratingCounts.get(step) ?? 0;
    return {
      rating: step,
      label: step.toFixed(1),
      count,
      percentage: rated.length > 0 ? Math.round((count / rated.length) * 1000) / 10 : 0,
    };
  });

  const yearCounts = new Map<string, number>();
  const monthCounts = new Map<string, number>();

  for (const entry of entries) {
    if (!entry.watchedDate) continue;
    const y = entry.watchedDate.slice(0, 4);
    const ym = entry.watchedDate.slice(0, 7).replace('-', '.');
    yearCounts.set(y, (yearCounts.get(y) ?? 0) + 1);
    monthCounts.set(ym, (monthCounts.get(ym) ?? 0) + 1);
  }

  const topYearEntry = Array.from(yearCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  const topMonthEntry = Array.from(monthCounts.entries()).sort((a, b) => b[1] - a[1])[0];

  const decadeMap = new Map<number, { count: number; ratingSum: number; ratedCount: number }>();
  let classicCount = 0;
  let classicRatingSum = 0;
  let classicRated = 0;
  let modernCount = 0;
  let modernRatingSum = 0;
  let modernRated = 0;

  for (const entry of entries) {
    if (!entry.year) continue;
    if (entry.year < 2000) {
      classicCount += 1;
      if (entry.rating !== null) {
        classicRatingSum += entry.rating;
        classicRated += 1;
      }
    } else {
      modernCount += 1;
      if (entry.rating !== null) {
        modernRatingSum += entry.rating;
        modernRated += 1;
      }
    }

    const decadeStart = Math.floor(entry.year / 10) * 10;
    const bucket = decadeMap.get(decadeStart) ?? { count: 0, ratingSum: 0, ratedCount: 0 };
    bucket.count += 1;
    if (entry.rating !== null) {
      bucket.ratingSum += entry.rating;
      bucket.ratedCount += 1;
    }
    decadeMap.set(decadeStart, bucket);
  }

  const totalWithYear = classicCount + modernCount;
  const eraSplit: EraSplitStat = {
    classicCount,
    classicPct: totalWithYear > 0 ? Math.round((classicCount / totalWithYear) * 1000) / 10 : 0,
    classicAvgRating:
      classicRated > 0 ? Math.round((classicRatingSum / classicRated) * 100) / 100 : null,
    modernCount,
    modernPct: totalWithYear > 0 ? Math.round((modernCount / totalWithYear) * 1000) / 10 : 0,
    modernAvgRating:
      modernRated > 0 ? Math.round((modernRatingSum / modernRated) * 100) / 100 : null,
  };

  const decadeDistribution: DecadeBucket[] = Array.from(decadeMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([yearStart, data]) => ({
      decade: `${yearStart}s`,
      yearStart,
      count: data.count,
      percentage: totalWithYear > 0 ? Math.round((data.count / totalWithYear) * 1000) / 10 : 0,
      avgRating:
        data.ratedCount > 0 ? Math.round((data.ratingSum / data.ratedCount) * 100) / 100 : null,
    }));

  const topDecade =
    [...decadeDistribution].sort((a, b) => b.count - a.count)[0] ?? null;

  const recentHighlights = [...entries]
    .filter((e) => e.rating !== null && e.rating >= 4.5)
    .sort((a, b) => (b.watchedDate ?? '').localeCompare(a.watchedDate ?? ''))
    .slice(0, 6);

  const lowestRated = [...entries]
    .filter((e) => e.rating !== null)
    .sort((a, b) => (a.rating ?? 5) - (b.rating ?? 5))
    .slice(0, 4);

  const modeBucket = [...ratingDistribution].sort((a, b) => b.count - a.count)[0];
  const modeRating = modeBucket && modeBucket.count > 0 ? modeBucket.rating : null;

  const withYear = entries.filter((e): e is LetterboxdFilmEntry & { year: number } => e.year !== null);
  const avgReleaseYear =
    withYear.length > 0
      ? Math.round(withYear.reduce((s, e) => s + e.year, 0) / withYear.length)
      : null;
  const sortedByYear = [...withYear].sort((a, b) => a.year - b.year);
  const oldestFilm = sortedByYear[0] ?? null;
  const newestFilm = sortedByYear[sortedByYear.length - 1] ?? null;

  const dayNames = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  const dateCounts = new Map<string, number>();
  const yearDetailMap = new Map<string, { count: number; sum: number; rated: number }>();

  for (const e of entries) {
    if (!e.watchedDate) continue;
    dateCounts.set(e.watchedDate, (dateCounts.get(e.watchedDate) ?? 0) + 1);
    const yKey = e.watchedDate.slice(0, 4);
    const yd = yearDetailMap.get(yKey) ?? { count: 0, sum: 0, rated: 0 };
    yd.count += 1;
    if (e.rating !== null) {
      yd.sum += e.rating;
      yd.rated += 1;
    }
    yearDetailMap.set(yKey, yd);

    const d = new Date(`${e.watchedDate}T12:00:00`);
    if (!Number.isNaN(d.getTime())) {
      const jsDay = d.getDay();
      const idx = jsDay === 0 ? 6 : jsDay - 1;
      weekdayCounts[idx] += 1;
    }
  }
  const weekdayRhythm = dayNames.map((day, idx) => ({ day, count: weekdayCounts[idx] }));

  // Longest consecutive-day watching streak
  const uniqueDates = Array.from(dateCounts.keys()).sort();
  let longestStreakDays = uniqueDates.length > 0 ? 1 : 0;
  let currentStreak = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const prev = new Date(`${uniqueDates[i - 1]}T12:00:00`).getTime();
    const curr = new Date(`${uniqueDates[i]}T12:00:00`).getTime();
    const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      currentStreak += 1;
      if (currentStreak > longestStreakDays) longestStreakDays = currentStreak;
    } else {
      currentStreak = 1;
    }
  }

  const bingeEntry = Array.from(dateCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  const bingeDay = bingeEntry ? { date: bingeEntry[0], count: bingeEntry[1] } : null;
  const estimatedHours = Math.round((entries.length * 112) / 60);
  const avgPerMonth =
    monthCounts.size > 0
      ? Math.round((entries.length / monthCounts.size) * 10) / 10
      : null;

  const yearlyActivity = Array.from(yearDetailMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([year, d]) => ({
      year,
      count: d.count,
      avgRating: d.rated > 0 ? Math.round((d.sum / d.rated) * 100) / 100 : null,
    }));

  // Seasonal rhythm
  const seasonBuckets = [
    { season: 'Kış', count: 0, sum: 0, rated: 0 },
    { season: 'İlkbahar', count: 0, sum: 0, rated: 0 },
    { season: 'Yaz', count: 0, sum: 0, rated: 0 },
    { season: 'Sonbahar', count: 0, sum: 0, rated: 0 },
  ];
  for (const e of entries) {
    if (!e.watchedDate) continue;
    const m = Number.parseInt(e.watchedDate.slice(5, 7), 10);
    if (!Number.isFinite(m)) continue;
    const sIdx = m === 12 || m <= 2 ? 0 : m <= 5 ? 1 : m <= 8 ? 2 : 3;
    seasonBuckets[sIdx].count += 1;
    if (e.rating !== null) {
      seasonBuckets[sIdx].sum += e.rating;
      seasonBuckets[sIdx].rated += 1;
    }
  }
  const seasonalRhythm = seasonBuckets.map((s) => ({
    season: s.season,
    count: s.count,
    avgRating: s.rated > 0 ? Math.round((s.sum / s.rated) * 100) / 100 : null,
  }));

  const currentYear = new Date().getFullYear();
  const yearSpan =
    oldestFilm?.year && newestFilm?.year ? newestFilm.year - oldestFilm.year : null;
  const avgFilmAge = avgReleaseYear !== null ? Math.max(0, currentYear - avgReleaseYear) : null;
  const fiveStarEveryN =
    fiveStarCount > 0 && rated.length > 0
      ? Math.round((rated.length / fiveStarCount) * 10) / 10
      : null;

  const ratedDecades = decadeDistribution.filter((d) => d.avgRating !== null && d.count >= 2);
  const bestRatedDecade =
    [...ratedDecades].sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0))[0] ?? null;
  const worstRatedDecade =
    [...ratedDecades].sort((a, b) => (a.avgRating ?? 5) - (b.avgRating ?? 5))[0] ?? null;

  const clamp = (n: number) => Math.max(5, Math.min(100, Math.round(n)));
  const dna = [
    {
      label: 'Seçicilik',
      score: clamp(averageRating !== null ? (5.2 - averageRating) * 38 : 50),
      detail: averageRating !== null ? `Ort. ${averageRating.toFixed(2)}★` : '—',
    },
    {
      label: 'Klasik Derinlik',
      score: clamp(eraSplit.classicPct * 1.45),
      detail: `%${eraSplit.classicPct.toFixed(0)} 2000 öncesi`,
    },
    {
      label: 'Dönem Çeşitliliği',
      score: clamp(decadeDistribution.length * 12.5),
      detail: `${decadeDistribution.length} farklı on yıl`,
    },
    {
      label: 'Puan İstikrarı',
      score: clamp(ratingStdDev !== null ? 100 - ratingStdDev * 45 : 60),
      detail: ratingStdDev !== null ? `σ = ${ratingStdDev.toFixed(2)}` : '—',
    },
    {
      label: 'Başyapıt Tutkusu',
      score: clamp(highRatingPct),
      detail: `%${highRatingPct.toFixed(0)} 4.0★+`,
    },
  ];

  const { archetype, archetypeDesc } = deriveArchetype(averageRating, eraSplit.classicPct);

  return {
    sourceLabel,
    isDemo,
    isRssPreview,
    archetype,
    archetypeDesc,
    totalFilms: entries.length,
    ratedFilms: rated.length,
    averageRating,
    medianRating,
    modeRating,
    ratingStdDev,
    halfStarPct,
    highRatingPct,
    lowRatingPct,
    avgReleaseYear,
    oldestFilm,
    newestFilm,
    estimatedHours,
    longestStreakDays,
    avgPerMonth,
    bingeDay,
    yearlyActivity,
    weekdayRhythm,
    mostProductiveYear: topYearEntry ? { year: topYearEntry[0], count: topYearEntry[1] } : null,
    mostProductiveMonth: topMonthEntry ? { month: topMonthEntry[0], count: topMonthEntry[1] } : null,
    fiveStarCount,
    ratingDistribution,
    decadeDistribution,
    topDecade,
    eraSplit,
    recentHighlights,
    lowestRated,
    seasonalRhythm,
    dna,
    yearSpan,
    avgFilmAge,
    fiveStarEveryN,
    bestRatedDecade,
    worstRatedDecade,
  };
}

export async function fetchLetterboxdByUsername(
  rawUsername: string
): Promise<LetterboxdAnalysisResult> {
  const username = rawUsername.trim().replace(/^@/, '');
  if (!username || !/^[a-zA-Z0-9_]{2,40}$/.test(username)) {
    throw new Error('Geçerli bir Letterboxd kullanıcı adı girin.');
  }

  if (username.toLowerCase() === 'amhetcna') {
    return analyzeLetterboxdEntries(
      AMHETCNA_LETTERBOXD_ENTRIES,
      `@amhetcna · Tam Arşiv (${AMHETCNA_LETTERBOXD_ENTRIES.length} Film)`,
      false,
      false
    );
  }

  const res = await fetch(`/api/letterboxd?username=${encodeURIComponent(username)}`);
  if (!res.ok) {
    let message = `Letterboxd verisi alınamadı (HTTP ${res.status}).`;
    try {
      const json = (await res.json()) as { error?: string };
      if (json.error) message = json.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  const xmlText = await res.text();
  const entries = parseRssXml(xmlText);
  return analyzeLetterboxdEntries(entries, `@${username} · Hızlı RSS`, false, true);
}

export async function parseLetterboxdFile(file: File): Promise<LetterboxdAnalysisResult> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file);
    const diaryFile = zip.file(/(^|\/)diary\.csv$/i)[0];
    const ratingsFile = zip.file(/(^|\/)ratings\.csv$/i)[0];
    const watchedFile = zip.file(/(^|\/)watched\.csv$/i)[0];

    const target = diaryFile ?? ratingsFile ?? watchedFile;
    if (!target) {
      throw new Error(
        'ZIP arşivi içinde diary.csv, ratings.csv veya watched.csv bulunamadı.'
      );
    }

    const csvText = await target.async('string');
    const entries = parseCsvText(csvText);
    return analyzeLetterboxdEntries(entries, `${file.name} (${target.name.split('/').pop()})`);
  }

  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const entries = parseCsvText(text);
    return analyzeLetterboxdEntries(entries, file.name);
  }

  throw new Error('Desteklenmeyen dosya türü. Lütfen Letterboxd .zip veya .csv dosyası seçin.');
}

export function getDemoLetterboxdAnalysis(): LetterboxdAnalysisResult {
  return analyzeLetterboxdEntries(DEMO_LETTERBOXD_ENTRIES, 'Demo Sinefil Arşivi', true, false);
}
