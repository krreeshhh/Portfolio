"use client"

import * as React from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

interface DockProps {
  className?: string
  items: {
    icon: LucideIcon
    label: string
    onClick?: () => void
  }[]
}

interface DockIconButtonProps {
  icon: LucideIcon
  label: string
  onClick?: () => void
  className?: string
}

const floatingAnimation = {
  initial: { y: 0 },
  animate: {
    y: [-2, 2, -2],
    transition: {
      duration: 4,
      repeat: Infinity,
      ease: "easeInOut" as const,
    },
  },
}

const DockIconButton = React.forwardRef<HTMLButtonElement, DockIconButtonProps>(
  ({ icon: Icon, label, onClick, className }, ref) => {
    const [hovered, setHovered] = React.useState(false)

    return (
      <motion.button
        ref={ref}
        type="button"
        whileHover={{ scale: 1.1, y: -2 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => {
          setHovered(false)
          onClick?.()
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== "touch") setHovered(true)
        }}
        onPointerLeave={() => setHovered(false)}
        onBlur={() => setHovered(false)}
        aria-label={label}
        className={cn(
          "relative shrink-0 p-2 sm:p-3 rounded-lg cursor-pointer touch-manipulation",
          "hover:bg-neutral-200/70 dark:hover:bg-neutral-800/70 transition-colors",
          className
        )}
      >
        <Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-foreground" />
        <motion.span
          initial={false}
          animate={
            hovered
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 4, scale: 0.95 }
          }
          transition={{ duration: 0.15, ease: "easeOut" }}
          className={cn(
            "absolute -top-10 left-1/2 -translate-x-1/2 z-20",
            "px-2.5 py-1 rounded-md text-xs font-medium",
            "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900",
            "border border-border shadow-md",
            "whitespace-nowrap pointer-events-none"
          )}
        >
          {label}
        </motion.span>
      </motion.button>
    )
  }
)
DockIconButton.displayName = "DockIconButton"

const Dock = React.forwardRef<HTMLDivElement, DockProps>(
  ({ items, className }, ref) => {
    return (
      <div ref={ref} className={cn("flex w-full max-w-[calc(100vw-1.5rem)] items-center justify-center p-1 sm:p-2", className)}>
        <motion.div
          initial="initial"
          animate="animate"
          variants={floatingAnimation}
          className={cn(
            "pointer-events-auto flex w-fit max-w-full items-center gap-1 p-1.5 sm:p-2 rounded-2xl",
            "backdrop-blur-lg border shadow-lg",
            "bg-background/90 border-border",
            "hover:shadow-xl transition-shadow duration-300"
          )}
        >
          {items.map((item) => (
            <DockIconButton key={item.label} {...item} />
          ))}
        </motion.div>
      </div>
    )
  }
)
Dock.displayName = "Dock"

export { Dock }
