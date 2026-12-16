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
    </section>
  );
}
