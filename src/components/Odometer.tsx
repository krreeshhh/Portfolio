'use client';

import { useEffect, useState } from 'react';

export interface OdometerProps {
  value: number | string;
  className?: string;
  /** Format numeric values with locale separators (default: false) */
  format?: boolean;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

function DigitColumn({
  digit,
  reducedMotion,
}: {
  digit: number;
  reducedMotion: boolean;
}) {
  return (
    <span
      className="relative inline-block h-[1em] overflow-hidden align-top leading-none"
      aria-hidden="true"
    >
      <span
        className="flex flex-col tabular-nums will-change-transform"
        style={{
          transform: `translateY(-${digit}em)`,
          transition: reducedMotion
            ? 'none'
            : 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {DIGITS.map((d) => (
          <span
            key={d}
            className="inline-flex h-[1em] shrink-0 items-center justify-center leading-none"
          >
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

export function Odometer({ value, className = '', format = false }: OdometerProps) {
  const formatted =
    typeof value === 'number'
      ? format
        ? value.toLocaleString('en-US')
        : String(Math.max(0, Math.floor(value)))
      : value;

  const [mounted, setMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);

    const frame = requestAnimationFrame(() => {
      setMounted(true);
    });

    return () => {
      cancelAnimationFrame(frame);
      mq.removeEventListener('change', onChange);
    };
  }, []);

  const chars = formatted.split('');

  return (
    <span
      className={`inline-flex items-baseline tabular-nums h-[1lh] leading-none ${className}`.trim()}
      aria-label={formatted}
    >
      {chars.map((char, idx) => {
        const num = Number(char);
        const isDigit = char >= '0' && char <= '9' && !Number.isNaN(num);
        if (!isDigit) {
          return (
            <span key={`sep-${idx}`} aria-hidden="true" className="inline-block h-[1lh] leading-none">
              {char}
            </span>
          );
        }
        const activeDigit = mounted || reducedMotion ? num : 0;
        return (
          <DigitColumn
            key={`digit-${chars.length - idx}`}
            digit={activeDigit}
            reducedMotion={reducedMotion}
          />
        );
      })}
    </span>
  );
}

export default Odometer;
