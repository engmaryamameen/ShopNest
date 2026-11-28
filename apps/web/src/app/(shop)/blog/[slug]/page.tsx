import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowRightIcon } from '@/assets/icons';
import { BLOG_POSTS, findBlogPost } from '@/lib/storefront-content/blog-posts';
import { FOCUS_RING } from '@/components/shop/nav/styles';
import { InformationNavigation } from '@/components/shop/storefront-page';

export function generateStaticParams() {
  return BLOG_POSTS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const post = findBlogPost((await params).slug);
  return post ? { title: `${post.title} · ShopNest`, description: post.summary } : {};
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = findBlogPost((await params).slug);
  if (!post) notFound();
  return (
    <article className="mx-auto max-w-3xl font-lato">
      <nav aria-label="Breadcrumb" className="mb-8 text-[13px] text-slate-500">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className={`rounded hover:text-[var(--shopnest-action)] ${FOCUS_RING}`}>
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/blog"
              className={`rounded hover:text-[var(--shopnest-action)] ${FOCUS_RING}`}
            >
              Blog
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{post.category}</li>
        </ol>
      </nav>
      <header className="mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--shopnest-action)]">
          {post.category}
        </p>
        <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-4xl">
          {post.title}
        </h1>
        <p className="mt-5 text-base leading-7 text-slate-600">{post.summary}</p>
      </header>
      <div className="space-y-8">
        {post.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-xl font-semibold text-slate-900">{section.heading}</h2>
            <div className="mt-3 space-y-4 text-[15px] leading-8 text-slate-600">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
        <Link
          href="/blog"
          className={`inline-flex min-h-10 items-center gap-2 rounded text-sm text-slate-600 hover:text-[var(--shopnest-action)] ${FOCUS_RING}`}
        >
          <ArrowRightIcon className="size-4 rotate-180" />
          All guides
        </Link>
        <Link
          href={post.action.href}
          className={`inline-flex min-h-10 items-center gap-2 rounded text-sm font-medium text-[var(--shopnest-action)] hover:underline ${FOCUS_RING}`}
        >
          {post.action.label}
          <ArrowRightIcon className="size-4" />
        </Link>
      </div>
      <InformationNavigation />
    </article>
  );
}
