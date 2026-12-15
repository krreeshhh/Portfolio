'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import {
  FileText,
  FolderCode,
  Home,
  Mail,
  Moon,
  Sun,
} from 'lucide-react'
import { Dock } from '@/components/ui/dock-two'
import { playTapSound } from '@/lib/audio'

function Navigation() {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const isDark = mounted && resolvedTheme === 'dark'

  const navigate = (href: string) => {
    playTapSound('click')
    router.push(href)
  }

  const items = [
    {
      icon: Home,
      label: 'Home',
      onClick: () => navigate('/#home'),
    },
    {
      icon: FolderCode,
      label: 'Projects',
      onClick: () => navigate('/#projects'),
    },
    {
      icon: FileText,
      label: 'Blog',
      onClick: () => navigate('/blog'),
    },
    {
      icon: Mail,
      label: 'Contact',
      onClick: () => navigate('/#contact'),
    },
    {
      icon: isDark ? Sun : Moon,
      label: isDark ? 'Light mode' : 'Dark mode',
      onClick: () => {
        playTapSound('toggle')
        setTheme(isDark ? 'light' : 'dark')
      },
    },
  ]

  return (
    <div className="fixed bottom-4 left-0 right-0 z-50 flex justify-center px-3 pb-[env(safe-area-inset-bottom)] pointer-events-none">
      <Dock items={items} />
    </div>
  )
}

export default Navigation
