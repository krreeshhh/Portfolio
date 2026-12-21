"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PROJECTS } from "@/data/projects";
import { useSite } from "@/components/SiteProvider";
import { UtilityBar } from "@/components/UtilityBar";
import { PlainTextView } from "@/components/PlainTextView";
import { ProjectCard, ProjectListRow } from "@/components/ProjectCard";
import { Footer } from "@/components/Footer";

export default function ProjectsPage() {
  const { plainText, playClick } = useSite();
  const [view, setView] = useState<"grid" | "list">("grid");
  const [doodleOpen, setDoodleOpen] = useState(false);

  if (plainText) {
    return (
      <>
        <UtilityBar showLayoutToggle={false} />
        <PlainTextView />
      </>
    );
  }

  return (
    <main className="bg-background text-foreground relative flex min-h-svh flex-col items-center overflow-x-clip antialiased transition-colors duration-200">
      <UtilityBar showLayoutToggle={false} />

      <div className="mx-auto w-full max-w-2xl flex-1 px-5 pt-12 pb-24 md:px-16 md:pt-16">
        <div className="animate-in pt-10">
          <header className="mb-4 flex h-8 items-center justify-between gap-4">
            <Link
              href="/"
              aria-label="projects, back to home"
              className="focus-ring text-muted-foreground hover:text-foreground inline-flex h-8 items-center gap-1.5 text-sm transition-colors"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                <path d="M14 2v4a2 2 0 0 0 2 2h4" />
              </svg>
              <span
                className="doodle relative inline-block cursor-pointer font-medium"
                data-open={doodleOpen ? "true" : undefined}
                onMouseEnter={() => {
                  setDoodleOpen(true);
                  playClick(600);
                }}
                onMouseLeave={() => setDoodleOpen(false)}
              >
                <span className="doodle-word text-foreground">projects</span>
                <svg
                  viewBox="0 0 68 24"
                  aria-hidden="true"
                  className="doodle-lines pointer-events-none absolute inset-0 size-full overflow-visible"
                >
                  <path
                    d="M2 18C18 14 42 15 64 17"
                    fill="none"
                    stroke="var(--blue-ink)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    pathLength={1}
                    className="doodle-pen"
                    style={{ animationDuration: "320ms" }}
                  />
                </svg>
              </span>
            </Link>

            <div role="group" aria-label="Projects view" className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setView("list");
                  playClick(500);
                }}
                aria-label="List view"
                aria-pressed={view === "list"}
                className={`focus-ring flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors ${
                  view === "list"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => {
                  setView("grid");
                  playClick(560);
                }}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                className={`focus-ring flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors ${
                  view === "grid"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <rect width="7" height="7" x="3" y="3" rx="1" />
                  <rect width="7" height="7" x="14" y="3" rx="1" />
                  <rect width="7" height="7" x="14" y="14" rx="1" />
                  <rect width="7" height="7" x="3" y="14" rx="1" />
                </svg>
              </button>
            </div>
          </header>

          {view === "grid" ? (
            <div
              data-projects-grid="page"
              data-card-list="true"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              {PROJECTS.map((project, idx) => (
                <ProjectCard key={project.slug} project={project} index={idx} />
              ))}
            </div>
          ) : (
            <div className="mt-2">
              {PROJECTS.map((project) => (
                <ProjectListRow key={project.slug} project={project} />
              ))}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </main>
  );
}
