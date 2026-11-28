import Papa from 'papaparse';
import type {
  GoodreadsAnalysisResult,
  GoodreadsAuthorStat,
  GoodreadsBookEntry,
  GoodreadsDnaAxis,
} from './types';

interface RawGoodreadsRow {
  Title?: string;
  Author?: string;
  'My Rating'?: string;
  'Number of Pages'?: string;
  'Original Publication Year'?: string;
  'Year Published'?: string;
  'Date Read'?: string;
  'Exclusive Shelf'?: string;
}

const DEMO_GOODREADS_BOOKS: GoodreadsBookEntry[] = [
  { title: 'Suç ve Ceza', author: 'Fyodor Dostoevsky', rating: 5, pages: 671, yearPublished: 1866, dateRead: '2024-01-18', shelf: 'read' },
  { title: 'Karamazov Kardeşler', author: 'Fyodor Dostoevsky', rating: 5, pages: 824, yearPublished: 1880, dateRead: '2024-02-25', shelf: 'read' },
  { title: 'Yeraltından Notlar', author: 'Fyodor Dostoevsky', rating: 5, pages: 160, yearPublished: 1864, dateRead: '2024-03-08', shelf: 'read' },
  { title: 'Yabancı', author: 'Albert Camus', rating: 5, pages: 123, yearPublished: 1942, dateRead: '2024-03-19', shelf: 'read' },
  { title: 'Veba', author: 'Albert Camus', rating: 4, pages: 308, yearPublished: 1947, dateRead: '2024-04-12', shelf: 'read' },
  { title: 'Dava', author: 'Franz Kafka', rating: 5, pages: 255, yearPublished: 1925, dateRead: '2024-05-03', shelf: 'read' },
  { title: 'Dönüşüm', author: 'Franz Kafka', rating: 4, pages: 96, yearPublished: 1915, dateRead: '2024-05-14', shelf: 'read' },
  { title: 'Kürk Mantolu Madonna', author: 'Sabahattin Ali', rating: 5, pages: 160, yearPublished: 1943, dateRead: '2024-06-02', shelf: 'read' },
  { title: 'İçimizdeki Şeytan', author: 'Sabahattin Ali', rating: 4, pages: 268, yearPublished: 1940, dateRead: '2024-06-21', shelf: 'read' },
  { title: 'Ficciones', author: 'Jorge Luis Borges', rating: 5, pages: 174, yearPublished: 1944, dateRead: '2024-07-11', shelf: 'read' },
  { title: 'Dune', author: 'Frank Herbert', rating: 5, pages: 688, yearPublished: 1965, dateRead: '2024-08-15', shelf: 'read' },
  { title: 'Mülksüzler', author: 'Ursula K. Le Guin', rating: 5, pages: 387, yearPublished: 1974, dateRead: '2024-09-09', shelf: 'read' },
  { title: '1984', author: 'George Orwell', rating: 4, pages: 328, yearPublished: 1949, dateRead: '2024-10-04', shelf: 'read' },
  { title: 'Kara Kitap', author: 'Orhan Pamuk', rating: 4, pages: 454, yearPublished: 1990, dateRead: '2024-11-12', shelf: 'read' },
  { title: 'Saatleri Ayarlama Enstitüsü', author: 'Ahmet Hamdi Tanpınar', rating: 5, pages: 382, yearPublished: 1961, dateRead: '2024-12-19', shelf: 'read' },
  { title: 'Sahilde Kafka', author: 'Haruki Murakami', rating: 4, pages: 505, yearPublished: 2002, dateRead: '2025-01-22', shelf: 'read' },
  { title: 'Üç Cisim Problemi', author: 'Cixin Liu', rating: 4, pages: 416, yearPublished: 2008, dateRead: '2025-02-17', shelf: 'read' },
  { title: 'Sapiens', author: 'Yuval Noah Harari', rating: 3, pages: 443, yearPublished: 2011, dateRead: '2025-03-14', shelf: 'read' },
];

function clamp(n: number): number {
  return Math.max(5, Math.min(100, Math.round(n)));
}

export function analyzeGoodreadsEntries(
  entries: GoodreadsBookEntry[],
  sourceLabel: string,
  isDemo = false
): GoodreadsAnalysisResult {
  const readBooks = entries.filter((b) => !b.shelf || b.shelf.toLowerCase() === 'read');
  const pool = readBooks.length > 0 ? readBooks : entries;

  if (pool.length === 0) {
    throw new Error('Geçerli kitap kaydı bulunamadı. Goodreads CSV dosyasını kontrol edin.');
  }

  const withPages = pool.filter((b): b is GoodreadsBookEntry & { pages: number } => b.pages !== null && b.pages > 0);
  const totalPages = withPages.reduce((s, b) => s + b.pages, 0);
  const avgPages = withPages.length > 0 ? Math.round(totalPages / withPages.length) : null;

  const rated = pool.filter((b): b is GoodreadsBookEntry & { rating: number } => b.rating !== null && b.rating > 0);
  const averageRating =
    rated.length > 0
      ? Math.round((rated.reduce((s, b) => s + b.rating, 0) / rated.length) * 100) / 100
      : null;
  const fiveStarCount = rated.filter((b) => b.rating === 5).length;

  const thickest = [...withPages].sort((a, b) => b.pages - a.pages)[0];
  const thickestBook = thickest ? { title: thickest.title, pages: thickest.pages } : null;

  const ratingDistribution = [1, 2, 3, 4, 5].map((stars) => ({
    stars,
    count: rated.filter((b) => b.rating === stars).length,
  }));

  const authorMap = new Map<string, { count: number; sum: number; rated: number }>();
  const yearMap = new Map<string, number>();
  let classicCount = 0;

  for (const b of pool) {
    if (b.author) {
      const a = authorMap.get(b.author) ?? { count: 0, sum: 0, rated: 0 };
      a.count += 1;
      if (b.rating && b.rating > 0) {
        a.sum += b.rating;
        a.rated += 1;
      }
      authorMap.set(b.author, a);
    }
    if (b.dateRead && /^\d{4}/.test(b.dateRead)) {
      const y = b.dateRead.slice(0, 4);
      yearMap.set(y, (yearMap.get(y) ?? 0) + 1);
    }
    if (b.yearPublished && b.yearPublished < 2000) {
      classicCount += 1;
    }
  }

  const topAuthors: GoodreadsAuthorStat[] = Array.from(authorMap.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([author, d]) => ({
      author,
      count: d.count,
      avgRating: d.rated > 0 ? Math.round((d.sum / d.rated) * 10) / 10 : null,
    }));

  const yearlyActivity = Array.from(yearMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([year, count]) => ({ year, count }));

  const topYearEntry = [...yearlyActivity].sort((a, b) => b.count - a.count)[0] ?? null;
  const classicPct = pool.length > 0 ? (classicCount / pool.length) * 100 : 0;

  const dna: GoodreadsDnaAxis[] = [
    {
      label: 'Okuma Hacmi',
      score: clamp(Math.log10(pool.length + 1) * 45),
      detail: `${pool.length} kitap`,
    },
    {
      label: 'Sayfa Derinliği',
      score: clamp(avgPages ? (avgPages / 500) * 100 : 50),
      detail: avgPages ? `Ort. ${avgPages} sf` : '—',
    },
    {
      label: 'Seçicilik',
      score: clamp(averageRating !== null ? (5.3 - averageRating) * 42 : 50),
      detail: averageRating !== null ? `Ort. ${averageRating.toFixed(2)}★` : '—',
    },
    {
      label: 'Klasik Bağlılığı',
      score: clamp(classicPct),
      detail: `%${Math.round(classicPct)} <2000`,
    },
    {
      label: 'Yazar Sadakati',
      score: clamp(topAuthors[0] ? topAuthors[0].count * 25 : 25),
      detail: topAuthors[0] ? `${topAuthors[0].author.split(' ').pop()} (${topAuthors[0].count})` : '—',
    },
  ];

  const favorites = pool.filter((b) => b.rating === 5).slice(0, 6);

  return {
    sourceLabel,
    isDemo,
    totalBooksRead: pool.length,
    totalPages,
    avgPages,
    averageRating,
    fiveStarCount,
    thickestBook,
    topYear: topYearEntry,
    ratingDistribution,
    topAuthors,
    yearlyActivity,
    dna,
    favorites,
  };
}

export async function parseGoodreadsCsv(file: File): Promise<GoodreadsAnalysisResult> {
  if (!file.name.toLowerCase().endsWith('.csv')) {
    throw new Error('Lütfen Goodreads dışa aktarımından indirdiğiniz .csv dosyasını seçin.');
  }

  const text = await file.text();
  const parsed = Papa.parse<RawGoodreadsRow>(text, { header: true, skipEmptyLines: true });
  const entries: GoodreadsBookEntry[] = [];

  for (const r of parsed.data) {
    const title = (r.Title ?? '').trim();
    if (!title) continue;
    const author = (r.Author ?? '').trim();
    const ratingNum = r['My Rating'] ? Number.parseInt(r['My Rating'], 10) : 0;
    const pagesNum = r['Number of Pages'] ? Number.parseInt(r['Number of Pages'], 10) : NaN;
    const pubRaw = r['Original Publication Year'] || r['Year Published'] || '';
    const pubNum = pubRaw ? Number.parseInt(pubRaw, 10) : NaN;
    const dateRead = (r['Date Read'] ?? '').trim().replace(/\//g, '-') || null;
    const shelf = (r['Exclusive Shelf'] ?? 'read').trim();

    entries.push({
      title,
      author,
      rating: ratingNum >= 1 && ratingNum <= 5 ? ratingNum : null,
      pages: Number.isFinite(pagesNum) && pagesNum > 0 ? pagesNum : null,
      yearPublished: Number.isFinite(pubNum) && pubNum > 0 ? pubNum : null,
      dateRead,
      shelf,
    });
  }

  return analyzeGoodreadsEntries(entries, file.name, false);
}

export function getDemoGoodreadsAnalysis(): GoodreadsAnalysisResult {
  return analyzeGoodreadsEntries(DEMO_GOODREADS_BOOKS, 'Demo Kitaplık Arşivi', true);
}
