"use client";

import React from "react";
import Link from "next/link";
import { blogPosts } from "@/data/blog";
import { UtilityBar } from "@/components/UtilityBar";
import { Footer } from "@/components/Footer";
import { ProjectCard } from "@/components/ProjectCard";
import type { ProjectItem } from "@/data/projects";

const BLOG_CARDS: ProjectItem[] = blogPosts.map((post) => ({
  slug: post.slug,
  name: post.title,
  description: `${post.displayDate} · My learning notes on building an MNIST neural network from scratch with Python, NumPy, and Pandas.`,
  url: `/blog/${post.slug}`,
  accent: "#737373",
  monogram: "NN",
  previews: ["/assets/blog/neural-network-cover.jpg"],
}));

export default function BlogIndexPage() {
  return (
    <main className="bg-background text-foreground relative flex min-h-svh flex-col items-center overflow-x-clip antialiased transition-colors duration-200">
      <UtilityBar showLayoutToggle={false} />

      <div className="relative z-10 flex w-full max-w-3xl flex-1 flex-col px-5 pt-24 pb-24 md:px-12 md:pt-16">
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/"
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
            <span>Back home</span>
          </Link>
          <span className="text-muted-foreground text-xs">
            {blogPosts.length} {blogPosts.length === 1 ? "post" : "posts"}
          </span>
        </div>

        <h1 className="mb-6 text-2xl font-medium tracking-tight">Blogs</h1>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {BLOG_CARDS.map((item, idx) => (
            <ProjectCard key={item.slug} project={item} index={idx} />
          ))}
        </div>
      </div>

      <Footer />
    </main>
  );
}
