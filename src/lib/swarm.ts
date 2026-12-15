// The swarm opening: the page blanks and a crowd of named cursors rebuilds it (engine: swarm-engine.ts).
import gsap from 'gsap';
import { ARROW, COLORS, NAMES, fgFor } from './swarm-cursor';
import { playSwarmSound } from './swarm-sound';

export const swarmSupported = () =>
  typeof window !== 'undefined' &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches &&
  'highlights' in CSS;

export const swarmVisit = () => swarmSupported() && window.self === window.top;

let session = true;
const built = new Set<string>();
let running = false;
let stopRun: (() => void) | null = null;
let gated = false;

export function swarmPage(path: string, waitMs = 0) {
  if (!swarmVisit() || !session || built.has(path)) {
    document.documentElement.classList.remove('swarming');
    return;
  }
  built.add(path);
  void startSwarm(waitMs);
}

export function replaySwarm() {
  if (!swarmSupported()) return;
  stopSwarm();
  session = true;
  gated = true;
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  setTimeout(() => {
    void startSwarm(0);
  }, 50);
}

export function stopSwarm() {
  stopRun?.();
}

function gate() {
  if (gated) return Promise.resolve();
  gated = true;
  return new Promise<void>((go) => {
    const g = document.createElement('div');
    g.className = 'sw-gate';
    g.setAttribute('data-swarm-skip', '');
    g.innerHTML = `<button type="button" aria-label="Build">${[...'Build'].map((c) => `<span>${c}</span>`).join('')}</button>`;
    document.body.append(g);
    const b = g.querySelector('button')!;
    const run = buildGate(g, b);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        start();
      }
    };
    const start = () => {
      for (const ev of ['wheel', 'touchmove']) removeEventListener(ev, start);
      removeEventListener('keydown', key);
      run.kill();
      g.remove();
      go();
    };
    b.addEventListener('click', start);
    for (const ev of ['wheel', 'touchmove']) addEventListener(ev, start, { passive: true });
    addEventListener('keydown', key);
  });
}

const HAND =
  '<svg width="36" height="36" viewBox="0 0 24 24" fill="#fff" stroke="#0d0d12" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M6 4a2 2 0 0 1 4 0v5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L6 14.5z"/>' +
  '<path d="M10 9v3M14 10v2.5M18 11v2" fill="none"/></svg>';
const SPARKS = `<span class="sw-sparks">${['#14b8a6', '#2dd4bf', '#06b6d4', '#0071e3', '#2997ff', '#6366f1']
  .map((c, i) => `<b style="--c:${c};--a:${i * 60 - 150}deg"></b>`)
  .join('')}</span>`;

function buildGate(g: HTMLElement, b: HTMLButtonElement) {
  const k = Math.floor(Math.random() * NAMES.length);
  const color = COLORS[k % COLORS.length];
  const fg = fgFor(color);
  const letters = [...b.children] as HTMLElement[];
  const sw = document.createElement('div');
  sw.className = 'sw';
  sw.innerHTML =
    `<div class="sw-sel" style="--c:${color};--fg:${fg}"><i></i><i></i><i></i><i></i><span></span></div><div class="sw-caret" style="--c:${color}"></div>` +
    `<div class="sw-cur" style="--c:${color};--fg:${fg};color:${color}">${ARROW}<span class="sw-tag">${NAMES[k]}</span></div>`;
  g.append(sw);
  const [sel, caret, cur] = [...sw.children] as HTMLElement[];
  const dims = sel.querySelector('span')!;
  const box = () => b.getBoundingClientRect();
  const p = { x: -40, y: innerHeight * 0.62, w: 0, h: 0 };
  b.style.clipPath = 'inset(0 100% 100% 0)';
  const draw = () => {
    const r = box();
    cur.style.transform = `translate(${p.x}px, ${p.y}px)`;
    sel.style.transform = `translate(${r.left}px, ${r.top}px)`;
    sel.style.width = `${p.w}px`;
    sel.style.height = `${p.h}px`;
    dims.textContent = `${Math.round(p.w)} × ${Math.round(p.h)}`;
    if (p.w) b.style.clipPath = `inset(0 ${r.width - p.w}px ${r.height - p.h}px 0)`;
  };
  const caretAt = (i: number) => {
    const l = letters[Math.max(i, 0)].getBoundingClientRect();
    caret.style.transform = `translate(${i < 0 ? l.left : l.right}px, ${l.top + l.height * 0.12}px)`;
    caret.style.height = `${l.height * 0.7}px`;
  };
  draw();
  const tl = gsap
    .timeline({ delay: 0.2, onUpdate: draw })
    .add(() => playSwarmSound('arrive', { pan: -0.6, dur: 0.3 }))
    .to(p, { x: () => box().left, y: () => box().top, duration: 0.4, ease: 'power3.out' })
    .add(() => {
      cur.classList.add('tap');
      sel.classList.add('on');
      playSwarmSound('tap');
      playSwarmSound('draw', { dur: 0.35 });
    })
    .to(p, { x: () => box().right, y: () => box().bottom, w: () => box().width, h: () => box().height, duration: 0.3, ease: 'power2.inOut' })
    .add(() => {
      cur.classList.remove('tap');
      sel.classList.remove('on');
      b.style.clipPath = '';
      caretAt(-1);
      caret.classList.add('on');
    })
    .to(p, { x: () => letters[0].getBoundingClientRect().left, y: () => box().bottom - 6, duration: 0.2, ease: 'power2.inOut' });

  letters.forEach((l, i) =>
    tl.add(() => {
      l.style.opacity = '1';
      caretAt(i);
      playSwarmSound('key');
    }, `+=${i ? 0.06 : 0.03}`),
  );

  tl.add(() => {
    caret.classList.remove('on');
    playSwarmSound('leave', { pan: 0.6, dur: 0.35 });
  }, '+=0.15')
    .to(p, { x: () => innerWidth + 60, y: () => p.y - 120, duration: 0.4, ease: 'power2.in' })
    .add(() => {
      sw.remove();
      p.w = 0;
      b.style.clipPath = '';
      const hint = document.createElement('i');
      hint.className = 'sw-tapper';
      hint.innerHTML = `${HAND}${SPARKS}<span class="sw-tag" style="--c:var(--foreground);--fg:var(--background)">Click</span>`;
      b.append(hint);
      b.classList.add('is-hinted');
    });
  return tl;
}

export async function startSwarm(waitMs = 0) {
  if (running || !swarmSupported()) {
    document.documentElement.classList.remove('swarming');
    return;
  }
  running = true;
  try {
    const [{ runSwarm }] = await Promise.all([
      import('./swarm-engine'),
      Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]),
      gate(),
    ]);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const run = runSwarm(waitMs);
    stopRun = run.stop;
    if ((await run.done) === 'skipped') session = false;
  } catch (e) {
    console.error('[swarm] failed, showing the page', e);
  } finally {
    document.documentElement.classList.remove('swarming');
    stopRun = null;
    running = false;
  }
}
