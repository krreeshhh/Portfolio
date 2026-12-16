"use client"

import React, { useId } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ActivityCalendar, type Activity } from 'react-activity-calendar'
import { useTheme } from 'next-themes'
import { childVariant } from './ui/animation-wrapper'

interface GithubGraphClientProps {
  data: Activity[] | null
}

const WavyDashDivider = ({ className = '' }: { className?: string }) => {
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

export function GithubGraphClient({ data }: GithubGraphClientProps) {
  const { resolvedTheme } = useTheme()
  const colorScheme = resolvedTheme === 'light' ? 'light' : 'dark'

  const totalContributions = data
    ? data.reduce((sum, day) => sum + day.count, 0)
    : 0

  return (
    <div className="w-full shrink-0 overflow-hidden font-sans">
      <WavyDashDivider className="mb-1" />

      <motion.div
        variants={childVariant}
        className="flex items-center justify-between border-b border-border/40 px-2 sm:px-4 py-4"
      >
        <h2 className="text-3xl md:text-4xl font-bold font-sans tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-neutral-900 to-neutral-600 dark:from-neutral-700 dark:to-white">
          Github
        </h2>

        <div className="flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
          {data && data.length > 0 && (
            <span className="hidden sm:inline tabular-nums">
              {totalContributions.toLocaleString()} contributions
            </span>
          )}
          <Link
            href="https://github.com/krreeshhh"
            target="_blank"
            rel="noreferrer"
            className="rounded-sm border border-dashed border-border px-2 py-0.5 transition-colors hover:text-foreground hover:border-foreground/30"
          >
            @krreeshhh
          </Link>
        </div>
      </motion.div>

      <motion.div variants={childVariant} className="py-4 px-1 sm:px-2">
        {!data || data.length === 0 ? (
          <p className="my-6 text-sm text-muted-foreground">
            No GitHub contribution data available.
          </p>
        ) : (
          <div
            className="w-full max-w-full overflow-x-auto"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            <style>
              {`
              div::-webkit-scrollbar {
                display: none;
              }
            `}
            </style>
            <ActivityCalendar
              data={data}
              blockSize={9.5}
              blockMargin={2}
              fontSize={12}
              colorScheme={colorScheme}
              theme={{
                light: ['#e5e5e5', '#bdbdbd', '#8f8f8f', '#5f5f5f', '#111111'],
                dark: ['#161616', '#404040', '#737373', '#a3a3a3', '#ffffff'],
              }}
            />
          </div>
        )}
      </motion.div>

      <WavyDashDivider className="mt-1" />
    </div>
  )
}
