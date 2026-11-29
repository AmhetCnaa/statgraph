const PRO_KEY = 'statgraph_pro_unlocked_v1';

const VALID_KEYS = new Set([
  'STATGRAPH-PRO-2026',
  'AMHETCNA-VIP',
  'STATGRAPH-VIP',
]);

export function isProUnlocked(): boolean {
  try {
    return localStorage.getItem(PRO_KEY) === 'true';
  } catch {
    return false;
  }
}

export function activateProKey(input: string): boolean {
  const normalized = input.trim().toUpperCase();
  if (VALID_KEYS.has(normalized)) {
    try {
      localStorage.setItem(PRO_KEY, 'true');
    } catch {
      // ignore
    }
    return true;
  }
  return false;
}

export function deactivatePro(): void {
  try {
    localStorage.removeItem(PRO_KEY);
  } catch {
    // ignore
  }
}
