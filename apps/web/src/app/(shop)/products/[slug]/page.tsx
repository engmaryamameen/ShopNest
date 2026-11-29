import Link from 'next/link';
import { ProductDescription } from '@/components/product/product-description';
import { notFound } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { ProductDetailResponse } from '@/lib/api-types';
import { StarRating } from '@/components/product/star-rating';
import { OffersList } from '@/components/product/offers-list';
import { ReviewsSection } from '@/components/product/reviews-section';
import { ProductGallery } from '@/components/product/product-gallery';
import { ProductWishlistHeart } from '@/components/product/product-wishlist-heart';
import { ProductPurchaseOptions } from '@/components/product/product-purchase-options';
import { ProductSectionNav } from '@/components/product/product-section-nav';
export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams?: Promise<{ reviewsPage?: string }> }) {
  const { slug } = await params;
  const requestedPage = Number((await searchParams)?.reviewsPage ?? 1);
  const reviewsPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  let product: ProductDetailResponse;
  try {
    product = await api.getProduct(slug);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const grouped = new Map<string, NonNullable<ProductDetailResponse['contentAttributes']>>();
  const highlights = (product.contentAttributes ?? []).filter(attribute => attribute.groupName === 'Highlights').flatMap(attribute => Array.isArray(attribute.value) ? attribute.value : typeof attribute.value === 'string' ? [attribute.value] : []).filter(highlight => !product.description.includes(highlight));
  for (const attribute of product.contentAttributes ?? []) if (attribute.groupName !== 'Highlights') grouped.set(attribute.groupName, [...(grouped.get(attribute.groupName) ?? []), attribute]);
  const mappedLabels = new Set((product.contentAttributes ?? []).map(attribute => attribute.label.toLowerCase()));
  const legacyAttributes = product.attributes.filter(attribute => !mappedLabels.has(attribute.name.toLowerCase()));
  const hasSpecifications = grouped.size > 0 || legacyAttributes.length > 0;
  const attributionTitle = product.sourceAttributions?.every(item => item.license.includes('CC BY 4.0'))
    ? 'Dataset & License Attribution (CC BY 4.0)' : 'Dataset & License Attribution';
  const airCirculatorFeatures = /air circulator/i.test(product.name) && /speed settings/i.test(product.description)
    ? [
      { title: '7-Inch Air Circulator', copy: 'Compact design ideal for tabletop or floor placement', symbol: '↗' },
      { title: '3-Speed Controls', copy: 'Easy-access back-mounted speed dial', symbol: 'Ⅲ' },
      { title: '90° Variable Tilt Head', copy: 'Precision directional airflow adjustment', symbol: '⤴' },
      { title: 'Whole-Room Circulation', copy: 'Boosts airflow efficiency in small to medium spaces', symbol: '◎' },
    ] : null;
  return (
    <div className="mx-auto max-w-full">
      <nav aria-label="Breadcrumb" className="mb-6 text-xs font-medium leading-relaxed text-[#8f8f8f] sm:mb-8 sm:text-sm">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li><Link href="/" className="hover:text-[var(--shopnest-action)] hover:underline">Home</Link></li>
          <li aria-hidden="true" className="text-slate-400">›</li>
          <li><Link href="/shop" className="hover:text-[var(--shopnest-action)] hover:underline">Shop</Link></li>
          {product.category && <><li aria-hidden="true" className="text-slate-400">›</li><li><Link href={`/shop?category=${encodeURIComponent(product.category.slug)}`} className="hover:text-[var(--shopnest-action)] hover:underline">{product.category.name}</Link></li></>}
          <li aria-hidden="true" className="text-slate-400">›</li>
          <li aria-current="page" className="break-words text-[#292929]">{product.name}</li>
        </ol>
      </nav>
      <div className="grid items-start gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <ProductGallery name={product.name} images={product.images} />
        <div className="min-w-0 md:py-1">
          <div className="flex items-center justify-between gap-4">
            <p className="min-w-0 text-sm font-semibold text-[#0077b6]">{[product.brand?.name, product.category?.name].filter(Boolean).join(' · ')}</p>
            <ProductWishlistHeart productId={product.id} slug={product.slug} />
          </div>
          <h1 className="mt-3 font-[family-name:var(--font-jakarta)] text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-slate-950 sm:text-[32px]">{product.name}</h1>
          <div className="mt-2">
            <StarRating average={product.ratingAverage} count={product.ratingCount} />
          </div>
          <ProductPurchaseOptions product={product} />
          <section aria-labelledby="product-details-heading" className="mt-9 border-t border-slate-100 pt-6">
            <h2 id="product-details-heading" className="text-xl font-semibold text-gray-900">Product details</h2>
            <ProductSectionNav sections={[
              { id: 'product-description', label: 'Description' },
              ...(hasSpecifications ? [{ id: 'specifications', label: 'Specifications' }] : []),
              ...(product.offers.length > 1 ? [{ id: 'sellers', label: 'Sellers' }] : []),
              { id: 'reviews', label: 'Ratings & reviews' },
            ]} />
            <div id="product-description" className="scroll-mt-[220px] pt-6"><h3 className="mb-4 font-semibold text-gray-900">Description</h3>{airCirculatorFeatures ? <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">{airCirculatorFeatures.map(feature => <article key={feature.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"><span aria-hidden="true" className="mb-3 grid size-10 place-items-center rounded-xl bg-[#EFF6FF] text-xl font-bold text-[#1D5DF6]">{feature.symbol}</span><h4 className="font-bold text-slate-950">{feature.title}</h4><p className="mt-1.5 text-sm leading-6 text-slate-600">{feature.copy}</p></article>)}</div> : <ProductDescription className="leading-relaxed text-gray-600" value={product.description} />}{highlights.length > 0 && <div className="mt-6"><h3 className="mb-3 font-semibold text-gray-900">About this item</h3><ul className="list-disc space-y-2 pl-5 leading-relaxed text-gray-600">{highlights.map((highlight, index) => <li key={`${index}-${highlight}`}>{highlight}</li>)}</ul></div>}</div>
          {hasSpecifications && (
            <section id="specifications" className="mt-10 scroll-mt-[220px]">
              <h2 className="mb-4 text-xl font-semibold text-gray-900">Specifications</h2>
              <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">{grouped.size > 0 && [...grouped].map(([group, entries]) => <section key={group} className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-5"><h3 className="mb-3 text-base font-bold text-slate-900">{group}</h3><dl>{entries.map(entry => <div key={entry.id} className="flex min-w-0 justify-between gap-3 border-t border-slate-200/70 py-3 text-sm first:border-t-0"><dt className="min-w-0 font-medium text-slate-500">{entry.label}</dt><dd className="max-w-[55%] break-words text-right font-semibold tabular-nums text-slate-900">{Array.isArray(entry.value) ? entry.value.join(', ') : typeof entry.value === 'boolean' ? (entry.value ? 'Yes' : 'No') : String(entry.value)}{entry.unit ? ` ${entry.unit}` : ''}</dd></div>)}</dl></section>)}
              {legacyAttributes.length > 0 && <dl className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                {legacyAttributes.map((a) => (
                  <div key={a.slug} className="flex justify-between gap-3 border-b border-slate-200/70 py-3 text-sm last:border-b-0">
                    <dt className="font-medium text-slate-500">{a.name}</dt>
                    <dd className="break-words text-right font-semibold text-slate-900">{a.value}</dd>
                  </div>
                ))}
              </dl>}</div>
              {!!product.sourceAttributions?.length && <details className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"><summary className="cursor-pointer font-semibold text-slate-700">{attributionTitle}</summary><div className="mt-3 space-y-2 text-xs leading-5">{product.sourceAttributions.map(a => <p key={a.url}><a className="font-medium text-[#1D5DF6] underline" href={a.url} target="_blank" rel="noreferrer">{a.name}</a> · {a.license}</p>)}</div></details>}
            </section>
          )}
          {product.offers.length > 1 && (
            <section id="sellers" className="mt-10 scroll-mt-[220px]">
              <h2 className="mb-4 text-xl font-semibold text-gray-900">Available sellers</h2>
              <OffersList offers={product.offers} productUrl={`/products/${slug}`} product={{ name: product.name, imageUrl: product.imageUrl }} />
            </section>
          )}
          <ReviewsSection slug={slug} average={product.ratingAverage} product={product} page={reviewsPage} />
          </section>
        </div>
      </div>
    </div>
  );
}
