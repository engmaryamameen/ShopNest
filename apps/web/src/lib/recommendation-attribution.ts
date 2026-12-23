const KEY = 'shopnest.recommendation-attribution.v1';
const TTL = 30 * 60_000;
type Attribution = { path: string; token: string; expiresAt: number };

export function recommendationTrackingAllowed() {
  return typeof navigator !== 'undefined' && navigator.doNotTrack !== '1' && !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
}
/** Short-lived context only after an explicit recommendation interaction.
 * No user identifiers or browsing history; blocked storage never blocks shopping. */
export function rememberRecommendation(path: string, token: string | null | undefined) {
  if (!token || !recommendationTrackingAllowed()) return;
  try {
    const previous = read();
    sessionStorage.setItem(KEY, JSON.stringify([...previous.filter(item => item.path !== path), { path, token, expiresAt: Date.now() + TTL }].slice(-20)));
  } catch { /* Optional attribution. */ }
}
function read(): Attribution[] {
  const value: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
  if (!Array.isArray(value)) return [];
  return value.filter((item: Partial<Attribution>) => typeof item.path === 'string' && typeof item.token === 'string' && item.token.length <= 8192 && typeof item.expiresAt === 'number' && item.expiresAt > Date.now() && item.expiresAt <= Date.now() + TTL) as Attribution[];
}
export function recommendationTokenFor(path: string): string | undefined {
  if (!recommendationTrackingAllowed()) return;
  try { return read().find(item => item.path === path)?.token; }
  catch { return; }
}
