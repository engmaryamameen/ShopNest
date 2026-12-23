'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { CloseIcon } from '@/assets/icons';
import { api } from '@/lib/api';
import { useUserStore } from '@/store/user.store';
import { usePreviewDialog } from '@/components/product/use-preview-dialog';
import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';
import { FOCUS_RING } from '@/components/shop/nav/styles';

const sessionsKey = ['account-active-sessions'] as const;
function SessionsSkeleton() {
  return <SkeletonStatus label="Loading active sessions" className="divide-y divide-slate-100">{[0, 1, 2].map(key => <div key={key} aria-hidden="true" className="flex items-center gap-3 py-4"><Skeleton className="size-9 rounded-lg" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-44" /><Skeleton className="h-3 w-52 max-w-full" /></div><Skeleton className="h-9 w-16 rounded-lg" /></div>)}</SkeletonStatus>;
}
function formatWhen(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unavailable' : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
function DeviceIcon() { return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>; }

export function ActiveSessions() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const sessions = useQuery({ queryKey: sessionsKey, queryFn: () => api.listSessions(), enabled: open, staleTime: 30_000 });
  return <>
    <button type="button" onClick={() => setOpen(true)} className={`inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors duration-150 hover:border-slate-400 hover:bg-slate-50 ${FOCUS_RING}`}>Manage sessions{sessions.data && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs tabular-nums text-slate-600">{sessions.data.length}</span>}</button>
    {open && <SessionsDialog onClose={() => setOpen(false)} sessions={sessions.data} loading={sessions.isPending} error={sessions.isError} onRetry={() => void sessions.refetch()} onRefresh={() => void queryClient.invalidateQueries({ queryKey: sessionsKey })} />}
  </>;
}

function SessionsDialog({ onClose, sessions, loading, error, onRetry, onRefresh }: { onClose: () => void; sessions: Awaited<ReturnType<typeof api.listSessions>> | undefined; loading: boolean; error: boolean; onRetry: () => void; onRefresh: () => void }) {
  const dialog = usePreviewDialog();
  const router = useRouter();
  const queryClient = useQueryClient();
  const setUser = useUserStore(state => state.setUser);
  const [closing, setClosing] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const close = () => { if (closing || busy) return; setClosing(true); timer.current = setTimeout(onClose, 180); };
  async function signOut(id: string, current: boolean) {
    setBusy(true); setFailure(null);
    try {
      await api.revokeSession(id);
      if (current) { setUser(null); queryClient.clear(); onClose(); router.replace('/login'); router.refresh(); }
      else { queryClient.setQueryData<NonNullable<typeof sessions>>(sessionsKey, old => old?.filter(session => session.id !== id)); setConfirmId(null); onRefresh(); }
    } catch { setFailure('Could not sign out this device. Please try again.'); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} data-shop-modal data-closing={closing || undefined} aria-labelledby="active-sessions-title" onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }} className="fixed inset-0 m-auto max-h-[min(680px,calc(100dvh-48px))] w-[min(620px,calc(100vw-32px))] overflow-hidden rounded-2xl border-0 bg-white p-0 text-slate-900 shadow-[0_24px_80px_rgba(15,23,42,0.24)] outline-none backdrop:bg-slate-950/45">
    <div className="flex max-h-[min(680px,calc(100dvh-48px))] flex-col"><header className="flex shrink-0 items-start justify-between gap-4 px-5 pb-4 pt-5 sm:px-6 sm:pt-6"><div><h2 id="active-sessions-title" className="text-xl font-semibold leading-7">Active sessions</h2><p className="mt-1 text-sm leading-5 text-slate-600">Manage devices signed in to your account.</p></div><button type="button" autoFocus onClick={close} disabled={busy} aria-label="Close active sessions" className={`grid size-11 shrink-0 place-items-center rounded-full text-slate-500 transition-colors duration-150 hover:bg-slate-100 ${FOCUS_RING}`}><CloseIcon className="size-4" /></button></header>
      <div className="min-h-0 overflow-y-auto px-5 pb-6 sm:px-6">{loading ? <SessionsSkeleton /> : error ? <div role="alert" className="py-6"><p className="text-sm text-slate-700">Sessions couldn’t be loaded.</p><button type="button" onClick={onRetry} className={`mt-3 min-h-11 text-sm font-semibold text-sky-700 underline ${FOCUS_RING}`}>Try again</button></div> : sessions?.length ? <ul className="divide-y divide-slate-100">{sessions.map(session => <li key={session.id} className="py-4"><div className="flex items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600"><DeviceIcon /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="break-words text-sm font-semibold leading-[22px] text-slate-900">{session.label || 'Unknown device'}</p>{session.isCurrent && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">This device</span>}</div><p className="mt-1 break-all text-[13px] leading-5 text-slate-600">Last active <time dateTime={session.lastSeenAt}>{formatWhen(session.lastSeenAt)}</time>{session.ipAddress ? ` · ${session.ipAddress}` : ''}</p></div><button type="button" disabled={busy} onClick={() => { setConfirmId(session.id); setFailure(null); }} className={`min-h-11 shrink-0 rounded-lg px-2 text-sm font-semibold text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 ${FOCUS_RING}`}>Sign out</button></div>{confirmId === session.id && <div className="mt-3 rounded-lg bg-slate-50 p-3"><p className="text-sm leading-5 text-slate-700">{session.isCurrent ? 'This will sign you out on this device.' : 'This device will be signed out.'}</p>{failure && <p role="alert" className="mt-2 text-sm text-red-700">{failure}</p>}<div className="mt-2 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void signOut(session.id, session.isCurrent)} className={`min-h-11 rounded-lg px-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 ${FOCUS_RING}`}>{busy ? 'Signing out…' : 'Confirm sign out'}</button><button type="button" disabled={busy} onClick={() => { setConfirmId(null); setFailure(null); }} className={`min-h-11 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-200 ${FOCUS_RING}`}>Cancel</button></div></div>}</li>)}</ul> : <p className="py-6 text-sm text-slate-600">There are no active sessions.</p>}</div>
    </div>
  </dialog>;
}
