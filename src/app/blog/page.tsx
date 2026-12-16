import type { Metadata } from 'next';
import Link from 'next/link';
import { IconArrowLeft } from '@tabler/icons-react';
import { blogPosts } from '@/data/blog';
import { BlogList, WavyDivider } from '@/components/BlogList';
import Intro from '@/components/Intro';
import { WavyDashDivider } from '@/components/ui/wavy-dash-divider';

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Field notes and long-form writing on engineering, Linux, and craft.',
};

export default function BlogPage() {
  return (
    <div className="flex flex-col gap-10">
      <Intro />

      <WavyDashDivider />

      <div>
        <Link
          href="/"
          className="mb-6 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm text-muted-foreground transition-all hover:bg-teal-500/10 hover:text-teal-600 dark:hover:bg-teal-400/10 dark:hover:text-teal-400"
        >
          <IconArrowLeft size={15} />
          <span>Back to home</span>
        </Link>

        <header className="flex flex-col justify-start gap-4">
          <h1 className="text-4xl md:text-5xl font-bold font-sans tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-neutral-900 to-neutral-600 dark:from-neutral-700 dark:to-white">
            Blog
          </h1>
          <WavyDivider />
        </header>

        <div className="mt-8">
          <BlogList posts={blogPosts} />
        </div>
      </div>
    </div>
  );
}
