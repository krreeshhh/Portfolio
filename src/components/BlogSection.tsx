import React from 'react';
import Link from 'next/link';
import { blogPosts } from '@/data/blog';
import { BlogList } from './BlogList';

export default function BlogSection() {
  return (
    <section id="blog" className="scroll-mt-24">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <Link href="/blog" className="group inline-block">
          <h2 className="text-3xl md:text-4xl font-bold font-sans tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-neutral-900 to-neutral-600 dark:from-neutral-700 dark:to-white transition-opacity group-hover:opacity-80">
            Blog
          </h2>
        </Link>
      </div>

      <BlogList
        posts={blogPosts.slice(0, 3)}
        label="RECENT POSTS"
        footerRight="VIEW ALL POSTS →"
        footerRightHref="/blog"
      />

      <div className="mt-5 flex items-center gap-2.5 sm:gap-3">
        <span aria-hidden="true" className="relative h-px min-w-0 flex-1">
          <span className="absolute inset-0 bg-gradient-to-r from-transparent via-foreground/20 to-foreground/60" />
        </span>
        <Link
          href="/blog"
          className="inline-flex shrink-0 items-center gap-2 rounded-md bg-background px-4 py-2 font-mono text-[10px] tracking-[0.16em] whitespace-nowrap text-foreground/80 uppercase shadow-[2px_2px_6px_rgba(0,0,0,0.07),-2px_-2px_6px_rgba(255,255,255,0.9),inset_0_1px_0_rgba(255,255,255,0.55)] transition-colors hover:text-foreground sm:px-5 sm:text-[11px] dark:bg-white/[0.04] dark:text-foreground/75 dark:shadow-[2px_2px_6px_rgba(0,0,0,0.7),-2px_-2px_6px_rgba(255,255,255,0.06),inset_0_1px_0_rgba(255,255,255,0.06)]"
        >
          <span>View all posts</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
