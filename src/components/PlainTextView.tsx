"use client";

import React from "react";
import { LLMS_TEXT } from "@/data/projects";
import { useSite } from "./SiteProvider";

export function PlainTextView() {
  const { togglePlainText } = useSite();

  return (
    <main className="mx-auto max-w-2xl px-6 py-16 font-mono text-sm leading-relaxed">
      <button
        type="button"
        onClick={togglePlainText}
        className="focus-ring text-muted-foreground hover:text-foreground mb-8 inline-flex cursor-pointer items-center gap-2 text-xs transition-colors"
      >
        <svg
          width="14"
          height="14"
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
        <span>Back to home</span>
      </button>

      <pre className="text-foreground whitespace-pre-wrap break-words">
        {LLMS_TEXT}
      </pre>
    </main>
  );
}
