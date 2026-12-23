'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useUserStore } from '@/store/user.store';
import { recommendationTrackingAllowed } from './recommendation-attribution';

const PREFIX = 'shopnest.shopping-activity.v1';
const TTL = 24 * 60 * 60_000;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
type Entry = { value: string; at: number };
type Activity = { views: Entry[]; clicks: Entry[]; searches: Entry[] };
export type ShoppingContext = { enabled: boolean; viewedProductIds: string[]; clickedProductIds: string[]; searchTerms: string[] };
const EMPTY = JSON.stringify({ enabled: false, viewedProductIds: [], clickedProductIds: [], searchTerms: [] });
const listeners = new Set<() => void>();
const preferences = new Map<string, boolean>();
function notify() { listeners.forEach(listener => listener()); }
function scope() { return useUserStore.getState?.().user?.id ?? 'guest'; }
function key(account: string) { return `${PREFIX}.${account}`; }
function enabled(account: string) {
  if (!recommendationTrackingAllowed()) return false;
  if (preferences.has(account)) return preferences.get(account)!;
  try { return localStorage.getItem(`${key(account)}.enabled`) !== 'false'; } catch { return true; }
}
function read(account: string): Activity {
  const empty: Activity = { views: [], clicks: [], searches: [] };
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(key(account)) ?? '{}');
    if (!parsed || typeof parsed !== 'object') return empty;
    for (const field of ['views', 'clicks', 'searches'] as const) {
      const values = (parsed as Partial<Activity>)[field];
      empty[field] = Array.isArray(values) ? values.filter(item => item && typeof item.value === 'string' && (field === 'searches' ? item.value.length <= 80 : UUID.test(item.value)) && typeof item.at === 'number' && item.at <= Date.now() && item.at > Date.now() - TTL).slice(field === 'searches' ? -5 : -12) : [];
    }
  } catch { /* Storage is optional. */ }
  return empty;
}
export function recordShoppingActivity(type: keyof Activity, value: string) {
  if (typeof window !== 'undefined' && /^\/(admin|vendor)(\/|$)/.test(window.location.pathname)) return;
  const account = scope();
  value = value.trim().slice(0, 80);
  if (!enabled(account) || !value || (type !== 'searches' && !UUID.test(value))) return;
  try {
    const activity = read(account);
    activity[type] = [...activity[type].filter(item => item.value !== value), { value, at: Date.now() }].slice(type === 'searches' ? -5 : -12);
    sessionStorage.setItem(key(account), JSON.stringify(activity));
    notify();
  } catch { /* A blocked browser store never blocks shopping. */ }
}
export function shoppingContext(account = scope()): ShoppingContext {
  if (!enabled(account)) return { enabled: false, viewedProductIds: [], clickedProductIds: [], searchTerms: [] };
  const activity = read(account);
  return { enabled: true, viewedProductIds: activity.views.map(item => item.value), clickedProductIds: activity.clicks.map(item => item.value), searchTerms: activity.searches.map(item => item.value) };
}
export function setShoppingPersonalization(value: boolean) {
  preferences.set(scope(), value);
  try {
    localStorage.setItem(`${key(scope())}.enabled`, String(value));
    if (!value) sessionStorage.removeItem(key(scope()));
  } catch { /* Preferences are best effort when storage is blocked. */ }
  notify();
}
export function clearShoppingActivity() {
  try { sessionStorage.removeItem(key(scope())); } catch { /* Optional storage. */ }
  notify();
}
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function useShoppingContext() {
  const account = useUserStore(state => state.user?.id ?? 'guest');
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const snapshot = useSyncExternalStore(subscribe, () => JSON.stringify(shoppingContext(account)), () => EMPTY);
  const context = useMemo(() => JSON.parse(snapshot) as ShoppingContext, [snapshot]);
  return { context, scope: account, ready };
}
