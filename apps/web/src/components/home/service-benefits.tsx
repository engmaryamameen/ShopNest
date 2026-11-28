import type { ReactNode } from 'react';

const benefits: { title: string; description: string; icon: ReactNode }[] = [
  {
    title: 'Free and fast delivery',
    description: 'Free delivery for all orders over $140',
    icon: <><path d="M3 5h12v13H7M15 9h4l3 4v5h-2M15 18h1M1 9h9M2 12h6M3 15v3" /><circle cx="5" cy="18" r="2" /><circle cx="18" cy="18" r="2" /><path d="M15 13h7" /></>,
  },
  {
    title: '24/7 customer service',
    description: 'Friendly 24/7 customer support',
    icon: <><path d="M3 13V11a9 9 0 0 1 18 0v2M21 17v1a4 4 0 0 1-4 4h-3" /><rect x="3" y="11" width="4" height="7" rx="2" /><rect x="17" y="11" width="4" height="7" rx="2" /></>,
  },
  {
    title: 'Money back guarantee',
    description: 'We return money within 30 days',
    icon: <><path d="M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z" /><path d="m8 12 3 3 5-6" /></>,
  },
];

export function ServiceBenefits() {
  return (
    <section aria-label="ShopNest service benefits" className="mx-auto grid w-full max-w-[1376px] grid-cols-1 gap-6 border-y border-[#E2E8F0] px-4 py-6 font-lato min-[769px]:grid-cols-3 min-[769px]:gap-8 min-[769px]:px-6 min-[769px]:py-9">
      {benefits.map(({ title, description, icon }) => (
        <article key={title} className="flex min-w-0 items-center justify-start gap-4 min-[769px]:justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-10 shrink-0 text-[#0077AD]">
            {icon}
          </svg>
          <div className="min-w-0">
            <h3 className="mb-1 text-lg font-semibold text-[#334155]">{title}</h3>
            <p className="text-sm font-normal text-[#64748B]">{description}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
