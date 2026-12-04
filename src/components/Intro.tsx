'use client'

import React from 'react'
import Image from 'next/image'
import { motion } from 'motion/react'
import { childVariant, AnimationWrapper } from './ui/animation-wrapper'
import TextAnimation from './ui/text-animation'
import HeroButton from './ui/hero-button'
import { FaGithub } from 'react-icons/fa6'
import { FaFileAlt } from "react-icons/fa";

export interface IHeroButton {
  text: string;
  href: string;
  icon: React.ElementType;
}

const heroButtons: IHeroButton[] = [
  {
    text: 'resume',
    href: '/resume.pdf',
    icon: FaFileAlt
  },
  {
    text: 'github',
    href: 'https://github.com/krreeshhh',
    icon: FaGithub
  }
]

const Intro = () => {
  return (
    <AnimationWrapper className='scroll-mt-28' id='home'>
      <div className='flex flex-col gap-6 md:flex-row md:items-center md:justify-between'>
        <div className='flex items-center gap-3 md:gap-4'>
          <motion.div
            variants={childVariant}
            whileHover={{ scale: 1.06, rotate: 2 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 350, damping: 18 }}
            className='overflow-hidden w-max h-max rounded-card shrink-0 border border-border/80 bg-card shadow-card cursor-pointer'
          >
            <Image
              src={'/avatar.webp'}
              height={80}
              width={80}
              alt='Avatar'
              className='w-16 h-16 md:w-20 md:h-20'
              priority={true}
            />
          </motion.div>
          <div className="flex flex-col justify-center">
            <motion.h1 
              variants={childVariant} 
              className='font-sans font-semibold text-[clamp(2.25rem,1.8rem+2.2vw,3.25rem)] tracking-[-0.04em] leading-[1.05] text-foreground'
            >
              Krish
            </motion.h1>
            <motion.p variants={childVariant} className='relative flex gap-1.5 items-center text-xs md:text-sm text-muted-foreground mt-2 font-normal tracking-tight'>
              18 • <TextAnimation />
            </motion.p>
          </div>
        </div>
        {/* Motion div below */}
        <div className='flex flex-row items-center gap-4 md:flex-col md:items-end md:gap-2'>
          {
            heroButtons.map(h => (
              <motion.div variants={childVariant} key={h.text}>
                <HeroButton
                  button={h}
                />
              </motion.div>
            ))
          }
        </div>
      </div>
      <AboutMe />
    </AnimationWrapper>
  )
}

const AboutMe = () => (
  <div className='mt-5 max-w-xl flex flex-col gap-2'>
    <motion.p variants={childVariant} className='text-[15px] leading-relaxed text-muted-foreground'>
      Frontend, backend, cloud, automation - if it runs, I&apos;ll probably build it.
    </motion.p>
  </div>
)

export default Intro
