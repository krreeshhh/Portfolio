import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { blogPosts, type BlogBlock } from "@/data/blog";
import { UtilityBar } from "@/components/UtilityBar";
import { Footer } from "@/components/Footer";

export async function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);
  if (!post) return { title: "Not found | Krish" };
  return {
    title: `${post.title} | Krish`,
    description: post.blocks.find((b) => b.type === "quote" || b.type === "p")?.text,
  };
}

function renderBlock(block: BlogBlock, idx: number) {
  switch (block.type) {
    case "h2":
      return (
        <h2
          key={idx}
          id={block.id}
          className="text-foreground mt-10 mb-3 text-xl font-semibold tracking-tight"
        >
          {block.text}
        </h2>
      );
    case "h3":
      return (
        <h3
          key={idx}
          id={block.id}
          className="text-foreground mt-7 mb-2 text-base font-medium"
        >
          {block.text}
        </h3>
      );
    case "quote":
      return (
        <blockquote
          key={idx}
          className="border-border text-muted-foreground my-4 border-l-2 pl-4 italic"
        >
          {block.text}
        </blockquote>
      );
    case "p":
      return (
        <p key={idx} className="text-muted-foreground my-3 leading-relaxed">
          {block.text}
        </p>
      );
    case "ul":
      return (
        <ul
          key={idx}
          className="text-muted-foreground my-3 list-disc space-y-1.5 pl-5"
        >
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol
          key={idx}
          className="text-muted-foreground my-3 list-decimal space-y-1.5 pl-5"
        >
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ol>
      );
    case "code":
      return (
        <pre
          key={idx}
          className="border-border bg-muted/60 text-foreground my-4 overflow-x-auto rounded-xl border p-4 font-mono text-xs leading-relaxed"
        >
          <code>{block.code}</code>
        </pre>
      );
    case "table":
      return (
        <div key={idx} className="my-4 overflow-x-auto">
          <table className="border-border w-full border-collapse border text-left text-sm">
            <thead>
              <tr className="bg-muted/60">
                {block.headers.map((h, i) => (
                  <th
                    key={i}
                    className="border-border text-foreground border px-3 py-2 font-medium"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td
                      key={c}
                      className="border-border text-muted-foreground border px-3 py-2"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <main className="bg-background text-foreground relative flex min-h-svh flex-col items-center overflow-x-clip antialiased transition-colors duration-200">
      <UtilityBar showLayoutToggle={false} />

      <article className="relative z-10 w-full max-w-2xl flex-1 px-5 pt-24 pb-24 md:px-12 md:pt-16">
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/blog"
            className="focus-ring text-muted-foreground hover:text-foreground inline-flex items-center gap-2 text-sm transition-colors"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
            <span>All blogs</span>
          </Link>
          <time className="text-muted-foreground text-xs">{post.displayDate}</time>
        </div>

        <h1 className="text-foreground text-2xl font-semibold tracking-tight sm:text-3xl">
          {post.title}
        </h1>

        <div className="mt-3 mb-6 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <span
              key={tag.name}
              className="border-border bg-muted/50 text-muted-foreground rounded-full border px-2.5 py-0.5 text-xs"
            >
              #{tag.name}
            </span>
          ))}
        </div>

        <div className="border-border mb-8 overflow-hidden rounded-2xl border">
          <img
            src="/assets/blog/neural-network-cover.jpg"
            alt={post.title}
            className="aspect-[1200/630] w-full object-cover"
          />
        </div>

        <div className="text-[16px]">
          {post.blocks.map((block, idx) => renderBlock(block, idx))}
        </div>
      </article>

      <Footer />
    </main>
  );
}
