"use client";

import React, { useEffect, useRef, useState } from "react";
import { ButterflyCanvas } from "./FooterCanvases";
import { PondCanvas } from "./LotusPondExact";

const SCROLL_KEYS = ["ArrowDown", "PageDown", "End", " "];

function FooterCurtain({ children }: { children: React.ReactNode }) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    let accum = 0;
    let touchY = 0;
    let atBottom = false;
    let lastCheck = 0;
    let lastEvent = 0;

    const isAtBottom = () =>
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 2;

    const step = (delta: number, ts: number) => {
      if (!isAtBottom() || delta <= 0) {
        accum = 0;
        setRevealed(false);
        return;
      }
      if (ts - lastEvent > 1000) accum = 0;
      lastEvent = ts;
      accum += delta;
      if (accum >= 240) setRevealed(true);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.timeStamp - lastCheck > 150) atBottom = isAtBottom();
      lastCheck = e.timeStamp;
      if (atBottom) {
        step(e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 * e.deltaY : e.deltaY, e.timeStamp);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      atBottom = isAtBottom();
      touchY = e.touches[0]?.clientY ?? 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? touchY;
      if (atBottom) step(touchY - y, e.timeStamp);
      touchY = y;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.repeat && SCROLL_KEYS.includes(e.key)) step(120, e.timeStamp);
    };

    const onScroll = () => {
      if (!isAtBottom()) {
        accum = 0;
        setRevealed(false);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div className="relative w-full">
      <p className="text-muted-foreground absolute inset-x-0 bottom-0 flex h-8 items-center justify-center text-xs">
        <span>© 2026 Krishna Prasath. All rights reserved.</span>
      </p>
      <div
        className={`bg-background relative transition-transform duration-(--motion-dur-slow) ease-(--motion-ease-out) motion-reduce:transition-none ${
          revealed ? "-translate-y-8" : ""
        }`}
      >
        {children}
        <div
          aria-hidden="true"
          className={`from-background pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t to-transparent opacity-0 transition-opacity duration-(--motion-dur-slow) motion-reduce:transition-none ${
            revealed ? "opacity-100" : ""
          }`}
        />
      </div>
    </div>
  );
}

export function Footer() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect();
          setVisible(true);
        }
      },
      { rootMargin: "1200px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <footer className="w-full">
      <FooterCurtain>
        <div ref={ref} className="relative h-64 md:h-120">
          {visible && <PondCanvas className="h-full" />}
          {visible && (
            <div className="pointer-events-none absolute inset-0 dark:hidden">
              <ButterflyCanvas />
            </div>
          )}
        </div>
      </FooterCurtain>
    </footer>
  );
}
