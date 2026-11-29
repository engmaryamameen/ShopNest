'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { HeartIcon } from '@/assets/icons';
import { api, ApiError } from '@/lib/api';

export function ProductWishlistHeart({ productId, slug }: { productId: string; slug: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadFailed(false);
    setError('');
    setSaved(false);
    api.listWishlist().then(items => { if (active) setSaved(items.some(item => item.id === productId)); }).catch(err => {
      if (active && !(err instanceof ApiError && err.status === 401)) { setLoadFailed(true); setError('Could not load your wishlist. Refresh to try again.'); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [productId]);

  async function toggle() {
    setPending(true);
    setError('');
    try {
      if (saved) await api.removeFromWishlist(productId);
      else await api.addToWishlist(productId);
      setSaved(!saved);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.push(`/login?returnTo=${encodeURIComponent(`/products/${slug}`)}`, { scroll: false });
      else setError(err instanceof Error ? err.message : 'Could not update your wishlist.');
    } finally { setPending(false); }
  }

  return <div className="shrink-0 text-right">
    <button type="button" onClick={toggle} disabled={loading || pending || loadFailed} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'} aria-pressed={saved} className="inline-flex size-11 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-50 hover:text-[var(--shopnest-action)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] disabled:opacity-50">
      <HeartIcon className={`size-6 ${saved ? 'fill-current text-[var(--shopnest-action)]' : ''}`} />
    </button>
    {error && <p role="alert" className="max-w-48 text-xs text-red-700">{error}</p>}
  </div>;
}
