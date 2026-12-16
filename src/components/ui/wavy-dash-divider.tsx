'use client'

import React, { useId } from 'react'

export function WavyDashDivider({ className = '' }: { className?: string }) {
  const patternId = useId()
  return (
    <svg aria-hidden="true" className={`block h-2 w-full text-muted-foreground/35 ${className}`}>
      <defs>
        <pattern id={patternId} width="24" height="8" patternUnits="userSpaceOnUse">
          <path
            d="M0 4C3 1 8 1 12 4S21 7 24 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="3 6"
            strokeLinecap="round"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  )
}
