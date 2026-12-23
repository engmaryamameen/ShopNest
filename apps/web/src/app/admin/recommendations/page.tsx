import Link from 'next/link';
import { cookies } from 'next/headers';
import { api } from '@/lib/api';

const label: Record<string, string> = {
  ready: 'Content model ready', missing_model: 'Using category fallback', invalid_model: 'Using category fallback', stale_model: 'Model needs a refresh',
  tfidf: 'Content ranking', baseline_selected: 'Category baseline selected', new_or_changed_product: 'New or updated product',
};
export default async function RecommendationsPage() {
  const diagnostics = await api.recommendationDiagnostics((await cookies()).toString()).catch(() => null);
  return <div className="space-y-8">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-bold text-slate-950">Recommendations</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">One catalog ranking engine powers similar products, product previews, cart discovery and the home page. Current seller offers, stock and pricing are checked before products are shown.</p></div>
      <Link href="/admin/recommendations" prefetch={false} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[var(--shopnest-action)]">Refresh</Link>
    </header>
    {!diagnostics ? <p role="status" className="text-sm text-slate-600">Recommendation measurements are temporarily unavailable. Refresh to try again.</p> : <>
      <section aria-labelledby="recommendation-model-heading" className="border-t border-slate-200 pt-6">
        <h2 id="recommendation-model-heading" className="text-base font-bold text-slate-950">Active model</h2>
        <dl className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
          {[['Status', diagnostics.mode === 'off' ? 'Recommendations disabled' : diagnostics.mode === 'baseline' ? 'Category baseline selected' : label[diagnostics.state] ?? diagnostics.state], ['Catalog products', diagnostics.documentCount.toLocaleString('en-US')], ['Products with candidates', diagnostics.candidateCoverage == null ? 'Not available' : `${(diagnostics.candidateCoverage * 100).toFixed(1)}%`], ['Last build', diagnostics.builtAt ? new Date(diagnostics.builtAt).toISOString().replace('T', ' ').slice(0, 19) + ' UTC' : 'No content model built']].map(([term, value]) => <div key={term}><dt className="text-sm text-slate-500">{term}</dt><dd className="mt-1 break-words text-base font-semibold text-slate-900">{value}</dd></div>)}
        </dl>
        {diagnostics.activeVersion && <p className="mt-5 break-all text-xs leading-5 text-slate-500">Version: {diagnostics.activeVersion} · {diagnostics.vocabularySize.toLocaleString('en-US')} text features</p>}
      </section>
      <section aria-labelledby="recommendation-runtime-heading" className="border-t border-slate-200 pt-6">
        <h2 id="recommendation-runtime-heading" className="text-base font-bold text-slate-950">Serving performance</h2>
        <p className="mt-2 text-sm text-slate-500">This API process since startup. Latency samples cover the latest {diagnostics.runtime.sampleCount} ranking requests, including live eligibility and price calculation.</p>
        <dl className="mt-5 flex flex-wrap gap-x-12 gap-y-5">{[['Requests', String(diagnostics.runtime.requests)], ['Median', diagnostics.runtime.p50Ms == null ? 'No requests yet' : `${diagnostics.runtime.p50Ms} ms`], ['95th percentile', diagnostics.runtime.p95Ms == null ? 'No requests yet' : `${diagnostics.runtime.p95Ms} ms`]].map(([term, value]) => <div key={term}><dt className="text-sm text-slate-500">{term}</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd></div>)}</dl>
        {Object.keys(diagnostics.runtime.strategies).length > 0 && <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">{Object.entries(diagnostics.runtime.strategies).map(([strategy, count]) => <li key={strategy}>{label[strategy] ?? strategy}: <span className="font-semibold tabular-nums">{count}</span></li>)}</ul>}
      </section>
      <section aria-labelledby="recommendation-context-heading" className="border-t border-slate-200 pt-6"><h2 id="recommendation-context-heading" className="text-base font-bold text-slate-950">Shopping activity</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">Personalization is {diagnostics.personalizationEnabled ? 'available' : 'disabled'}. Discovery blends current cart contents, verified account purchases from the last 180 days, and recent product views, clicks and searches. Browsing context stays in account-separated browser session storage for up to 24 hours. Similar-product placements keep 85% catalog relevance and at most 15% activity affinity. These are explicit ranking rules, not a model trained on customer behavior.</p></section>
      <section aria-labelledby="recommendation-measurements-heading" className="border-t border-slate-200 pt-6">
        <h2 id="recommendation-measurements-heading" className="text-base font-bold text-slate-950">Last {diagnostics.retentionDays} days</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">Impressions require at least half the product to be visible for one second. Cart adds follow successful quantity increases. Purchases are attributed to the latest recommendation add within 24 hours, excluding cancelled and refunded lines and unpaid card orders. These counts show activity, not proven sales uplift.</p>
        {diagnostics.measurements.length ? <div className="mt-5 overflow-x-auto"><table className="w-full text-left text-sm"><caption className="sr-only">Real recommendation interactions by model version</caption><thead className="border-b border-slate-200 text-slate-500"><tr>{['Model', 'Impressions', 'Clicks', 'Cart adds', 'Attributed purchases'].map(heading => <th key={heading} scope="col" className="whitespace-nowrap px-3 py-3 first:pl-0">{heading}</th>)}</tr></thead><tbody>{diagnostics.measurements.map(row => <tr key={row.modelVersion} className="border-b border-slate-100"><th scope="row" className="py-4 pr-3 font-medium">{row.modelVersion}</th>{[row.impressions, row.clicks, row.cartAdds, row.attributedPurchases].map((value, index) => <td key={index} className="px-3 py-4 tabular-nums">{value}</td>)}</tr>)}</tbody></table></div> : <p className="mt-5 py-6 text-sm text-slate-500">No recommendation interactions recorded yet. Measurements will appear as shoppers use the recommendations.</p>}
        <p className="mt-5 text-xs leading-5 text-slate-500">No names, emails, addresses, IP addresses or cross-site identifiers are stored here. Measurements expire after 30 days. Do Not Track and Global Privacy Control are respected.</p>
      </section>
    </>}
  </div>;
}
