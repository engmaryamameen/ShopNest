import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRightIcon } from '@/assets/icons';
import { StorefrontPage } from '@/components/shop/storefront-page';
import { FOCUS_RING } from '@/components/shop/nav/styles';
import { BLOG_POSTS } from '@/lib/storefront-content/blog-posts';

export const metadata: Metadata = { title: 'Blog · ShopNest' };

export default function BlogPage() {
  return (
    <StorefrontPage
      title="Blog"
      description="Practical guides to choosing products, following orders and sharing your experience."
      information
    >
      <div className="grid gap-8 md:grid-cols-3">
        {BLOG_POSTS.map((post) => (
          <article key={post.slug} className="flex flex-col border-t border-slate-200 py-6">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--shopnest-action)]">
              {post.category}
            </p>
            <h2 className="mt-4 text-xl font-semibold leading-7 text-slate-900">
              <Link
                href={`/blog/${post.slug}`}
                className={`rounded hover:text-[var(--shopnest-action)] ${FOCUS_RING}`}
              >
                {post.title}
              </Link>
            </h2>
            <p className="mb-5 mt-3 text-sm leading-7 text-slate-600">{post.summary}</p>
            <Link
              href={`/blog/${post.slug}`}
              aria-label={`Read ${post.title}`}
              className={`mt-auto inline-flex min-h-10 w-fit items-center gap-2 rounded text-sm font-medium text-[var(--shopnest-action)] hover:underline ${FOCUS_RING}`}
            >
              Read guide
              <ArrowRightIcon className="size-4" />
            </Link>
          </article>
        ))}
      </div>
    </StorefrontPage>
  );
}
