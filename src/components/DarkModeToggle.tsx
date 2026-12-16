'use client'

import React, { useCallback, useEffect, useRef } from 'react'
import { useTheme } from 'next-themes'
import { playTapSound } from '@/lib/audio'

function DarkModeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const buttonRef = useRef<HTMLButtonElement>(null)

  const toggleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      playTapSound('toggle')
      const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark'

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => {
          ready: Promise<void>
        }
      }

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches

      if (!doc.startViewTransition || prefersReducedMotion) {
        setTheme(nextTheme)
        return
      }

      const rect = buttonRef.current?.getBoundingClientRect()
      const x = origin?.x ?? (rect ? rect.left + rect.width / 2 : window.innerWidth / 2)
      const y = origin?.y ?? (rect ? rect.top + rect.height / 2 : 0)
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      )

      const transition = doc.startViewTransition(() => {
        setTheme(nextTheme)
      })

      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 450,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        )
      }).catch(() => {
        /* ignore aborted transition */
      })
    },
    [resolvedTheme, setTheme],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'd' || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      e.preventDefault()
      toggleTheme()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleTheme])

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label="Toggle theme"
      title="Toggle theme (d)"
      onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
      className="relative z-20 inline-flex cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-1 text-current transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        color="currentColor"
        className="rotate-90 dark:-rotate-90 transition-transform duration-300"
      >
        <circle
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
        <path
          d="M10 2.2002C14.5645 3.12674 18 7.16224 18 12.0002C18 16.8381 14.5645 20.8736 10 21.8001"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      </svg>
    </button>
  )
}

export default DarkModeToggle
