"use client";

import React from "react";
import { ProjectItem } from "@/data/projects";
import { Odometer } from "./Odometer";
import { useSite } from "./SiteProvider";

function StarOutlineIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="opacity-75"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function GitHubSmallIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="opacity-70"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

export function ProjectCard({
  project,
  index = 0,
}: {
  project: ProjectItem;
  index?: number;
}) {
  const { playClick } = useSite();

  const backdropStyle = project.accent
    ? {
        backgroundColor: `color-mix(in oklab, ${project.accent} 20%, var(--background))`,
      }
    : undefined;

  const hasPreview = Boolean(project.previews[0]);

  return (
    <a
      href={project.url}
      target="_blank"
      rel="noopener noreferrer"
      data-card="true"
      onMouseEnter={() => playClick(460 + index * 20)}
      className="group focus-ring corner-squircle animate-in flex flex-col rounded-2xl transition-colors"
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <div
        data-card-media="true"
        className={`corner-squircle shadow-card relative aspect-[1200/630] w-full overflow-hidden rounded-2xl ${
          project.bgClass ?? ""
        }`}
        style={backdropStyle}
      >
        {/* Top-right circular arrow badge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 z-10 flex size-7 items-center justify-center rounded-full bg-black/8 text-foreground/65 transition-all duration-200 group-hover:scale-105 group-hover:bg-black/14 group-hover:text-foreground dark:bg-white/10 dark:group-hover:bg-white/18"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 17 17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </span>

        {/* Upper centered logo / label */}
        <div
          className={`pointer-events-none absolute inset-x-0 flex items-center justify-center ${
            hasPreview ? "top-[14%]" : "inset-y-0"
          }`}
        >
          {project.mark ? (
            <div className="squircle flex size-15 items-center justify-center bg-[#efefef] shadow-xs transition-transform duration-(--motion-dur-spring) ease-(--motion-ease-spring) group-hover:scale-105 dark:bg-neutral-900">
              <img
                src={project.mark}
                alt=""
                className="size-8 object-contain"
              />
            </div>
          ) : project.monogram ? (
            <div className="squircle flex size-15 items-center justify-center bg-[#efefef] shadow-xs transition-transform duration-(--motion-dur-spring) ease-(--motion-ease-spring) group-hover:scale-105 dark:bg-neutral-900">
              <span
                className={`font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 ${
                  project.monogram.length > 3 ? "text-xs" : "text-base"
                }`}
              >
                {project.monogram}
              </span>
            </div>
          ) : (
            <span className="text-foreground/85 text-lg font-medium tracking-tight transition-transform duration-(--motion-dur-spring) ease-(--motion-ease-spring) group-hover:scale-105">
              {project.name}
            </span>
          )}
        </div>

        {/* Lower peeking landing preview */}
        {hasPreview && (
          <div className="pointer-events-none absolute inset-x-[8%] top-[49%] bottom-0 overflow-hidden rounded-t-xl shadow-md transition-all duration-(--motion-dur-glide) ease-(--motion-ease-smooth) group-hover:inset-x-[4%] group-hover:top-[22%]">
            <img
              src={project.previews[0]}
              alt={`${project.name} preview`}
              loading="lazy"
              className="size-full object-cover object-top"
            />
          </div>
        )}
      </div>

      <div
        data-card-title="true"
        className="flex items-center justify-between gap-2 px-1 pt-2"
      >
        <h3 className="group-hover:text-blue-ink text-foreground truncate text-base leading-6 font-medium transition-colors">
          {project.name}
        </h3>

        {typeof project.stars === "number" && (
          <span className="text-muted-foreground inline-flex shrink-0 items-center gap-1 text-sm leading-5">
            <StarOutlineIcon />
            <Odometer value={project.stars} />
          </span>
        )}
      </div>

      <p
        data-card-desc="true"
        className="text-muted-foreground truncate px-1 text-base leading-6"
      >
        {project.description}
      </p>
    </a>
  );
}

export function ProjectListRow({ project }: { project: ProjectItem }) {
  const backdropStyle = project.accent
    ? {
        backgroundColor: `color-mix(in oklab, ${project.accent} 20%, var(--background))`,
      }
    : undefined;

  return (
    <a
      href={project.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group focus-ring flex items-center gap-3.5 py-3"
    >
      <div
        className={`squircle flex size-10 shrink-0 items-center justify-center ${
          project.bgClass ?? ""
        }`}
        style={backdropStyle}
      >
        {project.mark ? (
          <img
            src={project.mark}
            alt=""
            className="size-5 object-contain"
          />
        ) : (
          <span className="text-foreground/80 text-xs font-semibold">
            {project.monogram ?? project.name.slice(0, 2)}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="group-hover:text-blue-ink text-foreground truncate text-base leading-6 font-medium transition-colors">
          {project.name}
        </div>
        <div className="text-muted-foreground truncate text-sm leading-5">
          {project.description}
        </div>
      </div>

      {typeof project.stars === "number" && (
        <span className="text-muted-foreground inline-flex shrink-0 items-center gap-1.5 text-sm tabular-nums">
          <GitHubSmallIcon />
          <span>{project.stars}</span>
        </span>
      )}
    </a>
  );
}
