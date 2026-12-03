'use client'

import React from 'react'
import { IconMoon, IconSun } from '@tabler/icons-react';
import { useTheme } from 'next-themes'
import { playTapSound } from '@/lib/audio'

function DarkModeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type='button'
      aria-label='Toggle color theme'
      className='relative bg-neutral-200/60 dark:bg-neutral-800/70 hover:bg-neutral-200 dark:hover:bg-neutral-800 border border-border h-9 w-9 rounded-full cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
      onClick={() => {
        playTapSound('toggle');
        setTheme(isDark ? 'light' : 'dark');
      }}
    >
      <IconMoon className='h-4 w-4 rotate-0 scale-100 dark:rotate-90 dark:scale-0 transition-all duration-200 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2' />
      <IconSun className='h-4 w-4 rotate-90 scale-0 dark:rotate-0 dark:scale-100 transition-all duration-200 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2' />
    </button>
  )
}

export default DarkModeToggle
