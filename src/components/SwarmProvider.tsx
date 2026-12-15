'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { startSwarmAudio } from '@/lib/swarm-sound';
import { stopSwarm, swarmPage } from '@/lib/swarm';

const titleFor = (path: string) =>
  path === '/' ? 'Krish' : path.startsWith('/blog') ? 'Blog' : 'Portfolio';

export default function SwarmProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const prevPath = useRef<string | null>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    startSwarmAudio();
  }, []);

  useEffect(() => {
    if (prevPath.current === null) {
      prevPath.current = pathname;
      swarmPage(pathname);
      return;
    }
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;

    stopSwarm();
    window.scrollTo(0, 0);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !curtain.current || !label.current) {
      swarmPage(pathname);
      return;
    }

    label.current.textContent = titleFor(pathname);
    const tl = gsap.timeline();
    tl.set(curtain.current, { yPercent: 100, autoAlpha: 1 })
      .to(curtain.current, { yPercent: 0, duration: 0.45, ease: 'expo.inOut' })
      .add(() => {
        swarmPage(pathname, 650);
      })
      .to(curtain.current, { yPercent: -100, duration: 0.6, ease: 'expo.inOut', delay: 0.1 });

    return () => {
      tl.progress(1);
    };
  }, [pathname]);

  return (
    <>
      <div className="curtain" ref={curtain} aria-hidden="true" data-swarm-skip>
        <span ref={label} />
      </div>
      {children}
    </>
  );
}
