import type { ReactNode } from 'react';
import type { ProductDetailResponse } from '@/lib/api-types';
import { ProductDescription } from './product-description';
import { ProductDescriptionPoints } from './product-description-points';
import { ProductSpecificationGroup } from './product-specification-group';
import { ProductSectionNav } from './product-section-nav';
import { OffersList } from './offers-list';

export function getProductDetailNavigation(product: ProductDetailResponse, prefix = '') {
  const mappedLabels = new Set((product.contentAttributes ?? []).map(attribute => attribute.label.toLowerCase()));
  const hasSpecifications = (product.contentAttributes ?? []).some(attribute => attribute.groupName !== 'Highlights') || product.attributes.some(attribute => !mappedLabels.has(attribute.name.toLowerCase()));
  return [
    { id: `${prefix}description`, label: 'Description' },
    ...(hasSpecifications ? [{ id: `${prefix}specifications`, label: 'Specifications' }] : []),
    ...(product.offers.length > 1 ? [{ id: `${prefix}sellers`, label: 'Sellers' }] : []),
    { id: `${prefix}reviews`, label: 'Ratings & reviews' },
  ];
}

export function ProductDetailSections({ product, reviews, prefix = '', scrollContainerId, showNav = true }: {
  product: ProductDetailResponse;
  reviews: ReactNode;
  prefix?: string;
  scrollContainerId?: string;
  showNav?: boolean;
}) {
  const grouped = new Map<string, NonNullable<ProductDetailResponse['contentAttributes']>>();
  const highlights = (product.contentAttributes ?? [])
    .filter(attribute => attribute.groupName === 'Highlights')
    .flatMap(attribute => Array.isArray(attribute.value) ? attribute.value : typeof attribute.value === 'string' ? [attribute.value] : [])
    .filter(highlight => !product.description.includes(highlight));
  for (const attribute of product.contentAttributes ?? []) {
    if (attribute.groupName !== 'Highlights') grouped.set(attribute.groupName, [...(grouped.get(attribute.groupName) ?? []), attribute]);
  }
  const mappedLabels = new Set((product.contentAttributes ?? []).map(attribute => attribute.label.toLowerCase()));
  const legacyAttributes = product.attributes.filter(attribute => !mappedLabels.has(attribute.name.toLowerCase()));
  const hasSpecifications = grouped.size > 0 || legacyAttributes.length > 0;
  const points = product.description.split(/\n\s*\n/).map(point => point.trim()).filter(Boolean);
  const showPoints = points.length > 1 && points.length <= 8 && points.every(point => point.length <= 160 && !/^[#>*-]\s/.test(point));
  const sectionId = (id: string) => `${prefix}${id}`;
  const scrollMargin = scrollContainerId ? 'scroll-mt-4' : 'scroll-mt-[220px]';

  return <section aria-labelledby={sectionId('product-details-heading')} className="mt-9 border-t border-slate-100 pt-6">
    <h2 id={sectionId('product-details-heading')} className="text-xl font-semibold text-gray-900">Product details</h2>
    {showNav && <ProductSectionNav scrollContainerId={scrollContainerId} sections={getProductDetailNavigation(product, prefix)} />}
    <div id={sectionId('description')} className={`${scrollMargin} pt-6`}>
      <h3 className="mb-4 font-semibold text-gray-900">Description</h3>
      {showPoints ? <ProductDescriptionPoints points={points} /> : <ProductDescription className="leading-relaxed text-gray-600" value={product.description} />}
      {highlights.length > 0 && <div className="mt-6"><h3 className="mb-3 font-semibold text-gray-900">About this item</h3><ul className="list-disc space-y-2 pl-5 leading-relaxed text-gray-600">{highlights.map((highlight, index) => <li key={`${index}-${highlight}`}>{highlight}</li>)}</ul></div>}
    </div>
    {hasSpecifications && <section id={sectionId('specifications')} className={`mt-10 ${scrollMargin} border-t border-gray-200 pt-8`}>
      <h2 className="mb-4 text-xl font-semibold text-gray-900">Specifications</h2>
      <div className="grid grid-cols-1 items-start gap-x-6 gap-y-7 md:grid-cols-2">
        {[...grouped].map(([group, entries]) => <ProductSpecificationGroup key={group} group={group} entries={entries} />)}
        {legacyAttributes.length > 0 && <section className="min-w-0"><h3 className="mb-3 text-base font-bold text-slate-900">Other details</h3><dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">{legacyAttributes.map(attribute => <div key={attribute.slug} className="min-w-0"><dt className="text-[13px] font-medium leading-5 text-slate-500">{attribute.name}</dt><dd className="mt-0.5 break-words text-base font-semibold leading-6 text-slate-900">{attribute.value}</dd></div>)}</dl></section>}
      </div>
    </section>}
    {product.offers.length > 1 && <section id={sectionId('sellers')} className={`mt-10 ${scrollMargin}`}><h2 className="mb-4 text-xl font-semibold text-gray-900">Available sellers</h2><OffersList offers={product.offers} productUrl={`/products/${product.slug}`} product={{ name: product.name, imageUrl: product.imageUrl }} /></section>}
    {reviews}
    {!!product.sourceAttributions?.length && <details className="mt-10 border-t border-slate-100 pt-5 text-xs leading-5 text-slate-500">
      <summary className="w-fit cursor-pointer font-medium hover:text-slate-700">Product data sources and licenses</summary>
      <div className="mt-3 space-y-2">{product.sourceAttributions.map(attribution => <p key={attribution.url}><a href={attribution.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{attribution.name}</a>{' · '}{attribution.license.includes('CC BY 4.0') ? <><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline underline-offset-2">CC BY 4.0</a>. Product metadata normalized for ShopNest; images retained as supplied.</> : attribution.license}</p>)}</div>
    </details>}
  </section>;
}
