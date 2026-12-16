import type { Metadata } from 'next';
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
