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
        className='text-3xl md:text-4xl mb-4 font-bold font-sans tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-neutral-900 to-neutral-600 dark:from-white dark:to-neutral-400'
      >
        Github
      </motion.h2>
      <motion.div variants={childVariant}>
        <div
          className="overflow-x-auto"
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
