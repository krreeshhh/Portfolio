"use client"

import React from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ActivityCalendar, type Activity } from 'react-activity-calendar'
import { useTheme } from 'next-themes'
import { childVariant } from './ui/animation-wrapper'

interface GithubGraphClientProps {
  data: Activity[] | null
}

export function GithubGraphClient({ data }: GithubGraphClientProps) {
  const { resolvedTheme } = useTheme()
  const colorScheme = resolvedTheme === 'light' ? 'light' : 'dark'

  const totalContributions = data
    ? data.reduce((sum, day) => sum + day.count, 0)
    : 0

  return (
    <div className="w-full shrink-0 overflow-hidden font-sans">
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
    </div>
  )
}
