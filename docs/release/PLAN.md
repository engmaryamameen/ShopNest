# ShopNest release status

## Product import and content

- Existing imported products are left unchanged. Admins can edit them manually or explicitly use the saved-source remap control; no automatic backfill runs.
- New Amazon Berkeley Objects and licensed historical Amazon metadata imports create ordinary ShopNest catalog products. Their supported description, images, category, brand, typed grouped attributes, original measurement values and units, and saved source metadata flow through the import transaction. The same grouped fields are available when an admin or seller creates a product.
- Historical Amazon written-review import is out of the current import flow. The available local review exports had no exact product-ID overlap with the Berkeley Beauty products the user imported, so showing an opt-in checkbox promised an outcome those imports could not deliver. ShopNest's own purchase-verified review flow remains available.
- Source-provided bullet points now become editable highlights on the product page. Size, style, power, materials, and other supplied attributes are grouped into specifications. Source-provided Best Sellers Rank may be shown as an item detail; it is not generated when absent.
- A product without offered price or stock remains a draft until an administrator configures and publishes an offer; historical source prices are not treated as current ShopNest prices.
- Uncommitted schema changes from guest checkout through product content are consolidated in `0023_shopnest_release/migration.sql`. Neither historical review nor source rating tables exist in this migration or `schema.prisma`; customer ratings come from ShopNest reviews. Apply migrations with `pnpm --filter @shopnest/api exec prisma migrate deploy` and regenerate the Prisma client when setting up the application.
- The product page's right column now presents offer price and discount, live stock and seller badges, a quantity and cart action cluster, sticky section navigation, saved description points in two open columns, grouped specifications without cards, and the six review eligibility states. Source and license credits sit in a quiet disclosure below the product content. The fan product uses its saved model and measurements. Product list ratings continue to use ShopNest reviews.
- Product badges now use one reusable icon and color system. Catalog responses batch real delivered sales and unique active cart counts by product; cart responses exclude the current cart. The cart drawer, header preview, cart page, and checkout show the same compact signals. Product and cart queries refresh every 20 seconds while viewed. Checkout still validates available stock under a conditional database update before decrementing it. Thresholds are configurable in the API environment.
- The product detail page and preview now share the same hero, buy box, gallery, and specification styling. Description, Specifications, and Ratings & reviews have one divider between major sections; individual specification groups have no rules. Related items and other products from the seller appear below the detail page, with duplicate recommendations removed.
- The page and preview render description, highlights, specifications, seller offers, review content, and source attribution through shared components. The preview loads the same 20 review entries as the page, keeps its title and section tabs in one fixed header, and no longer links away to the product page. Live cart activity uses the same blue basket icon as the review eligibility prompt and names the shopper count directly.

## Evidence

- API and web type checks passed on 2026-11-29. API unit suite: 77 suites and 638 tests passed. Web unit suite: 63 suites and 271 tests passed.
- A fresh disposable PostgreSQL database applied all 23 migrations after the final edit. It contained `ProductContentAttribute` and neither `ProductExternalRating` nor `ProductExternalReview`. The unused source rating table was also dropped from local `shopnest_dev`.
- The disposable database was removed. Local `shopnest_dev` migration history was aligned to `0023_shopnest_release`; Prisma reports it up to date.
- The fan page was inspected in the local browser at desktop and mobile widths. The mobile purchase controls and review banner fit the viewport; saved description points and open specification fields remain readable, and section tabs scroll below the sticky store header.
- Complete `All_Beauty`, `Amazon_Fashion`, and `Health_and_Personal_Care` review exports were checked against local Berkeley product IDs. The Beauty batches had no parent or variant ASIN overlap, including across all 110 locally cached US Beauty/Abis Beauty products. No review rows were attached to unrelated products. The local review export setting and downloaded files were removed when the opt-in flow was withdrawn.

## Remaining work

- Historical Amazon written reviews can be reconsidered only with a permitted source whose exact product IDs match ShopNest products. The current local database has no historical review or source rating table. Native ShopNest reviews continue to require purchase eligibility.
- The current metadata integrations do not supply licensed playable product videos, customer review media, warranty commitments, rating distributions, or source review insights. These should remain absent rather than be invented or shown as ShopNest guarantees.
- A live payment provider still requires its own credentials and end-to-end launch verification. Test-provider behavior is separate from live readiness.
- Full role-based browser journeys and final release verification across checkout, fulfillment, returns, and support remain to be completed before launch.
