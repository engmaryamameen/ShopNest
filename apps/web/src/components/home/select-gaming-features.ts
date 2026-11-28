import type { ProductCardData } from '@/components/product/product.types';
import type { HeroCollectionItem } from './hero-features.types';
import { selectHeroCollectionProducts } from './select-hero-collection-products';

const gamingSelections = [
  { label: 'Headsets', match: /\bheadset\b/i },
  { label: 'Controller', match: /\b(?:wired|wireless) controller\b/i },
  { label: 'Charging docks', match: /\bcharging (?:station|dock)\b/i },
  { label: 'Charge kit', match: /\bplay and charge kit\b/i },
];

export function selectGamingFeatures(products: ProductCardData[]): HeroCollectionItem[] {
  return gamingSelections.flatMap(({ label, match }) => {
    const selections = selectHeroCollectionProducts(products.filter((product) => match.test(product.name)));
    return selections.length ? [{ id: label, label, products: selections }] : [];
  });
}
