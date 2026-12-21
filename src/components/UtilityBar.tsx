"use client";

import React from "react";
import { useSite } from "./SiteProvider";

export function UtilityBar({ showLayoutToggle = true }: { showLayoutToggle?: boolean }) {
  const {
    theme,
    cycleTheme,
    darkHint,
    layout,
    toggleLayout,
    plainText,
    togglePlainText,
    muted,
    toggleMute,
  } = useSite();

  const themeLabel =
    theme === "light" ? "Switch to dark theme" : "Switch to light theme";

  return (
    <>
      <div className="fixed top-6 right-6 z-50 flex items-center gap-5">
        <a
          href="https://github.com/krreeshhh/portfolio"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Portfolio repository on GitHub"
          title="Portfolio repository on GitHub"
          className="focus-ring text-muted-foreground hover:text-foreground relative transition-colors before:absolute before:-inset-2"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
            <path d="M9 18c-4.51 2-5-2-7-2" />
          </svg>
        </a>

        <button
          type="button"
          onClick={togglePlainText}
          aria-keyshortcuts="R"
          data-cuelume-toggle="true"
          aria-pressed={plainText}
          aria-label="Show the page as plain text"
          title="Plain text view (R)"
          className={`focus-ring relative cursor-pointer transition-colors before:absolute before:-inset-2 ${
            plainText
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 8V4H8" />
            <rect width="16" height="12" x="4" y="8" rx="2" />
            <path d="M2 14h2" />
            <path d="M20 14h2" />
            <path d="M15 13v2" />
            <path d="M9 13v2" />
          </svg>
        </button>

        {showLayoutToggle && (
          <button
            type="button"
            onClick={toggleLayout}
            aria-keyshortcuts="L"
            aria-pressed={layout === "classic"}
            aria-label={
              layout === "simple"
                ? "Switch to classic layout"
                : "Switch to side-by-side layout"
            }
            title={
              layout === "simple"
                ? "Switch to classic layout (L)"
                : "Switch to side-by-side layout (L)"
            }
            className="focus-ring text-muted-foreground hover:text-foreground relative hidden cursor-pointer transition-colors before:absolute before:-inset-2 lg:inline-flex"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect width="18" height="18" x="3" y="3" rx="2" />
              {layout === "simple" ? (
                <path d="M9 3v18" />
              ) : (
                <path d="M3 9h18" />
              )}
            </svg>
          </button>
        )}

        <button
          type="button"
          onClick={toggleMute}
          aria-keyshortcuts="M"
          aria-pressed={muted}
          aria-label={muted ? "Enable sound" : "Disable sound"}
          title={muted ? "Turn sound on (M)" : "Turn sound off (M)"}
          className="focus-ring text-muted-foreground hover:text-foreground relative cursor-pointer transition-colors before:absolute before:-inset-2"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />
            {muted ? (
              <>
                <line x1="22" x2="16" y1="9" y2="15" />
                <line x1="16" x2="22" y1="9" y2="15" />
              </>
            ) : (
              <>
                <path d="M16 9a5 5 0 0 1 0 6" />
                <path d="M19.364 18.364a9 9 0 0 0 0-12.728" />
              </>
            )}
          </svg>
        </button>

        <button
          type="button"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            cycleTheme({
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
            });
          }}
          data-cuelume-toggle="true"
          aria-label={themeLabel}
          title={`${themeLabel} (T)`}
          aria-keyshortcuts="T D"
          className="focus-ring relative size-3 cursor-pointer overflow-hidden rounded-full bg-black transition-transform hover:scale-125 before:absolute before:-inset-3 dark:bg-white"
        >
          <span
            key={theme}
            className="moon-shadow"
            style={{ animationDuration: "600ms" }}
          />
        </button>
      </div>

      {darkHint && (
        <div
          role="status"
          className="animate-in text-muted-foreground pointer-events-none fixed top-13 right-6 z-50 text-xs"
        >
          Krish prefers dark mode
        </div>
      )}
    </>
  );
}
