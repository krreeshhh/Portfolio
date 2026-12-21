"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PROJECTS, type ProjectItem } from "@/data/projects";
import { blogPosts } from "@/data/blog";
import { useSite } from "@/components/SiteProvider";
import { UtilityBar } from "@/components/UtilityBar";
import { PlainTextView } from "@/components/PlainTextView";
import { HeroSection } from "@/components/HeroSection";
import { ContactList } from "@/components/ContactList";
import { ProjectCard } from "@/components/ProjectCard";
import { Footer } from "@/components/Footer";

const BLOG_CARDS: ProjectItem[] = blogPosts.map((post) => ({
  slug: post.slug,
  name: post.title,
  description: `${post.displayDate} · My learning notes on building an MNIST neural network from scratch with Python, NumPy, and Pandas.`,
  url: `/blog/${post.slug}`,
  accent: "#737373",
  monogram: "NN",
  previews: ["/assets/blog/neural-network-cover.jpg"],
}));

export default function HomePage() {
  const { plainText, layout, playClick } = useSite();
  const [activeTab, setActiveTab] = useState<"projects" | "blogs">("projects");

  if (plainText) {
    return (
      <>
        <UtilityBar showLayoutToggle={false} />
        <PlainTextView />
      </>
    );
  }

  const featured = PROJECTS.slice(0, 4);
  const featuredBlogs = BLOG_CARDS.slice(0, 4);
  const isSimple = layout === "simple";

  const renderSeeMore = (href: string) => (
    <Link
      href={href}
      className="squircle focus-ring border-border text-foreground hover:bg-muted/60 mx-auto mt-4 flex h-8 w-fit items-center gap-1.5 border bg-transparent px-3 text-sm transition-colors"
    >
      <span>See more</span>
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </svg>
    </Link>
  );

  return (
    <main className="bg-background text-foreground relative flex flex-col items-center overflow-x-clip antialiased transition-colors duration-200">
      <UtilityBar showLayoutToggle={true} />

      <div
        data-home-layout="true"
        className={`relative z-10 flex min-h-svh w-full flex-col ${
          isSimple ? "max-w-xl lg:max-w-6xl" : "max-w-3xl"
        }`}
      >
        <div
          className={`relative flex flex-1 flex-col px-5 pt-24 pb-24 md:px-12 md:pt-16 ${
            isSimple ? "lg:px-10" : ""
          }`}
        >
          <section className="text-muted-foreground relative flex flex-1 flex-col text-[18px] leading-relaxed">
            <div
              className={`flex-1 space-y-6 ${
                isSimple
                  ? "lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:space-y-0 lg:gap-x-20"
                  : ""
              }`}
            >
              <div
                className={
                  isSimple
                    ? "lg:self-start lg:[@media(min-height:40rem)]:sticky lg:[@media(min-height:40rem)]:top-16"
                    : ""
                }
              >
                <div
                  className={
                    isSimple
                      ? "lg:flex lg:flex-col lg:[@media(min-height:40rem)]:min-h-[calc(100svh/var(--page-zoom)-7.5rem)]"
                      : ""
                  }
                >
                  <div
                    className={`max-w-148 space-y-6 ${
                      isSimple ? "lg:flex-1 lg:flex lg:flex-col" : ""
                    }`}
                  >
                    <HeroSection />
                    <ContactList />
                  </div>
                </div>
              </div>

              <div className="space-y-10">
                <div
                  role="tablist"
                  aria-label="Sections"
                  className="mb-5 flex gap-1"
                >
                  <button
                    id="tab-projects"
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "projects"}
                    aria-controls="panel-projects"
                    onClick={() => {
                      setActiveTab("projects");
                      playClick(520);
                    }}
                    className={`focus-ring corner-squircle cursor-pointer rounded-2xl px-3 py-2 text-sm leading-5 transition-colors duration-(--motion-dur-fast) ${
                      activeTab === "projects"
                        ? "text-foreground bg-foreground/5"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Projects
                  </button>
                  <button
                    id="tab-blogs"
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "blogs"}
                    aria-controls="panel-blogs"
                    onClick={() => {
                      setActiveTab("blogs");
                      playClick(560);
                    }}
                    className={`focus-ring corner-squircle cursor-pointer rounded-2xl px-3 py-2 text-sm leading-5 transition-colors duration-(--motion-dur-fast) ${
                      activeTab === "blogs"
                        ? "text-foreground bg-foreground/5"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Blogs
                  </button>
                </div>

                {activeTab === "projects" && (
                  <div
                    id="panel-projects"
                    role="tabpanel"
                    aria-labelledby="tab-projects"
                  >
                    <div
                      data-projects-grid="home"
                      data-card-list="true"
                      className="grid grid-cols-1 gap-4"
                    >
                      {featured.map((project, idx) => (
                        <ProjectCard
                          key={project.slug}
                          project={project}
                          index={idx}
                        />
                      ))}
                    </div>

                    {renderSeeMore("/projects")}
                  </div>
                )}

                {activeTab === "blogs" && (
                  <div
                    id="panel-blogs"
                    role="tabpanel"
                    aria-labelledby="tab-blogs"
                  >
                    <div
                      data-blogs-grid="home"
                      data-card-list="true"
                      className="grid grid-cols-1 gap-4"
                    >
                      {featuredBlogs.map((post, idx) => (
                        <ProjectCard
                          key={post.slug}
                          project={post}
                          index={idx}
                        />
                      ))}
                    </div>

                    {renderSeeMore("/blog")}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      <Footer />
    </main>
  );
}
