"use client";

import React, { useEffect, useId, useState } from "react";
import { useSite } from "./SiteProvider";

function CrayonFilter({
  id,
  wobble = 3.5,
  grain = true,
}: {
  id: string;
  wobble?: number;
  grain?: boolean;
}) {
  return (
    <filter
      id={id}
      x="-8%"
      y="-8%"
      width="116%"
      height="116%"
      colorInterpolationFilters="sRGB"
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.028"
        numOctaves={2}
        seed={2}
        result="wob"
      >
        <animate
          attributeName="seed"
          values="2;6;11"
          dur="1.1s"
          calcMode="discrete"
          repeatCount="indefinite"
        />
      </feTurbulence>
      <feDisplacementMap
        in="SourceGraphic"
        in2="wob"
        scale={wobble}
        xChannelSelector="R"
        yChannelSelector="G"
        result="wobbly"
      />
      {grain ? (
        <>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.95 0.32"
            numOctaves={2}
            seed={13}
            result="tooth"
          />
          <feColorMatrix
            in="tooth"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.2"
            result="toothA"
          />
          <feComposite
            in="wobbly"
            in2="toothA"
            operator="in"
            result="grainy"
          />
          <feComponentTransfer in="wobbly" result="under">
            <feFuncA type="linear" slope={0.72} />
          </feComponentTransfer>
          <feMerge result="painted">
            <feMergeNode in="under" />
            <feMergeNode in="grainy" />
          </feMerge>
        </>
      ) : (
        <feMerge result="painted">
          <feMergeNode in="wobbly" />
        </feMerge>
      )}
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.014"
        numOctaves={3}
        seed={5}
        result="mottle"
      />
      <feColorMatrix
        in="mottle"
        type="matrix"
        values="0.4 0 0 0 0.72  0.4 0 0 0 0.72  0.4 0 0 0 0.72  0 0 0 0 1"
        result="tone"
      />
      <feBlend in="painted" in2="tone" mode="multiply" result="toned" />
      <feComposite in="toned" in2="painted" operator="in" />
    </filter>
  );
}

const CODE_TOKENS = [
  { x: -13, y: 15, text: "{", delay: 0.2 },
  { x: 68, y: 15, text: "}", delay: 0.35 },
];

const SKETCH_GRID = [14, 20, 26, 32, 38, 44, 50, 56, 62, 68];
const SKETCH_RULER = Array.from({ length: 22 }, (_, i) => 14 + 1.5 * i);
const SKETCH_PINS: [number, number][] = [
  [14.5, 15.5],
  [65.5, 15.5],
];

const ROLE_PAIRS = [
  { first: "Software", firstWidth: 68, second: "Developer", secondWidth: 92 },
  { first: "System", firstWidth: 58, second: "Designer", secondWidth: 78 },
  { first: "Tech", firstWidth: 40, second: "Enthusiast", secondWidth: 96 },
] as const;

export function HeroSection() {
  const { playClick } = useSite();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState<"design" | "engineer" | null>(null);
  const [roleIdx, setRoleIdx] = useState(0);
  const [teardownOpen, setTeardownOpen] = useState(false);
  const [isDesktopHover, setIsDesktopHover] = useState(true);

  useEffect(() => {
    if (roleOpen !== null) return;
    const id = window.setInterval(() => {
      setRoleIdx((i) => (i + 1) % ROLE_PAIRS.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [roleOpen]);

  const activeRole = ROLE_PAIRS[roleIdx];

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (hover: hover)");
    setIsDesktopHover(mq.matches);
    const onChange = () => setIsDesktopHover(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (isDesktopHover) return;
    const onDocDown = (e: PointerEvent) => {
      if (!(e.target instanceof Element)) return;
      if (!e.target.closest("[data-avatar-trigger]")) setAvatarOpen(false);
      if (!e.target.closest("[data-role-word]")) setRoleOpen(null);
      if (!e.target.closest("[data-teardown]")) setTeardownOpen(false);
    };
    document.addEventListener("pointerdown", onDocDown);
    return () => document.removeEventListener("pointerdown", onDocDown);
  }, [isDesktopHover]);

  const hoverBind = (
    setter: (open: boolean) => void,
    toggle: () => void,
    pitch: number
  ) =>
    isDesktopHover
      ? {
          onMouseEnter: () => {
            setter(true);
            playClick(pitch);
          },
          onMouseLeave: () => setter(false),
          onClick: () => setter(true),
          onFocus: (e: React.FocusEvent<HTMLButtonElement>) => {
            if (e.currentTarget.matches(":focus-visible")) setter(true);
          },
          onBlur: () => setter(false),
          onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === "Escape") setter(false);
          },
        }
      : {
          onClick: () => {
            toggle();
            playClick(pitch);
          },
        };

  const isDesign = roleOpen === "design";
  const isEngineer = roleOpen === "engineer";

  return (
    <>
      <h1
        className="animate-in relative hover:z-50 has-data-[state=open]:z-50"
        style={{ animationDelay: "0ms" }}
      >
        <button
          type="button"
          data-avatar-trigger="true"
          data-cuelume-tap="true"
          data-state={avatarOpen ? "open" : "closed"}
          aria-expanded={avatarOpen}
          className="text-foreground relative inline-block cursor-pointer font-medium"
          {...hoverBind(
            setAvatarOpen,
            () => setAvatarOpen((v) => !v),
            620
          )}
        >
          Krishna Prasath
          {avatarOpen && (
            <span
              className={`pointer-events-none absolute z-50 ${
                isDesktopHover
                  ? "top-1/2 right-full -translate-y-1/2 pr-3"
                  : "top-full left-1/2 -translate-x-1/2 pt-2"
              }`}
            >
              <span className="animate-in relative block size-24">
                <svg
                  width="0"
                  height="0"
                  className="absolute"
                  aria-hidden="true"
                >
                  <filter
                    id={`bleed-${uid}`}
                    x="-30%"
                    y="-30%"
                    width="160%"
                    height="170%"
                  >
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency="0.09 0.018"
                      numOctaves={2}
                      seed={4}
                    />
                    <feDisplacementMap
                      in="SourceGraphic"
                      scale={22}
                      xChannelSelector="R"
                      yChannelSelector="G"
                    />
                    <feGaussianBlur stdDeviation="1.4" />
                  </filter>
                </svg>
                <span
                  className="absolute inset-0 scale-110 opacity-80 [mask-image:linear-gradient(to_right,transparent,black_18%,black_82%,transparent),linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)] [mask-composite:intersect]"
                  style={{ filter: `url(#bleed-${uid})` }}
                >
                  <img
                    src="/avatar.webp"
                    alt=""
                    width={96}
                    height={96}
                    className="size-full rounded-xl object-cover"
                  />
                </span>
                <img
                  src="/avatar.webp"
                  alt="Krishna Prasath"
                  width={96}
                  height={96}
                  className="relative size-full rounded-xl object-cover [mask-image:linear-gradient(to_right,transparent,black_18%,black_82%,transparent),linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)] [mask-composite:intersect]"
                />
              </span>
            </span>
          )}
        </button>
        <span className="text-muted-foreground block font-normal">
        <button
          type="button"
          data-role-word="true"
          data-cuelume-tap="true"
          data-state={isDesign ? "open" : "closed"}
          aria-expanded={isDesign}
          className={`relative inline-block cursor-help underline decoration-dashed decoration-1 underline-offset-4 transition-colors duration-(--motion-dur-slow) ${
            isDesign
              ? "text-foreground decoration-transparent"
              : "text-foreground decoration-neutral-500/45 hover:decoration-neutral-500/80 dark:decoration-neutral-400/45 dark:hover:decoration-neutral-400/80"
          }`}
          {...hoverBind(
            (o) => setRoleOpen(o ? "design" : null),
            () => setRoleOpen((v) => (v === "design" ? null : "design")),
            680
          )}
        >
          <span key={activeRole.first} className="animate-in inline-block">
            {activeRole.first}
          </span>
          {isDesign && (
            <>
              <svg
                viewBox={`0 0 ${activeRole.firstWidth} 29`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 size-full overflow-visible"
              >
                <defs>
                  <CrayonFilter
                    id={`role-crayon-${uid}-word`}
                    wobble={1.0}
                    grain={false}
                  />
                </defs>
                <g filter={`url(#role-crayon-${uid}-word)`}>
                  <path
                    d={`M2 23C16 20 ${Math.round(activeRole.firstWidth * 0.65)} 20 ${activeRole.firstWidth - 2} 22`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    pathLength={1}
                    className="animate-[draw_450ms_var(--motion-ease-in-out)_100ms_forwards] [stroke-dasharray:1] [stroke-dashoffset:1]"
                  />
                  {activeRole.first === "Software" &&
                    CODE_TOKENS.map((tok) => (
                      <text
                        key={tok.text}
                        x={tok.x}
                        y={tok.y}
                        fill="currentColor"
                        fontSize="13"
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        fontWeight="600"
                        style={{
                          animation: `bab-place 0.3s var(--motion-ease-out) ${tok.delay}s both`,
                        }}
                      >
                        {tok.text}
                      </text>
                    ))}
                  {activeRole.first === "System" && (
                    <>
                      <circle cx="-8" cy="14" r="2.2" fill="currentColor" />
                      <circle cx={activeRole.firstWidth + 6} cy="14" r="2.2" fill="currentColor" />
                    </>
                  )}
                  {activeRole.first === "Tech" && (
                    <path
                      d={`M${activeRole.firstWidth + 5} 8L${activeRole.firstWidth + 1} 14H${activeRole.firstWidth + 5}L${activeRole.firstWidth + 2} 20`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </g>
              </svg>
              <span
                className={`pointer-events-none absolute z-50 ${
                  isDesktopHover
                    ? "top-1/2 right-full -translate-y-1/2 pr-3"
                    : "top-full left-1/2 -translate-x-1/2 pt-2"
                }`}
              >
                {activeRole.first === "Software" && (
                  <svg
                    viewBox="0 0 80 80"
                    className="animate-in block size-22"
                    aria-hidden="true"
                  >
                    <rect
                      x="10"
                      y="14"
                      width="60"
                      height="52"
                      rx="6"
                      fill="#171717"
                      stroke="#404040"
                      strokeWidth="1.2"
                    />
                    <circle cx="17" cy="21" r="1.7" fill="#737373" />
                    <circle cx="22.5" cy="21" r="1.7" fill="#737373" />
                    <circle cx="28" cy="21" r="1.7" fill="#737373" />
                    <path d="M10 27H70" stroke="#2e2e2e" strokeWidth="1" />
                    <path
                      d="M17 34H34"
                      stroke="#fafafa"
                      strokeWidth="2"
                      strokeLinecap="round"
                      pathLength={1}
                      className="animate-[draw_350ms_ease-out_0.1s_forwards] [stroke-dasharray:1] [stroke-dashoffset:1]"
                    />
                    <path
                      d="M21 41H52"
                      stroke="#a3a3a3"
                      strokeWidth="2"
                      strokeLinecap="round"
                      pathLength={1}
                      className="animate-[draw_400ms_ease-out_0.25s_forwards] [stroke-dasharray:1] [stroke-dashoffset:1]"
                    />
                    <path
                      d="M21 48H44"
                      stroke="#d4d4d4"
                      strokeWidth="2"
                      strokeLinecap="round"
                      pathLength={1}
                      className="animate-[draw_380ms_ease-out_0.4s_forwards] [stroke-dasharray:1] [stroke-dashoffset:1]"
                    />
                    <path
                      d="M17 55H29"
                      stroke="#fafafa"
                      strokeWidth="2"
                      strokeLinecap="round"
                      pathLength={1}
                      className="animate-[draw_300ms_ease-out_0.55s_forwards] [stroke-dasharray:1] [stroke-dashoffset:1]"
                    />
                    <rect
                      x="32"
                      y="53.5"
                      width="3"
                      height="3.5"
                      fill="#fafafa"
                      className="animate-pulse"
                    />
                  </svg>
                )}

                {activeRole.first === "System" && (
                  <svg
                    viewBox="0 0 80 80"
                    className="animate-in block size-22"
                    aria-hidden="true"
                  >
                    <rect
                      x="10"
                      y="14"
                      width="60"
                      height="52"
                      rx="6"
                      fill="#171717"
                      stroke="#404040"
                      strokeWidth="1.2"
                    />
                    <rect x="18" y="21" width="44" height="10" rx="2" fill="#262626" stroke="#525252" strokeWidth="0.9" />
                    <circle cx="24" cy="26" r="1.6" fill="#fafafa" />
                    <path d="M30 26H54" stroke="#a3a3a3" strokeWidth="1.6" strokeLinecap="round" />
                    <rect x="18" y="35" width="44" height="10" rx="2" fill="#262626" stroke="#525252" strokeWidth="0.9" />
                    <circle cx="24" cy="40" r="1.6" fill="#a3a3a3" />
                    <path d="M30 40H48" stroke="#737373" strokeWidth="1.6" strokeLinecap="round" />
                    <rect x="18" y="49" width="44" height="10" rx="2" fill="#262626" stroke="#525252" strokeWidth="0.9" />
                    <circle cx="24" cy="54" r="1.6" fill="#fafafa" className="animate-pulse" />
                    <path d="M30 54H52" stroke="#d4d4d4" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                )}

                {activeRole.first === "Tech" && (
                  <svg
                    viewBox="0 0 80 80"
                    className="animate-in block size-22"
                    aria-hidden="true"
                  >
                    <rect
                      x="10"
                      y="14"
                      width="60"
                      height="52"
                      rx="6"
                      fill="#171717"
                      stroke="#404040"
                      strokeWidth="1.2"
                    />
                    <rect x="30" y="30" width="20" height="20" rx="3" fill="#262626" stroke="#fafafa" strokeWidth="1.2" />
                    <path
                      d="M35 23V30 M45 23V30 M35 50V57 M45 50V57 M23 35H30 M23 45H30 M50 35H57 M50 45H57"
                      stroke="#a3a3a3"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                    <circle cx="40" cy="40" r="4" fill="#fafafa" className="animate-pulse" />
                  </svg>
                )}
              </span>
            </>
          )}
        </button>{" "}
        <button
          type="button"
          data-role-word="true"
          data-cuelume-tap="true"
          data-state={isEngineer ? "open" : "closed"}
          aria-expanded={isEngineer}
          className={`relative inline-block cursor-help underline decoration-dashed decoration-1 underline-offset-4 transition-colors duration-(--motion-dur-slow) ${
            isEngineer
              ? "text-foreground decoration-transparent"
              : "text-foreground decoration-neutral-500/45 hover:decoration-neutral-500/80 dark:decoration-neutral-400/45 dark:hover:decoration-neutral-400/80"
          }`}
          {...hoverBind(
            (o) => setRoleOpen(o ? "engineer" : null),
            () => setRoleOpen((v) => (v === "engineer" ? null : "engineer")),
            740
          )}
        >
          <span key={activeRole.second} className="animate-in inline-block">
            {activeRole.second}
          </span>
          {isEngineer && (
            <>
              <svg
                viewBox={`0 0 ${activeRole.secondWidth} 29`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 size-full overflow-visible"
              >
                <g className="blueprint-guides" stroke="#737373" strokeWidth="0.6" opacity="0.6">
                  <path d={`M-4 6H${activeRole.secondWidth + 4}`} className="blueprint-row" />
                  <path d={`M-4 22H${activeRole.secondWidth + 4}`} className="blueprint-row" />
                  <path d="M0 2V27" className="blueprint-col" />
                  <path d={`M${activeRole.secondWidth - 2} 2V27`} className="blueprint-col" />
                </g>
              </svg>
              <span
                className={`pointer-events-none absolute z-50 ${
                  isDesktopHover
                    ? "top-1/2 left-full -translate-y-1/2 pl-3"
                    : "top-full left-1/2 -translate-x-1/2 pt-2"
                }`}
              >
                <svg
                  viewBox="0 0 80 80"
                  className="block size-22"
                  aria-hidden="true"
                >
                  <defs>
                    <CrayonFilter id={`sk-crayon-${uid}`} />
                  </defs>
                  <rect
                    className="sk-paper"
                    x="10.5"
                    y="12.5"
                    width="59"
                    height="55"
                    rx="2"
                    fill="#171717"
                    transform="rotate(-3 40 40)"
                  />
                  <g filter={`url(#sk-crayon-${uid})`}>
                    <g className="sk-paper" transform="rotate(-3 40 40)">
                      <rect
                        x="9"
                        y="11"
                        width="62"
                        height="58"
                        rx="2.5"
                        fill="#171717"
                      />
                      <g stroke="#404040" strokeWidth="0.3">
                        {SKETCH_GRID.map((v) => (
                          <path key={`v${v}`} d={`M${v} 12V68`} />
                        ))}
                        {SKETCH_GRID.slice(0, 9).map((h) => (
                          <path key={`h${h}`} d={`M10 ${h}H70`} />
                        ))}
                      </g>
                      <g fill="none" stroke="#cfe0f7" strokeWidth="0.4">
                        <rect x="11.5" y="13.5" width="57" height="53" rx="0.6" />
                        <rect x="52" y="59" width="16.5" height="7.5" />
                        <path d="M52 62.5H68.5M60 59V62.5" />
                        <path
                          d="M53.5 61H57.5M61.5 61H66.5M53.5 64.8H58.5"
                          strokeWidth="0.55"
                          opacity="0.7"
                        />
                      </g>
                      <g>
                        <rect
                          x="13"
                          y="58.6"
                          width="35"
                          height="4.6"
                          rx="0.5"
                          fill="#dfe4ea"
                        />
                        <rect
                          x="13"
                          y="62.4"
                          width="35"
                          height="0.8"
                          fill="#b3bcc6"
                        />
                        {SKETCH_RULER.map((x, idx) => (
                          <path
                            key={x}
                            d={`M${x} 58.6V${idx % 5 === 0 ? 60.8 : 59.7}`}
                            stroke="#5f6b78"
                            strokeWidth="0.25"
                          />
                        ))}
                      </g>
                      {SKETCH_PINS.map(([cx, cy]) => (
                        <g key={cx}>
                          <circle
                            cx={cx + 0.6}
                            cy={cy + 0.7}
                            r="1.7"
                            fill="#0a0a0a"
                            opacity="0.6"
                          />
                          <circle cx={cx} cy={cy} r="1.7" fill="#e5484d" />
                          <circle
                            cx={cx - 0.55}
                            cy={cy - 0.55}
                            r="0.6"
                            fill="#ffb3b3"
                          />
                        </g>
                      ))}
                    </g>

                    {activeRole.second === "Developer" && (
                      <g transform="rotate(-6 40 38)">
                        <g
                          className="sk-guides"
                          fill="none"
                          stroke="#a3a3a3"
                          strokeWidth="0.35"
                        >
                          <path d="M14 36H66" />
                          <path d="M40 16V56" />
                        </g>
                        <path
                          className="sk-line"
                          pathLength={1}
                          d="M31 27H49V45H31Z M21 36H31 M49 36H59 M40 18V27 M40 45V54"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1"
                        />
                        <path
                          className="sk-hole"
                          pathLength={1}
                          d="M35 31H45V41H35Z"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="0.8"
                        />
                        <g className="sk-part">
                          <rect
                            className="sk-shadow"
                            x="31"
                            y="27"
                            width="18"
                            height="18"
                            rx="2"
                            fill="#0a0a0a"
                            transform="translate(1.4 2.2)"
                          />
                          <rect
                            x="31"
                            y="27"
                            width="18"
                            height="18"
                            rx="2"
                            fill="#e5e5e5"
                          />
                          <rect x="35" y="31" width="10" height="10" rx="1" fill="#171717" />
                          <circle cx="21" cy="36" r="2.2" fill="#e5e5e5" />
                          <circle cx="59" cy="36" r="2.2" fill="#e5e5e5" />
                          <circle cx="40" cy="18" r="2.2" fill="#e5e5e5" />
                          <circle cx="40" cy="54" r="2.2" fill="#e5e5e5" />
                        </g>
                      </g>
                    )}

                    {activeRole.second === "Designer" && (
                      <g transform="rotate(-3 40 38)">
                        <g
                          className="sk-guides"
                          fill="none"
                          stroke="#a3a3a3"
                          strokeWidth="0.35"
                        >
                          <path d="M18 24H62" />
                          <path d="M18 48H62" />
                        </g>
                        <path
                          className="sk-line"
                          pathLength={1}
                          d="M22 45C28 24 52 24 58 45 M24 27H56"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.1"
                          strokeLinecap="round"
                        />
                        <path
                          className="sk-hole"
                          pathLength={1}
                          d="M20 21H60V51H20Z"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="0.7"
                        />
                        <g className="sk-part">
                          <rect
                            x="20"
                            y="21"
                            width="40"
                            height="30"
                            rx="2.5"
                            fill="#0a0a0a"
                            stroke="#e5e5e5"
                            strokeWidth="1"
                          />
                          <path
                            d="M24 44C30 27 50 27 56 44"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                          />
                          <path
                            d="M26 28H54"
                            fill="none"
                            stroke="#737373"
                            strokeWidth="1"
                            strokeDasharray="2 2"
                          />
                          <circle cx="24" cy="44" r="2" fill="#fafafa" />
                          <circle cx="56" cy="44" r="2" fill="#fafafa" />
                          <circle cx="40" cy="28" r="2.2" fill="#a3a3a3" />
                        </g>
                      </g>
                    )}

                    {activeRole.second === "Enthusiast" && (
                      <g transform="rotate(-3 40 37)">
                        <g
                          className="sk-guides"
                          fill="none"
                          stroke="#a3a3a3"
                          strokeWidth="0.35"
                        >
                          <path d="M16 37H64" />
                          <path d="M40 15V55" />
                        </g>
                        <path
                          className="sk-line"
                          pathLength={1}
                          d="M40 23A14 14 0 1 1 39.9 23Z M40 29A8 8 0 1 1 39.9 29Z"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="0.9"
                        />
                        <path
                          className="sk-hole"
                          pathLength={1}
                          d="M42 29L36 38H41L38 45L45 36H40Z"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="0.9"
                        />
                        <g className="sk-part">
                          <circle
                            cx="40"
                            cy="37"
                            r="14"
                            fill="none"
                            stroke="#737373"
                            strokeWidth="0.9"
                            strokeDasharray="2 2"
                          />
                          <circle cx="52" cy="30" r="2.2" fill="#e5e5e5" />
                          <circle cx="28" cy="44" r="2.2" fill="#e5e5e5" />
                          <path
                            d="M42 29L36 38H41L38 45L45 36H40Z"
                            fill="#ffffff"
                          />
                        </g>
                      </g>
                    )}

                    <g className="sk-pencil">
                      <g transform="rotate(35)">
                        <rect
                          x="-1.6"
                          y="-26"
                          width="3.2"
                          height="20"
                          rx="0.4"
                          fill="#f4b942"
                        />
                        <polygon points="-1.6,-6 1.6,-6 0,0" fill="#f2d6b3" />
                        <polygon points="-0.6,-2.2 0.6,-2.2 0,0" fill="#222" />
                        <rect
                          x="-1.6"
                          y="-29"
                          width="3.2"
                          height="3"
                          fill="#cfd5dc"
                        />
                        <path
                          d="M-1.6 -29H1.6V-31.5Q0 -33 -1.6 -31.5Z"
                          fill="#ff86b6"
                        />
                      </g>
                    </g>
                  </g>
                </svg>
              </span>
            </>
          )}
        </button>
        </span>
      </h1>

      <p
        className="animate-in text-muted-foreground leading-relaxed"
        style={{ animationDelay: "0ms" }}
      >
        18 • Frontend, backend, cloud, automation — if it runs, I&apos;ll
        probably build it.
      </p>

      <p
        className="animate-in text-muted-foreground relative leading-relaxed hover:z-50 has-data-[state=open]:z-50"
        style={{ animationDelay: "60ms" }}
      >
        Exploring full-stack systems, Linux, and ML. I like to{" "}
        <button
          type="button"
          data-teardown="true"
          data-cuelume-tap="true"
          data-state={teardownOpen ? "open" : "closed"}
          aria-expanded={teardownOpen}
          className="text-foreground relative inline-block cursor-help underline decoration-amber-500/45 decoration-dashed decoration-1 underline-offset-4 transition-colors hover:decoration-amber-500/80"
          {...hoverBind(
            setTeardownOpen,
            () => setTeardownOpen((v) => !v),
            560
          )}
        >
          reverse-engineer
          {teardownOpen && (
            <span className="pointer-events-none absolute bottom-full left-1/2 z-50 -translate-x-1/2 pb-2">
              <span className="relative flex flex-col items-center rounded-2xl bg-[radial-gradient(closest-side,var(--background)_55%,transparent)] p-3">
                <svg
                  viewBox="0 0 80 80"
                  className="block size-22"
                  aria-hidden="true"
                >
                  <defs>
                    <CrayonFilter id={`td-crayon-${uid}`} />
                  </defs>
                  <path
                    className="td-guide"
                    d="M40 4V74"
                    stroke="#9aa4b1"
                    strokeWidth="0.5"
                    strokeDasharray="1.6 1.4"
                    fill="none"
                  />
                  <g filter={`url(#td-crayon-${uid})`}>
                    <ellipse
                      cx="40"
                      cy="74"
                      rx="15"
                      ry="1.8"
                      fill="#1f2328"
                      opacity="0.14"
                    />
                    <g>
                      <path
                        d="M27 59H53L52 66H28Z"
                        fill="#2f343b"
                      />
                      <path
                        d="M33.5 66H35V70.5H33.5ZM45 66H46.5V70.5H45Z"
                        fill="#9aa4b1"
                      />
                    </g>
                    <g
                      className="td-part"
                      style={
                        {
                          "--td-delay": "0.05s",
                          "--td-from": "14px",
                        } as React.CSSProperties
                      }
                    >
                      <path
                        d="M37 45Q40 47 43 45M37 48.5Q40 50.5 43 48.5M37 52Q40 54 43 52"
                        fill="none"
                        stroke="#c3ccd5"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                    </g>
                    <g
                      className="td-part"
                      style={
                        {
                          "--td-delay": "0.08s",
                          "--td-from": "16px",
                        } as React.CSSProperties
                      }
                    >
                      <rect
                        x="33"
                        y="33"
                        width="14"
                        height="8"
                        rx="1.5"
                        fill="#4a5058"
                      />
                      <rect
                        x="37.5"
                        y="29"
                        width="5"
                        height="5"
                        rx="0.8"
                        fill="#e5484d"
                      />
                    </g>
                    <g
                      className="td-part"
                      style={
                        {
                          "--td-delay": "0.1s",
                          "--td-from": "20px",
                        } as React.CSSProperties
                      }
                    >
                      <path
                        d="M26 18H54L57 25Q57 27 55 27H25Q23 27 23 25Z"
                        fill="#dcd6ca"
                      />
                      <path
                        d="M30 10H50Q52 10 52.5 12L54 18H26L27.5 12Q28 10 30 10Z"
                        fill="#f4f1ea"
                      />
                      <path
                        d="M31 13.5Q40 16 49 13.5"
                        fill="none"
                        stroke="#fffdf8"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                    </g>
                  </g>
                </svg>
                <span className="font-handwriting -mt-1 rotate-[-5deg] text-sm text-amber-700 dark:text-amber-400">
                  coming soon
                </span>
              </span>
            </span>
          )}
        </button>{" "}
        things and rebuild from scratch.
      </p>
    </>
  );
}
