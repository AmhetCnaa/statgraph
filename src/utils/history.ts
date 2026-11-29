const STORAGE_KEY = 'statgraph_recent_profiles_v1';

type RecentMap = Record<string, string[]>;

function readAll(): RecentMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RecentMap) : {};
  } catch {
    return {};
  }
}

export function getRecentProfiles(module: string): string[] {
  return readAll()[module] ?? [];
}

export function saveRecentProfile(module: string, username: string): string[] {
  const clean = username.trim();
  if (!clean) return getRecentProfiles(module);
  const all = readAll();
  const prev = all[module] ?? [];
  const next = [clean, ...prev.filter((u) => u.toLowerCase() !== clean.toLowerCase())].slice(0, 4);
  all[module] = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore quota errors
  }
  return next;
}
