"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { usePathname } from "next/navigation";

export type ThemeMode = "light" | "dark";
export type LayoutMode = "simple" | "classic";

interface SiteContextValue {
  theme: ThemeMode;
  cycleTheme: (origin?: { x: number; y: number }) => void;
  darkHint: boolean;
  layout: LayoutMode;
  toggleLayout: () => void;
  plainText: boolean;
  togglePlainText: () => void;
  muted: boolean;
  toggleMute: () => void;
  playClick: (pitch?: number) => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside SiteProvider");
  return ctx;
}

const THEME_META: Record<ThemeMode, string> = {
  light: "#ffffff",
  dark: "#0a0a0a",
};

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [layout, setLayout] = useState<LayoutMode>("classic");
  const [plainText, setPlainText] = useState(false);
  const [muted, setMuted] = useState(false);
  const [darkHint, setDarkHint] = useState(false);

  const hintTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const applyThemeDom = useCallback((next: ThemeMode) => {
    const root = document.documentElement;
    root.classList.remove("dark", "blueprint");
    if (next === "dark") root.classList.add("dark");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_META[next]);
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as ThemeMode | null;
    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
      applyThemeDom(savedTheme);
    } else {
      applyThemeDom("dark");
    }

    const savedLayout = localStorage.getItem("layout") as LayoutMode | null;
    if (savedLayout === "classic" || savedLayout === "simple") {
      setLayout(savedLayout);
      document.documentElement.dataset.layout = savedLayout;
    } else {
      document.documentElement.dataset.layout = "classic";
    }
    document.documentElement.dataset.layoutReady = "true";

    const savedMuted = localStorage.getItem("muted");
    if (savedMuted === "true") setMuted(true);
  }, [applyThemeDom]);

  const playClick = useCallback(
    (pitch = 520) => {
      if (muted || typeof window === "undefined") return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") void ctx.resume();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(pitch, now);
        osc.frequency.exponentialRampToValueAtTime(pitch * 1.45, now + 0.045);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.06);
      } catch {
        // Ignore audio errors when blocked
      }
    },
    [muted]
  );

  const cycleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      const next: ThemeMode = theme === "light" ? "dark" : "light";

      playClick(next === "dark" ? 360 : 520);

      if (hintTimerRef.current) {
        window.clearTimeout(hintTimerRef.current);
        hintTimerRef.current = null;
      }
      if (next === "dark") {
        setDarkHint(true);
        hintTimerRef.current = window.setTimeout(() => {
          setDarkHint(false);
        }, 2800);
      } else {
        setDarkHint(false);
      }

      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      const docAny = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };

      const commit = () => {
        setTheme(next);
        localStorage.setItem("theme", next);
        applyThemeDom(next);
      };

      if (prefersReduced || !docAny.startViewTransition) {
        commit();
        return;
      }

      const x = origin?.x ?? window.innerWidth - 30;
      const y = origin?.y ?? 30;
      const maxR = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      document.documentElement.dataset.themeSwitch = "";
      const transition = docAny.startViewTransition(() => {
        flushSync(commit);
      });
      transition.ready
        .then(() => {
          const anim = document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${maxR}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 600,
              easing: "cubic-bezier(.76,.32,.29,.99)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
          anim.finished.finally(() => {
            delete document.documentElement.dataset.themeSwitch;
          });
        })
        .catch(() => {
          delete document.documentElement.dataset.themeSwitch;
        });
    },
    [theme, applyThemeDom, playClick]
  );

  const toggleLayout = useCallback(() => {
    setLayout((prev) => {
      const next = prev === "simple" ? "classic" : "simple";
      localStorage.setItem("layout", next);
      document.documentElement.dataset.layout = next;
      return next;
    });
    playClick(480);
  }, [playClick]);

  const togglePlainText = useCallback(() => {
    setPlainText((prev) => !prev);
    playClick(580);
  }, [playClick]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      localStorage.setItem("muted", String(next));
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (pathname?.startsWith("/island")) return;
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "r") {
        togglePlainText();
      } else if (key === "m") {
        toggleMute();
      } else if (key === "l") {
        toggleLayout();
      } else if (key === "t" || key === "d") {
        cycleTheme();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pathname, togglePlainText, toggleMute, toggleLayout, cycleTheme]);

  return (
    <SiteContext.Provider
      value={{
        theme,
        cycleTheme,
        darkHint,
        layout,
        toggleLayout,
        plainText,
        togglePlainText,
        muted,
        toggleMute,
        playClick,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}
