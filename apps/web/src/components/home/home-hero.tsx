import type { HeaderCategory } from '@/components/shop/nav/types';

import { DepartmentNavigation } from './department-navigation';
import { HeroCarousel } from './hero-carousel';
import { HeroFeatures } from './hero-features';
import type { HeroFeatures as HeroFeaturesData } from './hero-features.types';
import type { HeroPromotions } from './get-hero-promotions';

export function HomeHero({
  categories,
  features,
  promotions,
}: {
  categories: HeaderCategory[];
  features: HeroFeaturesData;
  promotions: HeroPromotions;
}) {
  return (
    <div className="-mx-4 font-lato sm:-mx-6 lg:-mx-8">
      <DepartmentNavigation categories={categories} />
      <HeroCarousel promotions={promotions} />
      <HeroFeatures features={features} />
    </div>
  );
}
