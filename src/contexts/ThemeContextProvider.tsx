'use client'

import React from 'react'
import { ThemeProvider } from 'next-themes'
import { MotionConfig } from 'motion/react'

export const ThemeContextProvider = ({ children }: { children: React.ReactNode }) => {
  return (
    <ThemeProvider attribute={'class'} defaultTheme='system' enableSystem>
      <MotionConfig reducedMotion="user">
        {children}
      </MotionConfig>
    </ThemeProvider>
  )
}