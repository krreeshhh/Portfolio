'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import type { BlogPost, BlogTag } from '@/data/blog';
import { playTapSound } from '@/lib/audio';

const TAG_TONES: Record<BlogTag['tone'], string> = {
  teal: 'hover:bg-teal-500/10 hover:text-teal-600 dark:hover:bg-teal-400/10 dark:hover:text-teal-400',
  cyan: 'hover:bg-cyan-500/10 hover:text-cyan-600 dark:hover:bg-cyan-400/10 dark:hover:text-cyan-400',
  violet: 'hover:bg-violet-500/10 hover:text-violet-600 dark:hover:bg-violet-400/10 dark:hover:text-violet-400',
  amber: 'hover:bg-amber-500/10 hover:text-amber-600 dark:hover:bg-amber-400/10 dark:hover:text-amber-400',
  rose: 'hover:bg-rose-500/10 hover:text-rose-600 dark:hover:bg-rose-400/10 dark:hover:text-rose-400',
  sky: 'hover:bg-sky-500/10 hover:text-sky-600 dark:hover:bg-sky-400/10 dark:hover:text-sky-400',
};

function Crosshair({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      width="12"
      height="12"
      viewBox="0 0 12 12"
      className={`pointer-events-none absolute z-20 text-neutral-400/70 dark:text-neutral-600 ${className}`}
    >
      <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function WavyDivider({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 467 20"
      fill="none"
      className={`w-full h-5 text-neutral-400/60 dark:text-neutral-600 ${className}`}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="blog-wave-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
          <stop offset="15%" stopColor="currentColor" stopOpacity="1" />
          <stop offset="85%" stopColor="currentColor" stopOpacity="1" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M0 10 C 38 2, 76 18, 116 10 C 156 2, 194 18, 233 10 C 272 2, 310 18, 350 10 C 390 2, 428 18, 467 10"
        stroke="url(#blog-wave-grad)"
        strokeWidth="0.8"
      />
    </svg>
  );
}

export function BlogList({
  posts,
  label = 'ALL POSTS',
  showIndex = true,
  footerRight = 'EOF',
  footerRightHref,
}: {
  posts: BlogPost[];
  label?: string;
  showIndex?: boolean;
  footerRight?: string;
  footerRightHref?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [hoverBox, setHoverBox] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
    visible: boolean;
  }>({ top: 0, left: 0, width: 0, height: 0, visible: false });

  const onEnterCard = (el: HTMLElement) => {
    const parent = listRef.current;
    if (!parent) return;
    const pr = parent.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setHoverBox({
      top: r.top - pr.top,
      left: r.left - pr.left,
      width: r.width,
      height: r.height,
      visible: true,
    });
  };

  return (
    <div className="blog-list-frame relative w-full">
      <Crosshair className="-top-[5.5px] -left-[5.5px]" />
      <Crosshair className="-top-[5.5px] -right-[5.5px]" />
      <Crosshair className="-bottom-[5.5px] -left-[5.5px]" />
      <Crosshair className="-bottom-[5.5px] -right-[5.5px]" />

      {/* Top metadata bar */}
      <div className="flex items-center gap-2.5 px-3.5 py-3 sm:px-5">
        <span className="relative grid size-2 shrink-0 place-items-center rounded-full bg-neutral-400/25 dark:bg-neutral-500/25">
          <span className="size-1 rounded-full bg-neutral-500/80 dark:bg-neutral-400/80" />
        </span>
        <span className="font-mono text-[9px] sm:text-[10px] tracking-[0.24em] text-muted-foreground uppercase">
          {label}
        </span>
        <span className="blog-dashed-rule h-px flex-1 opacity-70" />
        <span className="font-mono text-[9px] sm:text-[10px] tabular-nums text-muted-foreground/75">
          {posts.length} {posts.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div aria-hidden="true" className="blog-dashed-rule h-px w-full opacity-80" />

      {/* Post list with floating hover highlight */}
      <div
        ref={listRef}
        onMouseLeave={() => setHoverBox((b) => ({ ...b, visible: false }))}
        className="relative flex flex-col p-1.5 sm:p-2"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-lg bg-neutral-200/50 dark:bg-neutral-800/45"
          style={{
            top: hoverBox.top,
            left: hoverBox.left,
            width: hoverBox.width,
            height: hoverBox.height,
            opacity: hoverBox.visible ? 1 : 0,
            filter: hoverBox.visible ? 'blur(0px)' : 'blur(6px)',
            transition:
              'top 0.28s cubic-bezier(0.3, 1.3, 0.4, 1), left 0.28s cubic-bezier(0.3, 1.3, 0.4, 1), width 0.28s cubic-bezier(0.3, 1.3, 0.4, 1), height 0.28s cubic-bezier(0.3, 1.3, 0.4, 1), opacity 0.25s ease-out, filter 0.25s ease-out',
          }}
        />

        {posts.map((post, i) => (
          <React.Fragment key={post.slug}>
            <Link
              href={`/blog/${post.slug}`}
              onClick={() => playTapSound('click')}
              className="block rounded-lg outline-none focus-visible:outline-1 focus-visible:outline-dashed focus-visible:outline-foreground/30 focus-visible:outline-offset-2"
            >
              <article
                onMouseEnter={(e) => {
                  playTapSound('light');
                  onEnterCard(e.currentTarget);
                }}
                className="group relative flex items-center gap-3.5 rounded-lg px-2.5 py-3.5 transition-transform duration-500 hover:-translate-y-1 sm:gap-4 sm:px-3.5 sm:py-4.5"
              >
                {showIndex && (
                  <span className="hidden sm:grid size-9 shrink-0 place-items-center self-start rounded-[5px] border border-dashed border-border bg-background/60 font-mono text-[10px] tabular-nums text-muted-foreground transition-colors group-hover:border-foreground/25 group-hover:text-foreground">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                )}

                <div className="relative z-10 flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <time className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                      {post.date}
                    </time>
                    <span className="flex-1 border-t border-dashed border-border" />
                  </div>

                  <h3 className="line-clamp-2 text-base sm:text-lg leading-snug font-semibold tracking-tight text-foreground transition-colors group-hover:text-foreground/80">
                    {post.title}
                  </h3>

                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {post.tags.map((tag) => (
                      <span
                        key={tag.name}
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground transition-all duration-300 ${TAG_TONES[tag.tone]}`}
                      >
                        #{tag.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="relative z-10 flex shrink-0 items-center gap-2 self-center">
                  <span className="hidden sm:inline font-mono text-[9px] tracking-[0.18em] text-muted-foreground/60 uppercase transition-colors group-hover:text-foreground">
                    READ
                  </span>
                  <span className="grid size-8 sm:size-9 place-items-center rounded-full border border-dashed border-border text-muted-foreground transition-all duration-300 group-hover:translate-x-0.5 group-hover:border-foreground group-hover:bg-foreground group-hover:text-background">
                    <span className="text-sm leading-none">→</span>
                  </span>
                </div>
              </article>
            </Link>

            {i < posts.length - 1 && (
              <div aria-hidden="true" className="blog-dashed-rule mx-2 h-px opacity-80" />
            )}
          </React.Fragment>
        ))}
      </div>

      <div aria-hidden="true" className="blog-dashed-rule h-px w-full opacity-80" />

      {/* Bottom EOF bar */}
      <div className="flex items-center gap-2.5 px-3.5 py-2.5 sm:px-5">
        <span className="font-mono text-[9px] tracking-[0.18em] text-muted-foreground/65 uppercase">
          NEWEST FIRST
        </span>
        <span className="blog-dashed-rule h-px flex-1 opacity-60" />
        {footerRightHref ? (
          <Link
            href={footerRightHref}
            onClick={() => playTapSound('click')}
            className="font-mono text-[9px] tracking-[0.18em] text-foreground/80 hover:text-foreground uppercase underline underline-offset-4 transition-colors"
          >
            {footerRight}
          </Link>
        ) : (
          <span className="font-mono text-[9px] tracking-[0.18em] text-muted-foreground/65 uppercase">
            {footerRight}
          </span>
        )}
      </div>
    </div>
  );
}
