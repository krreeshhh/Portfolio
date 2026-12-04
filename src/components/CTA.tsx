"use client"

import React from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { IconBrandGithub, IconBrandTelegram, IconBrandLinkedin, IconBrandInstagram, IconMail } from '@tabler/icons-react'
import { SiPeerlist } from "react-icons/si"
import { playTapSound } from '@/lib/audio'

const CTA = () => {
  return (
    <div 
      className='p-6 md:p-10 rounded-[1.75rem] border border-border/80 bg-card text-card-foreground shadow-card transition-colors duration-300'
      id='contact'
    >
      <h2 className='font-sans font-semibold text-[clamp(1.5rem,1.2rem+1.4vw,2rem)] tracking-[-0.035em] leading-tight text-foreground max-w-2xl'>
        Let&apos;s build something that doesn&apos;t end up in the GitHub graveyard.
      </h2>
      <p className='text-[15px] text-muted-foreground mt-3 leading-relaxed font-normal max-w-xl'>
        Freelance, full-time, or just vibing with an idea—I&apos;m all ears.
      </p>
      <div className='flex justify-start flex-wrap gap-2.5 mt-7'>
        <IconButton href={'mailto:krishnaprasath.7x@gmail.com'} ariaLabel={'Email'}>
          <IconMail className='h-5 w-5' />
        </IconButton>
        <IconButton href={'https://krreeshhh.t.me/'} ariaLabel={'Telegram'}>
          <IconBrandTelegram className='h-5 w-5' />
        </IconButton>
        <IconButton href={'https://www.linkedin.com/in/krishnaprasath-r/'} ariaLabel={'LinkedIn'}>
          <IconBrandLinkedin className='h-5 w-5' />
        </IconButton>
        <IconButton href={'https://peerlist.io/krishnaprasath'} ariaLabel={'Peerlist'}>
          <SiPeerlist className='h-5 w-5' />
        </IconButton>
        <IconButton href={'https://github.com/krreeshhh'} ariaLabel={'GitHub'}>
          <IconBrandGithub className='h-5 w-5' />
        </IconButton>
        <IconButton href={'https://www.instagram.com/krreeshhh/'} ariaLabel={'Instagram'}>
          <IconBrandInstagram className='h-5 w-5' />
        </IconButton>
      </div>
    </div>
  )
}

const IconButton = ({ href, ariaLabel, children }: { href: string, ariaLabel: string, children: React.ReactNode }) => {
  return (
    <motion.div
      className='group'
      whileHover={{ y: -3, scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 450, damping: 20 }}
      onClick={() => playTapSound('click')}
    >
      <Link 
        href={href} 
        target='_blank' 
        aria-label={ariaLabel} 
        className='block rounded-2xl border border-border/80 bg-card/70 p-3 backdrop-blur-xs transition-colors duration-150 hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-ring'
      >
        <span className='flex items-center justify-center text-neutral-600 dark:text-neutral-300 group-hover:text-accent transition-colors duration-150'>
          {children}
        </span>
      </Link>
    </motion.div>
  )
}

export default CTA

