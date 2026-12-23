# Recommendations

One TypeScript engine serves product pages, previews, the cart and home discovery. It fits TF-IDF on public catalog text offline, then resolves current published products, active categories, approved sellers, stock and ShopNest's existing price/tax/promotion calculation at request time. No external AI service or additional runtime is required.

## Ranking and shopping context

- Similar products use weighted title, description, category, brand, type and descriptive attributes. Explicit product audiences must be compatible; shared seller branding alone cannot establish similarity. Canonical and near-identical imports are deduplicated.
- Recent views, clicks and completed searches stay in account-separated browser session storage for 24 hours, bounded to 12 views, 12 clicks and five searches. The server retrieves the current cart and the signed-in buyer's own eligible purchases from the last 180 days. Request bodies cannot choose an account.
- Similar/cart suggestions retain 85% catalog relevance with a 15% activity rerank. Home discovery blends ranks from activity seeds and limits department/seller repetition when alternatives exist. Purchased/cart products are excluded from discovery. These activity weights are explicit rules, not learned customer-behavior coefficients.
- Without activity, home discovery shows available catalog products without claiming personalization. Missing, corrupt, stale or incompatible models use a bounded category/attribute fallback. Empty results stay empty when no suitable products exist.
- Browse context is not persisted in a new database table. The shopper can pause personalization or clear recent activity in Account → Personal details; the home page contains only the product recommendations. DNT/GPC suppress personalization and recommendation measurements. Account identity, precise addresses and raw searches are absent from model artifacts and recommendation measurements.

## Operations

Only `RECOMMENDATIONS_MODE` (`tfidf`, `baseline`, `off`) and optional `RECOMMENDATIONS_MODEL_DIR` are configured. Both have defaults; there are no new credentials. Model freshness is seven days, browser limits and measurement retention are code constants.

From the repository root, after compiling the API:

```sh
pnpm --filter @shopnest/api build
pnpm --filter @shopnest/api recommendations build
pnpm --filter @shopnest/api recommendations list
pnpm --filter @shopnest/api recommendations rollback
pnpm --filter @shopnest/api recommendations activate VERSION
pnpm --filter @shopnest/api recommendations evaluate --judgments /absolute/path/judgments.json
```

Builds hold one exclusive file lock, save immutable releases and atomically update the active/previous manifest. Rebuilding an unchanged catalog creates a fresh release. The CLI uses the API's compiled implementation. In the API container, run `node --experimental-strip-types scripts/recommendations.mts build` with its existing database environment. Keep the model directory on durable storage and rebuild after catalog changes or before the freshness window expires; multiple API instances must receive the same artifacts. Without a model, the API remains functional through its fallback.

`/admin/recommendations` shows model coverage, per-process ranking latency and 30-day interaction counts. One additive measurement table records served recommendation context, visible impressions, clicks, successful cart adds and actual order-line attribution. A recommendation must be at least 50% visible for one second to count an impression. Cart/order attribution follows successful commerce operations and is deduplicated. Cancelled/refunded lines and unpaid card orders do not count as purchases. Optional measurement failures never fail cart or checkout operations. Measurements expire after 30 days.

## Verification — 23 December 2026

- API: 83 suites / 683 unit tests passed. Web: 73 suites / 308 tests passed. API/web type checks and an isolated API production compilation passed.
- Three real PostgreSQL integration flows passed in a dedicated disposable database with all 26 migrations applied from scratch: live eligibility and pricing constraints; account isolation/privacy/refunds; genuine cart/checkout attribution, retries and order/seller-order cancellation. No customer checkout was submitted in the real local catalog.
- Browser: product-page and preview recommendations, cart suggestions, successful add/remove with the original four-item cart restored, keyboard personalization pause/resume and admin diagnostics checked. Desktop screenshots retained locally. Mobile admin layout and storefront document-width checks passed; viewport screenshot capture was inconsistent, so a full mobile visual sign-off is still needed.
- Active catalog build: 339 products, 4,010 features, 329 products with candidates (97.1%), 7,409 candidate relationships. All candidate lists passed ID uniqueness, self-exclusion and department-boundary checks. This is structural coverage, not accuracy.
- Seven hand-reviewed local product-family queries: Recall@6 **97.6%**, NDCG@6 **94.3%**; category baseline **89.3%** / **86.4%**. These small subjective labels cover watches, fans, masks, headsets, formal shoes and granola. They evaluate catalog similarity only and cannot establish general shopper accuracy or conversion uplift. Real temporal evaluation and a randomized comparison require genuine post-launch usage; manual developer activity is not such evidence.

Local service timings, including bounded view/click/search context, live eligibility and price calculation:

| Placement | First model read | Warm median | Warm p95 |
| --- | ---: | ---: | ---: |
| Product | 121.8 ms | 53.8 ms | 64.6 ms |
| Cart | 95.8 ms | 38.2 ms | 47.9 ms |
| Home discovery | 86.3 ms | 33.7 ms | 41.4 ms |

Each warm sample comprises ten sequential calls on the local development machine; first reads use an already established database connection. These are service timings, not network latency or a production load test. The final offline build took 1.25 seconds (400 ms retrieval, 779 ms fitting). Profiling removed unconditional fallback scans and unnecessary hydration of sales signals; fallback retrieval is capped at 180 rows and candidate hydration at 240 products.

Remaining practical limits: postal-code filtering applies when a selected address supplies a postal code; checkout performs final fulfillment validation. Sparse catalog metadata limits similarity quality. No collaborative filtering, embeddings, vector database, behavioral training pipeline or claimed uplift has been added without evidence that it is needed.
