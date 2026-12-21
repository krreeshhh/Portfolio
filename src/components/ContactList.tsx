"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSite } from "./SiteProvider";

function ScribbleUnderline({
  show,
  offsetClass = "-bottom-1.5 h-2.5",
}: {
  show: boolean;
  offsetClass?: string;
}) {
  return (
    <svg
      viewBox="0 0 60 20"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`text-blue-ink pointer-events-none absolute left-0 w-full transition-opacity duration-150 ${offsetClass} ${
        show ? "opacity-100" : "opacity-0"
      }`}
    >
      <path
        d="M1 12C14 8 28 14 42 10C49 8 55 11 59 10"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        pathLength={1}
        className={
          show
            ? "animate-[draw_320ms_ease-out_forwards] [stroke-dasharray:1] [stroke-dashoffset:1]"
            : "[stroke-dasharray:1] [stroke-dashoffset:1]"
        }
      />
    </svg>
  );
}

interface ContribDay {
  date: string;
  count: number;
  level: number;
}

export function ContactList() {
  const { playClick, layout } = useSite();
  const [copied, setCopied] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [contribs, setContribs] = useState<ContribDay[] | null>(null);
  const [totalContribs, setTotalContribs] = useState<number | null>(null);
  const [hoveredDay, setHoveredDay] = useState<ContribDay | null>(null);

  useEffect(() => {
    if (contribs !== null) return;
    fetch("https://github-contributions-api.jogruber.de/v4/krreeshhh?y=last")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.contributions) {
          setContribs(data.contributions.slice(-140));
          const sum =
            typeof data.total?.lastYear === "number"
              ? data.total.lastYear
              : data.contributions.reduce(
                  (acc: number, d: ContribDay) => acc + (d.count || 0),
                  0
                );
          setTotalContribs(sum);
        }
      })
      .catch(() => {});
  }, [contribs]);

  const copyEmail = () => {
    navigator.clipboard?.writeText("krishnaprasath.7x@gmail.com").catch(() => {});
    setCopied(true);
    playClick(720);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const telegramCard = hovered === "telegram" && (
    <div className="bg-popover border-border animate-in pointer-events-none absolute -top-[182px] left-0 z-50 hidden w-72 overflow-hidden rounded-xl border shadow-lg lg:block">
      <div className="flex">
        <div className="relative w-20 shrink-0 overflow-hidden bg-neutral-900">
          <img
            src="/avatar.webp"
            alt=""
            className="size-full object-cover [mask-image:linear-gradient(to_right,black_55%,transparent)]"
          />
        </div>
        <div className="min-w-0 flex-1 px-3.5 py-3">
          <p className="text-foreground flex items-center gap-1 text-sm font-medium">
            Krishna Prasath
          </p>
          <p className="text-muted-foreground text-xs">@krreeshhh</p>
          <p className="mt-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            Where logic codes with imagination — this is my playground.
          </p>
        </div>
      </div>
    </div>
  );

  const linkedinCard = hovered === "linkedin" && (
    <div className="bg-popover border-border animate-in pointer-events-none absolute -top-[182px] left-0 z-50 hidden w-72 overflow-hidden rounded-xl border shadow-lg lg:block">
      <div className="flex">
        <div className="relative w-20 shrink-0 overflow-hidden bg-neutral-900">
          <img
            src="/avatar.webp"
            alt=""
            className="size-full object-cover [mask-image:linear-gradient(to_right,black_55%,transparent)]"
          />
        </div>
        <div className="min-w-0 flex-1 px-3.5 py-3">
          <p className="text-foreground flex items-center gap-1 text-sm font-medium">
            Krishna Prasath
          </p>
          <p className="text-muted-foreground text-xs">in/krishnaprasath-r</p>
          <p className="mt-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            18 • Software Developer — Frontend, backend, cloud, automation.
          </p>
        </div>
      </div>
    </div>
  );

  const resumeCard = hovered === "resume" && (
    <div className="bg-popover border-border animate-in pointer-events-none absolute -top-[182px] left-0 z-50 hidden w-72 overflow-hidden rounded-xl border shadow-lg lg:block">
      <div className="flex">
        <div className="relative w-20 shrink-0 overflow-hidden bg-neutral-900">
          <img
            src="/avatar.webp"
            alt=""
            className="size-full object-cover [mask-image:linear-gradient(to_right,black_55%,transparent)]"
          />
        </div>
        <div className="min-w-0 flex-1 px-3.5 py-3">
          <p className="text-foreground flex items-center gap-1 text-sm font-medium">
            Resume · PDF
          </p>
          <p className="text-muted-foreground text-xs">/resume.pdf</p>
          <p className="mt-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            Experience, projects, toolkit &amp; open-source work. Click to open.
          </p>
        </div>
      </div>
    </div>
  );

  const githubCard = hovered === "github" && (
    <div className="bg-popover border-border animate-in absolute -top-[206px] left-0 z-50 hidden w-72 rounded-xl border p-3.5 shadow-lg lg:block">
      <div className="flex items-center justify-between">
        <span className="text-foreground text-xs font-medium">
          github.com/krreeshhh
        </span>
        <Link
          href="/island"
          className="text-blue-ink text-[11px] underline underline-offset-2"
        >
          Play island →
        </Link>
      </div>
      <p className="text-muted-foreground mt-1 text-[11px]">
        {hoveredDay
          ? `${hoveredDay.count} ${hoveredDay.count === 1 ? "contribution" : "contributions"} on ${hoveredDay.date}`
          : totalContribs !== null
            ? `${totalContribs.toLocaleString()} contributions this year`
            : "Loading contributions..."}
      </p>
      <div
        className="mt-2 grid grid-flow-col grid-rows-7 gap-1 overflow-hidden"
        onMouseLeave={() => setHoveredDay(null)}
      >
        {(
          contribs ??
          Array.from({ length: 140 }, (_, i) => ({
            date: String(i),
            count: (i * 7) % 5,
            level: (i * 3) % 5,
          }))
        ).map((day) => {
          const shades = [
            "bg-muted",
            "bg-neutral-300 dark:bg-neutral-800",
            "bg-neutral-400 dark:bg-neutral-600",
            "bg-neutral-600 dark:bg-neutral-400",
            "bg-neutral-900 dark:bg-white",
          ];
          return (
            <span
              key={day.date}
              title={`${day.count} contributions on ${day.date}`}
              onMouseEnter={() => setHoveredDay(day)}
              className={`size-2 rounded-[2px] transition-transform hover:scale-125 ${
                shades[Math.min(4, Math.max(0, day.level))]
              }`}
            />
          );
        })}
      </div>
    </div>
  );

  const islandNote = (
    <Link
      href="/island"
      className="focus-ring font-handwriting text-blue-ink hidden items-center gap-1.5 text-[17px] sm:inline-flex"
    >
      <svg
        width="26"
        height="14"
        viewBox="0 0 26 14"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M25 9.5C19 11.5 11 11.2 3.5 6.8"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          pathLength={1}
          data-note-stroke="true"
          className="animate-[draw_300ms_ease-out_900ms_forwards] [stroke-dasharray:1] [stroke-dashoffset:1]"
        />
        <path
          d="M7.8 2.6 3.2 6.6 8.6 9.6"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          data-note-stroke="true"
          className="animate-[draw_200ms_ease-out_1150ms_forwards] [stroke-dasharray:1] [stroke-dashoffset:1]"
        />
      </svg>
      <span
        data-note-stroke="true"
        className="rotate-[-3deg] animate-[write_500ms_ease-in-out_1250ms_forwards] [clip-path:inset(0_100%_0_0)]"
      >
        psst, it&apos;s a game
      </span>
      <span
        aria-hidden="true"
        data-note-stroke="true"
        className="relative -my-2 size-10 shrink-0 animate-[bab-in_300ms_ease-out_1650ms_forwards] overflow-hidden opacity-0"
      >
        <img
          src="/sprites/sheep-idle.png"
          alt=""
          width={240}
          height={40}
          draggable={false}
          className="block h-10 w-60 max-w-none animate-[island-frames_1s_steps(6)_infinite]"
        />
      </span>
    </Link>
  );

  // Classic 1-column layout: inline prose paragraphs
  if (layout === "classic") {
    return (
      <div className="text-muted-foreground space-y-6 pt-2 leading-relaxed">
        <p className="animate-in" style={{ animationDelay: "120ms" }}>
          Reach out on{" "}
          <span
            className="relative inline-block"
            onMouseEnter={() => {
              setHovered("telegram");
              playClick(540);
            }}
            onMouseLeave={() => setHovered(null)}
          >
            <a
              href="https://krreeshhh.t.me/"
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring text-foreground relative inline-flex items-center"
            >
              Telegram
              <ScribbleUnderline
                show={hovered === "telegram"}
                offsetClass="-bottom-1 h-2"
              />
            </a>
            {telegramCard}
          </span>
          , email me at{" "}
          <button
            type="button"
            onClick={copyEmail}
            aria-label="Copy email krishnaprasath.7x@gmail.com"
            className="focus-ring text-foreground relative inline-flex cursor-copy items-center underline decoration-neutral-400 underline-offset-4 transition-colors hover:decoration-neutral-700 dark:decoration-neutral-600 dark:hover:decoration-neutral-300"
          >
            krishnaprasath.7x@gmail.com
            <ScribbleUnderline show={copied} offsetClass="-bottom-1 h-2" />
          </button>
          {copied && (
            <span
              role="status"
              className="text-blue-ink ml-1 inline-block text-xs font-medium"
            >
              ✓
            </span>
          )}
          , check{" "}
          <span
            className="relative inline-block"
            onMouseEnter={() => {
              setHovered("linkedin");
              playClick(580);
            }}
            onMouseLeave={() => setHovered(null)}
          >
            <a
              href="https://www.linkedin.com/in/krishnaprasath-r/"
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring text-foreground relative inline-flex items-center"
            >
              LinkedIn
              <ScribbleUnderline
                show={hovered === "linkedin"}
                offsetClass="-bottom-1 h-2"
              />
            </a>
            {linkedinCard}
          </span>
          ,{" "}
          <span
            className="relative inline-block"
            onMouseEnter={() => {
              setHovered("resume");
              playClick(600);
            }}
            onMouseLeave={() => setHovered(null)}
          >
            <a
              href="/resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring text-foreground relative inline-flex items-center"
            >
              Resume
              <ScribbleUnderline
                show={hovered === "resume"}
                offsetClass="-bottom-1 h-2"
              />
            </a>
            {resumeCard}
          </span>
          , or{" "}
          <a
            href="https://chatgpt.com/?q=Tell%20me%20about%20Krishna%20Prasath%20(krreeshhh)%2C%20the%20developer%20behind%20https%3A%2F%2Fkrish.is-cool.dev%20and%20https%3A%2F%2Fgithub.com%2Fkrreeshhh."
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring text-foreground inline-block"
          >
            ask ChatGPT
          </a>{" "}
          about me.
        </p>

        <p
          className="animate-in flex flex-wrap items-center gap-x-2"
          style={{ animationDelay: "180ms" }}
        >
          <span>
            See more of my work on{" "}
            <span
              className="relative inline-block"
              onMouseEnter={() => {
                setHovered("github");
                playClick(620);
              }}
              onMouseLeave={() => setHovered(null)}
            >
              <a
                href="https://github.com/krreeshhh"
                target="_blank"
                rel="noopener noreferrer"
                className="focus-ring text-foreground relative inline-flex items-center"
              >
                GitHub
                <ScribbleUnderline
                  show={hovered === "github"}
                  offsetClass="-bottom-1 h-2"
                />
              </a>
              {githubCard}
            </span>
            .
          </span>
          {islandNote}
        </p>
      </div>
    );
  }

  // 2-column sticky layout: vertical list anchored to bottom of sticky column
  return (
    <ul className="text-foreground flex flex-col gap-1 pt-4 lg:mt-auto">
      <li className="flex items-center gap-2 py-0.5">
        <button
          type="button"
          onClick={copyEmail}
          aria-label="Copy email krishnaprasath.7x@gmail.com"
          className="focus-ring relative inline-flex cursor-copy items-center gap-1.5 underline decoration-neutral-400 underline-offset-2 transition-colors hover:decoration-neutral-700 dark:decoration-neutral-600 dark:hover:decoration-neutral-300"
        >
          <span>krishnaprasath.7x@gmail.com</span>
          <ScribbleUnderline show={copied} />
        </button>
        {copied && (
          <span
            role="status"
            className="text-blue-ink animate-in text-xs font-medium"
          >
            ✓
          </span>
        )}
      </li>

      <li
        className="relative flex items-center py-0.5"
        onMouseEnter={() => {
          setHovered("telegram");
          playClick(540);
        }}
        onMouseLeave={() => setHovered(null)}
      >
        <a
          href="https://krreeshhh.t.me/"
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring relative inline-flex items-center gap-1.5 underline decoration-neutral-400 underline-offset-2 transition-colors hover:decoration-transparent dark:decoration-neutral-600"
        >
          <span>Telegram</span>
          <ScribbleUnderline show={hovered === "telegram"} />
        </a>
        {telegramCard}
      </li>

      <li
        className="relative flex items-center py-0.5"
        onMouseEnter={() => {
          setHovered("linkedin");
          playClick(580);
        }}
        onMouseLeave={() => setHovered(null)}
      >
        <a
          href="https://www.linkedin.com/in/krishnaprasath-r/"
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring relative inline-flex items-center gap-1.5 underline decoration-neutral-400 underline-offset-2 transition-colors hover:decoration-transparent dark:decoration-neutral-600"
        >
          <span>LinkedIn</span>
          <ScribbleUnderline show={hovered === "linkedin"} />
        </a>
        {linkedinCard}
      </li>

      <li
        className="relative flex items-center py-0.5"
        onMouseEnter={() => {
          setHovered("resume");
          playClick(600);
        }}
        onMouseLeave={() => setHovered(null)}
      >
        <a
          href="/resume.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring relative inline-flex items-center gap-1.5 underline decoration-neutral-400 underline-offset-2 transition-colors hover:decoration-transparent dark:decoration-neutral-600"
        >
          <span>Resume</span>
          <ScribbleUnderline show={hovered === "resume"} />
        </a>
        {resumeCard}
      </li>

      <li
        className="relative flex flex-wrap items-center gap-2 py-0.5"
        onMouseEnter={() => {
          setHovered("github");
          playClick(620);
        }}
        onMouseLeave={() => setHovered(null)}
      >
        <a
          href="https://github.com/krreeshhh"
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring relative inline-flex items-center gap-1.5 underline decoration-neutral-400 underline-offset-2 transition-colors hover:decoration-transparent dark:decoration-neutral-600"
        >
          <span>GitHub</span>
          <ScribbleUnderline show={hovered === "github"} />
        </a>
        {islandNote}
        {githubCard}
      </li>

      <li className="flex items-center py-0.5">
        <a
          href="https://chatgpt.com/?q=Tell%20me%20about%20Krishna%20Prasath%20(krreeshhh)%2C%20the%20developer%20behind%20https%3A%2F%2Fkrish.is-cool.dev%20and%20https%3A%2F%2Fgithub.com%2Fkrreeshhh."
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring underline decoration-neutral-400 underline-offset-2 transition-colors hover:decoration-neutral-700 dark:decoration-neutral-600 dark:hover:decoration-neutral-300"
        >
          ask ChatGPT
        </a>
      </li>
    </ul>
  );
}
