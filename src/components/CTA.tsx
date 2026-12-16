"use client"

import React from 'react'
import Link from 'next/link'
import {
  IconBrandGithub,
  IconBrandInstagram,
  IconBrandLinkedin,
  IconBrandTelegram,
  IconFileText,
  IconFolderCode,
  IconHome,
  IconMail,
} from '@tabler/icons-react'
import { SiPeerlist } from 'react-icons/si'
import { playTapSound } from '@/lib/audio'
import { replaySwarm } from '@/lib/swarm'

type FooterItem = {
  label: string
  href: string
  external?: boolean
  icon: React.ReactNode
}

const NAVIGATE_LINKS: FooterItem[] = [
  {
    label: 'Home',
    href: '/#home',
    icon: <IconHome className="size-4 shrink-0" stroke={1.5} />,
  },
  {
    label: 'Blog',
    href: '/blog',
    icon: <IconFileText className="size-4 shrink-0" stroke={1.5} />,
  },
  {
    label: 'Projects',
    href: '/#projects',
    icon: <IconFolderCode className="size-4 shrink-0" stroke={1.5} />,
  },
]

const CONNECT_LINKS: FooterItem[] = [
  {
    label: 'Email',
    href: 'mailto:krishnaprasath.7x@gmail.com',
    icon: <IconMail className="size-[14px] shrink-0" stroke={1.6} />,
  },
  {
    label: 'Telegram',
    href: 'https://krreeshhh.t.me/',
    external: true,
    icon: <IconBrandTelegram className="size-[14px] shrink-0" stroke={1.6} />,
  },
]

const WORK_LINKS: FooterItem[] = [
  {
    label: 'Peerlist',
    href: 'https://peerlist.io/krishnaprasath',
    external: true,
    icon: <SiPeerlist className="size-[13px] shrink-0 text-[#00AA45]" />,
  },
  {
    label: 'GitHub',
    href: 'https://github.com/krreeshhh',
    external: true,
    icon: <IconBrandGithub className="size-[14px] shrink-0" stroke={1.6} />,
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/krishnaprasath-r/',
    external: true,
    icon: <IconBrandLinkedin className="size-[14px] shrink-0" stroke={1.6} />,
  },
]

const SOCIAL_LINKS: FooterItem[] = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/krreeshhh/',
    external: true,
    icon: <IconBrandInstagram className="size-[14px] shrink-0" stroke={1.6} />,
  },
]

const FooterColumn = ({
  heading,
  items,
  gapClass = 'gap-2',
}: {
  heading: string
  items: FooterItem[]
  gapClass?: string
}) => (
  <div className="flex flex-col gap-1">
    <h3 className="text-[10px] font-semibold tracking-widest uppercase text-footer-foreground/70 mb-0.5">
      {heading}
    </h3>
    {items.map((item) => (
      <Link
        key={item.label}
        href={item.href}
        target={item.external ? '_blank' : undefined}
        rel={item.external ? 'noreferrer' : undefined}
        onMouseEnter={() => playTapSound('light')}
        onClick={() => playTapSound('click')}
        className={`flex items-center ${gapClass} py-1.5 text-xs text-footer-foreground/75 transition-colors hover:text-footer-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 rounded-sm`}
      >
        {item.icon}
        <span>{item.label}</span>
      </Link>
    ))}
  </div>
)

const CTA = () => {
  return (
    <footer
      id="contact"
      className="relative isolate mt-16 w-full overflow-visible text-footer-foreground"
    >
      {/* Top-left stepped folder-tab notch */}
      <svg
        width="400"
        height="44"
        viewBox="0 0 400 44"
        fill="currentColor"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-0 hidden h-auto w-72 sm:w-88 text-footer sm:block"
      >
        <path d="M 0 0 L 210 0 C 245 0 260 44 295 44 L 400 44 L 0 44 Z" />
      </svg>

      <div className="relative z-0 rounded-tr-sm bg-footer pb-22">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-5 pt-8 text-sm sm:flex-row sm:items-end sm:justify-between">
          <nav aria-label="Footer routes" className="flex flex-wrap gap-x-6 gap-y-3">
            <FooterColumn heading="Navigate" items={NAVIGATE_LINKS} gapClass="gap-1.5" />
          </nav>

          <nav aria-label="Social links" className="grid grid-cols-2 gap-x-6 gap-y-5 sm:flex sm:flex-wrap sm:justify-end">
            <FooterColumn heading="Connect" items={CONNECT_LINKS} />
            <FooterColumn heading="Work" items={WORK_LINKS} />
            <FooterColumn heading="Social" items={SOCIAL_LINKS} />
          </nav>
        </div>

        <div className="mx-auto mt-6 flex w-full max-w-5xl flex-col items-center justify-between gap-2 px-5 pb-4 text-center text-[10px] tracking-wider text-footer-foreground/70 sm:flex-row sm:text-left">
          <span>
            © {new Date().getFullYear()}{' '}
            <span className="font-extrabold text-footer-foreground">KRISHNA PRASATH</span>. All rights reserved.
          </span>
          <button
            type="button"
            onClick={() => {
              playTapSound('click')
              replaySwarm()
            }}
            className="underline underline-offset-4 transition-colors hover:text-footer-foreground cursor-pointer"
          >
            Watch this page build
          </button>
        </div>
      </div>
    </footer>
  )
}

export default CTA
