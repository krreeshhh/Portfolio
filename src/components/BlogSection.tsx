import React from 'react';
import { blogPosts } from '@/data/blog';
import { BlogList, WavyDivider } from './BlogList';

export default function BlogSection() {
  return (
    <section id="blog" className="scroll-mt-24">
      <div className="flex flex-col justify-start gap-4 mb-6">
        <h2 className="text-3xl md:text-4xl font-bold font-sans tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-neutral-900 to-neutral-600 dark:from-neutral-700 dark:to-white">
          Blog
        </h2>
        <WavyDivider />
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
