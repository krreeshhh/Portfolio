// Swarm engine: reads the live page into layers (boxes, lines, media, text), blanks it, then a crowd of named
// cursors rebuilds it on the real DOM. Boxes are dragged out as selections, media fades in inside a frame, text is typed.
// Nothing is copied or re-rendered: boxes are hidden with an inline clip-path, media with opacity, and untyped
// text with a CSS highlight (color: transparent), so the layout never moves and everything is restored exactly.
import { ARROW, COLORS, NAMES, fgFor } from './swarm-cursor';
import { playSwarmSound } from './swarm-sound';

type Kind = 'box' | 'line' | 'media' | 'text';
type Task = {
  kind: Kind;
  el: HTMLElement;
  parent: Task | null;
  state: 0 | 1 | 2; // pending, taken, done
  r?: DOMRect;
  px?: number;
  py?: number;
  saved?: string;
  node?: Text;
  full?: Range;
  hidden?: Range;
};
type Phase = 'idle' | 'move' | 'work' | 'rest' | 'leave';
type Cursor = {
  root: HTMLDivElement;
  sel: HTMLDivElement;
  dims: HTMLSpanElement;
  caret: HTMLDivElement;
  name: string;
  color: string;
  fg: string;
  i: number;
  wx: number;
  wy: number;
  x: number;
  y: number;
  fx: number;
  fy: number;
  phase: Phase;
  t: number;
  dur: number;
  wait: number;
  idle: number;
  bend: number;
  task: Task | null;
  tx: number;
  ty: number;
  fresh: boolean;
  typed: number;
  tickAt: number;
};

const ATOMIC = new Set(['img', 'svg', 'video', 'canvas', 'picture', 'iframe']);
const SKIP = new Set(['script', 'style', 'noscript', 'template', 'link', 'meta']);
const HIDE = 'sw-hide';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const seen = { opacityProperty: true, visibilityProperty: true };

function alpha(c: string) {
  if (!c || c === 'transparent') return 0;
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return 1;
  const p = m[1].split(/[\s,/]+/).filter(Boolean);
  return p.length > 3 ? parseFloat(p[3]) * (p[3].endsWith('%') ? 0.01 : 1) : 1;
}

function paint(cs: CSSStyleDeclaration, pageBg: string): 'box' | 'line' | null {
  const image = cs.backgroundImage !== 'none' && !/(^|[\s,])0px/.test(cs.backgroundSize);
  if (image || cs.boxShadow !== 'none' || (alpha(cs.backgroundColor) > 0 && cs.backgroundColor !== pageBg)) return 'box';
  const border = ['top', 'right', 'bottom', 'left'].some(
    (s) =>
      parseFloat(cs.getPropertyValue(`border-${s}-width`)) > 0 &&
      cs.getPropertyValue(`border-${s}-style`) !== 'none' &&
      alpha(cs.getPropertyValue(`border-${s}-color`)) > 0,
  );
  return border ? 'line' : null;
}

const sized = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 1 && r.height > 1;
};

function collect(root: Element): Task[] {
  const tasks: Task[] = [];
  const pageBg = getComputedStyle(document.body).backgroundColor;
  const walk = (el: Element, parent: Task | null) => {
    if (SKIP.has(el.localName) || el.hasAttribute('data-swarm-skip')) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none') return;
    if (cs.position === 'fixed' && !(el.checkVisibility?.(seen) ?? true)) return;
    const h = el as HTMLElement;
    const grid = el.childElementCount >= 24 && [...el.children].every((c) => !c.childElementCount);
    if (ATOMIC.has(el.localName) || grid) {
      if (sized(el)) tasks.push({ kind: 'media', el: h, parent, state: 0 });
      return;
    }
    let me = parent;
    const kind = !['html', 'body', 'main'].includes(el.localName) && sized(el) ? paint(cs, pageBg) : null;
    if (kind === 'box') {
      me = { kind: 'box', el: h, parent, state: 0 };
      tasks.push(me);
    } else if (kind === 'line') {
      tasks.push({ kind: 'line', el: h, parent, state: 0 });
    }
    for (const n of el.childNodes) {
      if (n.nodeType === 1) {
        walk(n as Element, me);
      } else if (n.nodeType === 3 && (n as Text).data.trim().length <= 2 && parseFloat(cs.fontSize) >= 48) {
        if (me?.el !== h && sized(h)) tasks.push({ kind: 'box', el: h, parent: me, state: 0 });
      } else if (n.nodeType === 3 && (n as Text).data.trim()) {
        const full = new Range();
        full.selectNodeContents(n);
        if (full.getBoundingClientRect().width > 0) {
          tasks.push({ kind: 'text', el: h, parent: me, state: 0, node: n as Text, full });
        }
      }
    }
  };
  walk(root, null);
  return tasks;
}

const rectOf = (t: Task) => (t.full ?? t.el).getBoundingClientRect();

function caretAt(node: Text, n: number) {
  const r = new Range();
  if (n > 0) {
    r.setStart(node, n - 1);
    r.setEnd(node, n);
    const rs = r.getClientRects();
    const b = rs[rs.length - 1];
    if (b && b.height) return { x: b.right, y: b.top, h: b.height };
  }
  r.setStart(node, 0);
  r.setEnd(node, Math.min(1, node.length));
  const b = r.getBoundingClientRect();
  return { x: b.left, y: b.top, h: b.height };
}

export type SwarmRun = { done: Promise<'done' | 'skipped'>; stop: () => void };

export function runSwarm(waitMs = 0): SwarmRun {
  let stop = () => {};
  const done = new Promise<'done' | 'skipped'>((resolve) => {
    document.documentElement.classList.remove('swarming');
    const tasks = collect(document.body);
    const highlight = new Highlight();
    for (const t of tasks) {
      const s = t.el.style;
      if (t.kind === 'box') {
        t.saved = s.clipPath;
        s.clipPath = 'inset(0 100% 100% 0)';
      } else if (t.kind === 'line') {
        t.saved = s.borderColor;
        s.borderColor = 'transparent';
      } else if (t.kind === 'media') {
        t.saved = s.opacity;
        s.opacity = '0';
      } else {
        t.hidden = t.full!.cloneRange();
        highlight.add(t.hidden);
      }
    }
    CSS.highlights.set(HIDE, highlight);

    let writes: (() => void)[] = [];
    const later = (f: () => void) => {
      writes.push(f);
    };
    const flush = () => {
      const w = writes;
      writes = [];
      for (const f of w) f();
    };

    let doneCount = 0;
    const finishTask = (t: Task) => {
      if (t.state === 2) return;
      t.state = 2;
      doneCount++;
      if (t.kind === 'box') later(() => { t.el.style.clipPath = t.saved ?? ''; });
      else if (t.kind === 'line') later(() => { t.el.style.borderColor = t.saved ?? ''; });
      else if (t.kind === 'media') later(() => { t.el.style.opacity = t.saved ?? ''; });
      else highlight.delete(t.hidden!);
    };

    const root = document.createElement('div');
    root.className = 'sw';
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('data-swarm-skip', '');
    const hud = document.createElement('div');
    hud.className = 'sw-hud';
    hud.innerHTML =
      '<span class="sw-faces"></span><span><b class="sw-n">0</b> agents</span><span><b class="sw-d">0</b>/<span class="sw-t">0</span> layers</span><i class="sw-bar"><i></i></i><span class="sw-hint">scroll to keep building</span><button type="button">Skip</button>';
    root.append(hud);
    document.body.append(root);
    const [faces, nEl, dEl, tEl, bar] = ['.sw-faces', '.sw-n', '.sw-d', '.sw-t', '.sw-bar i'].map(
      (q) => hud.querySelector<HTMLElement>(q)!,
    );
    tEl.textContent = String(tasks.length);

    const mobile = innerWidth < 700;
    const MAX = mobile ? 7 : 28;
    const MAX_RUSH = mobile ? 11 : 48;
    let rectGen = 0;
    const taskGen = new WeakMap<Task, number>();
    const onViewportChange = () => { rectGen++; };
    addEventListener('scroll', onViewportChange, { passive: true });
    addEventListener('resize', onViewportChange, { passive: true });
    const cachedRect = (t: Task): DOMRect => {
      if (!t.r || taskGen.get(t) !== rectGen) {
        t.r = rectOf(t);
        taskGen.set(t, rectGen);
      }
      return t.r;
    };
    let rush = 0;
    let pace = 1;
    let lastY = scrollY;
    const cursors: Cursor[] = [];
    let made = 0;

    let pool: { t: Task; r: DOMRect; edge: boolean }[] = [];
    let waiting = 0;
    let stuck = 0;
    let ending = false;
    let last = performance.now();
    let surveyT = 0;
    let hudT = 0;
    let raf = 0;
    const active = () => cursors.filter((c) => c.phase !== 'leave');

    function spawn(from?: 'top' | 'bottom') {
      const color = COLORS[made % COLORS.length];
      const name = NAMES[made % NAMES.length];
      const fg = fgFor(color);
      const i = made++;
      const c = document.createElement('div');
      c.className = 'sw-cur';
      c.style.cssText = `--c:${color};--fg:${fg};color:${color}`;
      c.innerHTML = `${ARROW}<span class="sw-tag">${name}</span>`;
      const sel = document.createElement('div');
      sel.className = 'sw-sel';
      sel.style.cssText = `--c:${color};--fg:${fg}`;
      sel.innerHTML = '<i></i><i></i><i></i><i></i><span></span>';
      const caret = document.createElement('div');
      caret.className = 'sw-caret';
      caret.style.cssText = `--c:${color}`;
      later(() => {
        root.prepend(sel, caret);
        root.append(c);
      });
      const side = from === 'top' ? 2 : from === 'bottom' ? 3 : Math.floor(Math.random() * 4);
      const x = side === 0 ? -30 : side === 1 ? innerWidth + 30 : rand(0, innerWidth);
      const y = side === 2 ? -30 : side === 3 ? innerHeight + 30 : rand(0, innerHeight);
      cursors.push({
        root: c,
        sel,
        dims: sel.querySelector('span')!,
        caret,
        name,
        color,
        fg,
        i,
        wx: -1e9,
        wy: -1e9,
        x,
        y,
        fx: x,
        fy: y,
        phase: 'idle',
        t: 0,
        dur: 0,
        wait: rand(0, 0.2),
        idle: 0,
        bend: 0,
        task: null,
        tx: x,
        ty: y,
        fresh: true,
        typed: 0,
        tickAt: 0,
      });
    }

    const passed = (r: DOMRect) => r.width > 0 && (r.bottom < 0 || r.right < 0);

    function inSight(t: Task, r: DOMRect) {
      const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
      const h = Math.min(r.bottom, innerHeight - 8) - Math.max(r.top, 0);
      if (w <= 0 || h <= 0) return false;
      const seenArea = w * h;
      const view = innerWidth * innerHeight;
      return t.kind === 'box' || t.kind === 'line'
        ? seenArea >= Math.min(r.width * r.height * 0.35, view * 0.25)
        : seenArea >= Math.min(r.width * r.height * 0.6, view * 0.5);
    }

    function buildable(t: Task, r: DOMRect): 'main' | 'edge' | false {
      if (!(r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth)) return false;
      const p = t.parent;
      if (p && p.state !== 2) {
        if (p.state !== 1 || p.px === undefined) return false;
        const pr = cachedRect(p);
        if (r.right > pr.left + pr.width * p.px! + 1 || r.bottom > pr.top + pr.height * p.py! + 1) return false;
      }
      const host = t.kind === 'media' ? t.el.parentElement : t.el;
      if (host && !(host.checkVisibility?.(seen) ?? true)) return false;
      return inSight(t, r) ? 'main' : 'edge';
    }

    function survey() {
      pool = [];
      waiting = 0;
      for (const t of tasks) {
        if (t.state !== 0) continue;
        const r = cachedRect(t);
        if (passed(r)) finishTask(t);
        else if (t.kind === 'box' && r.left >= innerWidth - 4 && r.top < innerHeight && r.bottom > 0) finishTask(t);
        else if (rush > 0.3 && t.kind === 'box' && r.width * r.height > innerWidth * innerHeight * 0.6 && r.top < innerHeight) finishTask(t);
        else {
          const tier = buildable(t, r);
          if (tier) pool.push({ t, r, edge: tier === 'edge' });
          else if (inSight(t, r)) waiting++;
        }
      }
    }

    function pick(c: Cursor): Task | null {
      let best: Task | null = null;
      let bestD = Infinity;
      for (const { t, r, edge } of pool) {
        if (t.state !== 0) continue;
        const d = Math.hypot(r.left - c.x, r.top - c.y) + r.top * 0.5 + (edge ? 1e6 : 0);
        if (d < bestD) {
          best = t;
          bestD = d;
        }
      }
      return best;
    }

    function startPoint(t: Task) {
      const r = cachedRect(t);
      if (t.kind === 'box' || t.kind === 'line') return { x: r.left, y: Math.max(r.top, 6) };
      if (t.kind === 'media') return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      const k = caretAt(t.node!, 0);
      return { x: k.x, y: k.y + k.h };
    }

    function workDur(t: Task) {
      const r = cachedRect(t);
      if (t.kind === 'box' || t.kind === 'line') return clamp(Math.hypot(r.width, Math.min(r.height, innerHeight)) / 1300, 0.32, 0.78);
      if (t.kind === 'media') return 0.55;
      return clamp(t.node!.length * 0.022, 0.14, 1.25);
    }

    function place(el: HTMLElement, x: number, y: number, w: number, h: number) {
      later(() => {
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        el.style.width = `${Math.max(0, w)}px`;
        el.style.height = `${Math.max(0, h)}px`;
      });
    }

    const label = (c: Cursor, text: string) => later(() => { c.dims.textContent = text; });
    const cls = (el: HTMLElement, name: string, on: boolean) => later(() => { el.classList.toggle(name, on); });
    const dimsFor = (r: DOMRect, w: number, h: number) => (r.width < 70 || r.height < 24 ? '' : `${Math.round(w)} × ${Math.round(h)}`);
    const panAt = (x: number) => clamp(x / innerWidth, 0, 1) * 2 - 1;

    function work(c: Cursor, p: number) {
      const t = c.task!;
      const r = cachedRect(t);
      if (t.kind === 'box' || t.kind === 'line') {
        const top = Math.max(r.top, 6);
        const bottom = Math.max(Math.min(r.bottom, innerHeight - 6), top);
        c.x = r.left + r.width * p;
        c.y = top + (bottom - top) * p;
        t.px = r.width ? clamp((c.x - r.left) / r.width, 0, 1) : 1;
        t.py = r.height ? clamp((c.y - r.top) / r.height, 0, 1) : 1;
        const clip = `inset(0 ${(1 - t.px) * 100}% ${(1 - t.py) * 100}% 0)`;
        if (t.kind === 'box') later(() => { t.el.style.clipPath = clip; });
        place(c.sel, r.left, r.top, c.x - r.left, c.y - r.top);
        label(c, dimsFor(r, r.width * p, r.height * p));
      } else if (t.kind === 'media') {
        c.x = r.left + r.width / 2;
        c.y = r.top + r.height / 2;
        later(() => { t.el.style.opacity = String(p); });
        place(c.sel, r.left, r.top, r.width, r.height);
        label(c, dimsFor(r, r.width, r.height));
      } else {
        const n = Math.round(t.node!.length * p);
        if (n !== c.typed) {
          c.typed = n;
          const now = performance.now();
          if (now - c.tickAt > 45) {
            c.tickAt = now;
            playSwarmSound('key', { pan: panAt(c.x) });
          }
          t.hidden!.setStart(t.node!, n);
          const k = caretAt(t.node!, n);
          if (k.h) {
            place(c.caret, k.x, k.y, 2, k.h);
            c.x = k.x + 1;
            c.y = k.y + k.h;
          }
        }
      }
    }

    function leave(c: Cursor) {
      if (c.task && c.task.state === 1) c.task.state = 0;
      c.task = null;
      cls(c.sel, 'on', false);
      cls(c.caret, 'on', false);
      cls(c.root, 'tap', false);
      c.phase = 'leave';
      c.t = 0;
      c.dur = rand(0.45, 0.75);
      c.fx = c.x;
      c.fy = c.y;
      c.tx = c.x < innerWidth / 2 ? -60 : innerWidth + 60;
      c.ty = c.y + rand(-120, 120);
      playSwarmSound('leave', { pan: panAt(c.x), dur: c.dur });
    }

    function step(c: Cursor, dt: number) {
      c.t += dt;
      switch (c.phase) {
        case 'idle': {
          if ((c.wait -= dt) > 0) break;
          c.wait = 0.08;
          const t = ending ? null : pick(c);
          if (t) {
            t.state = 1;
            c.task = t;
            c.phase = 'move';
            c.t = 0;
            c.idle = 0;
            c.fx = c.x;
            c.fy = c.y;
            const s = startPoint(t);
            const d = Math.hypot(s.x - c.x, s.y - c.y);
            c.tx = s.x;
            c.ty = s.y;
            c.dur = clamp(d / 1200, 0.22, 0.58) / pace;
            c.bend = d > 80 ? rand(-0.18, 0.18) : 0;
            if (c.fresh) {
              c.fresh = false;
              playSwarmSound('arrive', { pan: panAt(s.x), dur: c.dur });
            }
          } else if ((c.idle += 0.08) > (waiting ? 1.2 : 0.3)) {
            leave(c);
          }
          break;
        }
        case 'move': {
          const p = ease(Math.min(1, c.t / c.dur));
          const dx = c.tx - c.fx;
          const dy = c.ty - c.fy;
          const arc = Math.sin(Math.PI * p) * c.bend;
          c.x = c.fx + dx * p - dy * arc;
          c.y = c.fy + dy * p + dx * arc;
          if (c.t >= c.dur) {
            c.phase = 'work';
            c.t = 0;
            c.dur = workDur(c.task!) / pace;
            cls(c.root, 'tap', true);
            const k = c.task!.kind;
            const pan = panAt(c.x);
            playSwarmSound(k === 'media' ? 'drop' : 'tap', { pan });
            if (k === 'box' || k === 'line') playSwarmSound('draw', { pan, dur: c.dur });
            c.typed = 0;
            if (c.task!.kind !== 'text') cls(c.sel, 'on', true);
            else if (c.task!.node!.length > 2) cls(c.caret, 'on', true);
          }
          break;
        }
        case 'work': {
          if (c.task!.state === 2) {
            c.task = null;
            c.phase = 'rest';
            c.t = 0;
            c.dur = 0;
            break;
          }
          const p = Math.min(1, c.t / c.dur);
          work(c, c.task!.kind === 'text' ? p : ease(p));
          if (p >= 1) {
            finishTask(c.task!);
            c.task = null;
            c.phase = 'rest';
            c.t = 0;
            c.dur = rand(0.09, 0.22);
          }
          break;
        }
        case 'rest':
          if (c.t >= c.dur) {
            cls(c.sel, 'on', false);
            cls(c.caret, 'on', false);
            cls(c.root, 'tap', false);
            c.phase = 'idle';
            c.wait = 0;
            c.tx = c.x;
            c.ty = c.y;
          }
          break;
        case 'leave': {
          const p = ease(Math.min(1, c.t / c.dur));
          c.x = c.fx + (c.tx - c.fx) * p;
          c.y = c.fy + (c.ty - c.fy) * p;
          if (p >= 1) {
            later(() => {
              c.root.remove();
              c.sel.remove();
              c.caret.remove();
            });
            cursors.splice(cursors.indexOf(c), 1);
            return;
          }
          break;
        }
      }
      if (Math.abs(c.x - c.wx) > 0.1 || Math.abs(c.y - c.wy) > 0.1) {
        const move = `translate3d(${c.x}px, ${c.y}px, 0)`;
        later(() => { c.root.style.transform = move; });
        c.wx = c.x;
        c.wy = c.y;
      }
    }

    function renderHud() {
      const a = active();
      nEl.textContent = String(a.length);
      dEl.textContent = String(doneCount);
      bar.style.transform = `scaleX(${tasks.length ? doneCount / tasks.length : 1})`;
      hud.classList.toggle('wait', !ending && !pool.length && doneCount < tasks.length && !cursors.some((c) => c.task));
      faces.innerHTML = a
        .slice(0, 5)
        .map((c) => `<i style="--c:${c.color};--fg:${c.fg}">${c.name[0]}</i>`)
        .join('');
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      if ((surveyT -= dt) <= 0) {
        survey();
        surveyT = mobile ? 0.22 : 0.12;
      }
      const open = pool.filter((e) => e.t.state === 0).length;
      const free = cursors.filter((c) => c.phase === 'idle' || c.phase === 'rest').length;
      const dy = scrollY - lastY;
      const speed = Math.abs(dy) / Math.max(dt, 0.001);
      lastY = scrollY;
      rush = Math.max(rush * Math.exp(-dt / 0.9), Math.min(1, speed / 2500));
      pace = 1 + rush * 1.3 + clamp(open / 60, 0, 0.4);
      if (!ending) {
        const rushing = rush > 0.3;
        let n = rushing || open > 20 ? 3 : 1;
        for (let k = 0; n > 0 && open > free + k && active().length < (rushing ? MAX_RUSH : MAX); k++, n--) {
          if (rushing || Math.random() < 0.35) spawn(rushing ? (dy >= 0 ? 'bottom' : 'top') : undefined);
        }
      }
      for (const c of [...cursors]) step(c, dt);
      if ((hudT -= dt) <= 0) {
        renderHud();
        hudT = 0.1;
      }
      stuck = !pool.length && atBottom && !cursors.some((c) => c.task) ? stuck + dt : 0;
      if (!ending && (doneCount >= tasks.length || stuck > 1.2)) wrapUp();
      flush();
      if (ending && !cursors.length) {
        cleanup();
        return;
      }
      raf = requestAnimationFrame(frame);
    }

    function wrapUp() {
      ending = true;
      for (const t of tasks) finishTask(t);
      renderHud();
      root.classList.add('out');
      for (const c of cursors) if (c.phase !== 'leave') leave(c);
    }

    let skipped = false;
    let closed = false;
    function cleanup() {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(raf);
      for (const t of tasks) finishTask(t);
      flush();
      CSS.highlights.delete(HIDE);
      removeEventListener('keydown', onKey, true);
      removeEventListener('scroll', onViewportChange);
      removeEventListener('resize', onViewportChange);
      root.remove();
      resolve(skipped ? 'skipped' : 'done');
    }

    const skip = () => {
      skipped = true;
      if (!ending) wrapUp();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') skip();
    };
    hud.querySelector('button')!.addEventListener('click', skip);
    addEventListener('keydown', onKey, true);

    const begin = setTimeout(() => {
      last = performance.now();
      survey();
      raf = requestAnimationFrame(frame);
    }, waitMs);
    stop = () => {
      clearTimeout(begin);
      cleanup();
    };
  });
  return { done, stop };
}
