'use client'

import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'motion/react'
import {
  IconBrandGithub,
  IconBrandInstagram,
  IconBrandLinkedin,
  IconBrandTelegram,
  IconFileText,
  IconFolderCode,
  IconHome,
  IconMail,
  IconNotes,
} from '@tabler/icons-react'
import { SiPeerlist } from 'react-icons/si'
import { childVariant, AnimationWrapper } from './ui/animation-wrapper'
import TextAnimation from './ui/text-animation'
import DarkModeToggle from './DarkModeToggle'
import { playTapSound } from '@/lib/audio'

export interface IHeroButton {
  text: string
  href: string
  icon: React.ElementType
}

const BANNER_PARTICLES = [
  { left: '14%', top: '18%', size: 2.5, duration: '7s', delay: '0s' },
  { left: '28%', top: '62%', size: 2, duration: '9s', delay: '-2s' },
  { left: '45%', top: '28%', size: 3, duration: '8s', delay: '-4s' },
  { left: '63%', top: '54%', size: 2, duration: '10s', delay: '-1s' },
  { left: '78%', top: '22%', size: 3.5, duration: '7.5s', delay: '-3s' },
  { left: '89%', top: '68%', size: 2.5, duration: '9.5s', delay: '-5s' },
]

const DashedSlash = () => (
  <span aria-hidden="true" className="h-5 w-1.5 text-muted-foreground/45 sm:h-6">
    <svg viewBox="0 0 6 16" preserveAspectRatio="none" className="h-full w-full" fill="none">
      <path
        d="M5 1L1 15"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="0.5 3"
      />
    </svg>
  </span>
)

const SocialLink = ({
  href,
  label,
  children,
}: {
  href: string
  label: string
  children: React.ReactNode
}) => (
  <Link
    href={href}
    target={href.startsWith('mailto:') ? undefined : '_blank'}
    rel={href.startsWith('mailto:') ? undefined : 'noreferrer'}
    aria-label={label}
    onMouseEnter={() => playTapSound('light')}
    onClick={() => playTapSound('click')}
    className="flex items-center justify-center rounded-sm text-foreground/80 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
  >
    {children}
  </Link>
)

const Intro = () => {
  const pathname = usePathname() ?? '/'
  const isBlog = pathname.startsWith('/blog')

  return (
    <AnimationWrapper className="scroll-mt-24" id="home">
      <div className="flex w-full flex-col gap-2">
        {/* Banner with top-right folder-tab navigation */}
        <motion.div
          variants={childVariant}
          className="relative h-36 sm:h-44 w-full overflow-hidden rounded-xl border border-border/60 bg-neutral-950"
        >
          <Image
            src="/banner.webp"
            fill
            sizes="(min-width: 672px) 624px, 100vw"
            alt="Developer workspace banner"
            className="object-cover object-center"
            priority
          />

          {/* Top-right stepped folder-tab bar */}
          <nav
            aria-label="Primary navigation"
            className="absolute top-0 right-0 z-20 flex items-center"
          >
            {/* Smooth curved left notch */}
            <svg
              width="44"
              height="40"
              viewBox="0 0 44 40"
              fill="currentColor"
              aria-hidden="true"
              className="h-10 w-11 shrink-0 text-footer -mr-px"
            >
              <path d="M 0 0 L 44 0 L 44 40 L 38 40 C 22 40 18 0 0 0 Z" />
            </svg>

            <div className="flex h-10 items-center gap-3 sm:gap-4 bg-footer pl-1 pr-3 sm:pr-4 text-footer-foreground">
              <Link
                href="/"
                onMouseEnter={() => playTapSound('light')}
                onClick={() => playTapSound('click')}
                className={`relative flex items-center gap-1.5 py-1 text-xs font-medium transition-colors ${
                  !isBlog
                    ? 'text-footer-foreground'
                    : 'text-footer-foreground/70 hover:text-footer-foreground'
                }`}
              >
                <IconHome className="size-4 shrink-0" stroke={1.6} />
                <span>Home</span>
                {!isBlog && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-footer-foreground to-transparent"
                  />
                )}
              </Link>

              <Link
                href="/blog"
                onMouseEnter={() => playTapSound('light')}
                onClick={() => playTapSound('click')}
                className={`relative flex items-center gap-1.5 py-1 text-xs font-medium transition-colors ${
                  isBlog
                    ? 'text-footer-foreground'
                    : 'text-footer-foreground/70 hover:text-footer-foreground'
                }`}
              >
                <IconNotes className="size-4 shrink-0" stroke={1.6} />
                <span>Blog</span>
                {isBlog && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-footer-foreground to-transparent"
                  />
                )}
              </Link>

              <Link
                href="/#projects"
                onMouseEnter={() => playTapSound('light')}
                onClick={() => playTapSound('click')}
                className="relative flex items-center gap-1.5 py-1 text-xs font-medium text-footer-foreground/70 transition-colors hover:text-footer-foreground"
              >
                <IconFolderCode className="size-4 shrink-0" stroke={1.6} />
                <span className="hidden xs:inline sm:inline">Works</span>
              </Link>

              <div className="ml-0.5 flex items-center">
                <DarkModeToggle />
              </div>
            </div>
          </nav>

          {/* Floating ambient particles */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {BANNER_PARTICLES.map((p, i) => (
              <motion.span
                key={i}
                animate={{
                  y: [0, -14, 0],
                  opacity: [0.35, 0.85, 0.35],
                }}
                transition={{
                  duration: parseFloat(p.duration),
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: parseFloat(p.delay),
                }}
                className="absolute rounded-full bg-emerald-500/70 dark:bg-emerald-400/70 shadow-[0_0_8px_rgba(52,211,153,0.65)]"
                style={{
                  left: p.left,
                  top: p.top,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                }}
              />
            ))}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-background/70 to-transparent"
          />
        </motion.div>

        {/* Overlapping Avatar + Identity + Links */}
        <div className="flex w-full items-start gap-3 sm:gap-4">
          <motion.div
            variants={childVariant}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 350, damping: 20 }}
            className="relative -mt-12 sm:-mt-14 ml-2 sm:ml-3 h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-xl border-2 border-background bg-background/60 backdrop-blur-sm shadow-md cursor-pointer"
          >
            <Image
              src="/avatar.webp"
              fill
              sizes="(min-width: 640px) 112px, 96px"
              alt="Krishna Prasath"
              className="object-cover"
              priority
            />
          </motion.div>

          <div className="flex flex-1 min-w-0 flex-col gap-2 pt-1">
            {/* Name + handle + resume */}
            <motion.div
              variants={childVariant}
              className="flex w-full flex-wrap items-center justify-between gap-2"
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-sans font-bold tracking-tight leading-none text-foreground">
                  KRISH
                </h1>
                <DashedSlash />
                <Link
                  href="https://github.com/krreeshhh"
                  target="_blank"
                  rel="noreferrer"
                  onMouseEnter={() => playTapSound('light')}
                  onClick={() => playTapSound('click')}
                  className="font-mono text-[11px] sm:text-xs leading-none text-muted-foreground/75 transition-colors hover:text-foreground truncate"
                >
                  @krreeshhh
                </Link>
              </div>

              <Link
                href="/resume.pdf"
                target="_blank"
                rel="noreferrer"
                onMouseEnter={() => playTapSound('light')}
                onClick={() => playTapSound('click')}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-foreground/80 transition-colors hover:text-foreground hover:border-foreground/30"
              >
                <IconFileText className="size-3.5" stroke={1.6} />
                <span>Resume</span>
              </Link>
            </motion.div>

            {/* Social icon row with slash separators */}
            <motion.div
              variants={childVariant}
              className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5"
            >
              <SocialLink href="https://github.com/krreeshhh" label="GitHub">
                <IconBrandGithub className="size-[17px]" stroke={1.7} />
              </SocialLink>

              <span aria-hidden="true" className="text-xs text-muted-foreground/40">
                /
              </span>

              <SocialLink href="https://peerlist.io/krishnaprasath" label="Peerlist">
                <SiPeerlist className="size-[16px] text-[#00AA45]" />
              </SocialLink>
              <SocialLink href="https://www.linkedin.com/in/krishnaprasath-r/" label="LinkedIn">
                <IconBrandLinkedin className="size-[17px]" stroke={1.7} />
              </SocialLink>

              <span aria-hidden="true" className="text-xs text-muted-foreground/40">
                /
              </span>

              <SocialLink href="https://krreeshhh.t.me/" label="Telegram">
                <IconBrandTelegram className="size-[17px]" stroke={1.7} />
              </SocialLink>
              <SocialLink href="https://www.instagram.com/krreeshhh/" label="Instagram">
                <IconBrandInstagram className="size-[17px]" stroke={1.7} />
              </SocialLink>
              <SocialLink href="mailto:krishnaprasath.7x@gmail.com" label="Email">
                <IconMail className="size-[17px]" stroke={1.7} />
              </SocialLink>
            </motion.div>
          </div>
        </div>

        {/* Role & bio */}
        <motion.div
          variants={childVariant}
          className="mt-3 flex flex-col gap-1.5 text-sm text-muted-foreground"
        >
          <p className="flex items-center gap-1.5 text-xs sm:text-sm font-normal">
            <span>18</span>
            <span>•</span>
            <TextAnimation />
          </p>
          <p className="leading-relaxed">
            Frontend, backend, cloud, automation - if it runs, I&apos;ll probably build it.
          </p>
        </motion.div>
      </div>
    </AnimationWrapper>
  )
}

export default Intro
