'use client';

import { useQueryClient } from '@tanstack/react-query';
import { AdminSwitch } from '@/components/ui/admin-form';
import { useToast } from '@/components/ui/toast';
import { clearShoppingActivity, setShoppingPersonalization, useShoppingContext } from '@/lib/shopping-activity';
import { FOCUS_RING } from '@/components/shop/nav/styles';
import { recommendationTrackingAllowed } from '@/lib/recommendation-attribution';

export function RecommendationPreferences() {
  const { context, ready } = useShoppingContext();
  const queryClient = useQueryClient();
  const notify = useToast();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['recommendations'] });
  const privacyAllowed = ready && recommendationTrackingAllowed();

  return <section aria-labelledby="shopping-preferences-heading" className="mt-8 border-t border-slate-100 pt-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0"><h2 id="shopping-preferences-heading" className="text-base font-semibold leading-6 text-slate-950">Personalized recommendations</h2><p className="mt-1 text-sm leading-5 text-slate-600">Use your shopping activity to suggest products for you on this browser.</p></div>
      <AdminSwitch checked={context.enabled} disabled={!privacyAllowed} hideLabel label="Personalized recommendations" description={ready && !privacyAllowed ? 'Disabled by your browser’s privacy preference.' : undefined} onChange={value => { setShoppingPersonalization(value); refresh(); }} />
    </div>
    <button type="button" onClick={() => { clearShoppingActivity(); refresh(); notify({ title: 'Browsing history cleared', message: 'Your recent product views and searches have been cleared from this browser.', tone: 'success' }); }} className={`mt-3 min-h-11 rounded-sm text-sm font-semibold text-sky-800 hover:text-sky-950 hover:underline ${FOCUS_RING}`}>Clear recent browsing</button>
  </section>;
}
