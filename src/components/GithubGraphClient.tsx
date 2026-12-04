"use client"

import { motion } from "motion/react"
import { ActivityCalendar, type Activity } from 'react-activity-calendar'
import { useTheme } from "next-themes"

import { childVariant } from './ui/animation-wrapper'

interface GithubGraphClientProps {
  data: Activity[] | null
}

export function GithubGraphClient({ data }: GithubGraphClientProps) {
  const { resolvedTheme } = useTheme()
  const colorScheme = resolvedTheme === 'light' ? 'light' : 'dark'

  if (!data || data.length === 0) {
    return null
  }

  return (
    <div className='flex flex-col font-sans'>
      <motion.h2
        variants={childVariant}
        className='section-title mb-5'
      >
        Github
      </motion.h2>
      <motion.div variants={childVariant}>
        <div
          className="overflow-x-auto rounded-card border border-border/70 bg-card/60 p-4 shadow-card md:p-5"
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
      </motion.div>
    </div>
  )
}
