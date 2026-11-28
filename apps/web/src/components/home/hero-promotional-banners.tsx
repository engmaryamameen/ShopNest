import Image from 'next/image';
import Link from 'next/link';

const banners = [
  {
    id: 'laptops',
    image: '/images/home-promotions/gaming-laptop.webp',
    href: '/shop?category=laptops',
    label: 'Browse laptops',
    action: 'More details',
    actionClass: 'text-[10px] text-white underline underline-offset-2',
  },
  {
    id: 'smartphones',
    image: '/images/home-promotions/redmi-phone.webp',
    href: '/shop?category=smartphones',
    label: 'Shop smartphones',
    action: 'Shop Now',
    actionClass:
      'inline-flex h-5 min-w-20 items-center justify-center rounded-full bg-gradient-to-r from-[#173FAB] to-[#8E3A9A] px-3 text-[10px] font-semibold text-white shadow-sm',
  },
];

export function HeroPromotionalBanners() {
  return banners.map((banner) => (
    <Link
      key={banner.id}
      href={banner.href}
      aria-label={banner.label}
      className="group/banner relative block aspect-[188/146] min-w-0 overflow-hidden rounded-xl bg-white shadow-[0_1px_3px_rgb(0_0_0/20%)] transition-shadow duration-200 hover:shadow-[0_3px_8px_rgb(0_0_0/18%)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transition-none sm:aspect-auto sm:h-[146px]"
    >
      <Image
        src={banner.image}
        alt=""
        fill
        sizes="(max-width: 639px) 45vw, (max-width: 1023px) 22vw, 210px"
        className="object-cover"
      />
      <span className={`absolute bottom-2.5 left-2.5 ${banner.actionClass}`}>
        {banner.action}
      </span>
    </Link>
  ));
}
