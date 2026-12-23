export const ACCOUNT_NAV_GROUPS = [
  {
    label: 'Shopping',
    links: [
      { href: '/account', label: 'Overview', menuLabel: 'Account overview', icon: 'home', menuIcon: 'grid' },
      { href: '/orders', label: 'Orders', menuLabel: 'Your orders', icon: 'box', menuIcon: 'box' },
      { href: '/account/wishlist', label: 'Wishlist', menuLabel: 'Wishlist', icon: 'heart', menuIcon: 'heart' },
    ],
  },
  {
    label: 'Account settings',
    links: [
      { href: '/account/profile', label: 'Personal details', menuLabel: 'Personal details', icon: 'person', menuIcon: 'user' },
      { href: '/account/addresses', label: 'Addresses', menuLabel: 'Addresses', icon: 'pin', menuIcon: 'pin' },
      { href: '/account/security', label: 'Login & security', menuLabel: 'Security', icon: 'shield', menuIcon: 'shield' },
    ],
  },
] as const;

export type AccountNavIconName = (typeof ACCOUNT_NAV_GROUPS)[number]['links'][number]['icon'];
export type AccountMenuIconName = (typeof ACCOUNT_NAV_GROUPS)[number]['links'][number]['menuIcon'];
