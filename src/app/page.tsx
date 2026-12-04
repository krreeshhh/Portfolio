import React from 'react'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

import CTA from '@/components/CTA'
import GithubGraph from '@/components/GithubGraph'
import Intro from '@/components/Intro'
import Projects from '@/components/Projects'
import Skills from '@/components/Skills'

const Home = () => {
  return (
    <div className='flex flex-col gap-16 md:gap-24'>
      <Intro />
      <Skills />
      <Projects />
      <GithubGraph />
      <CTA />
    </div>
  )
}

export default Home

export const metadata: Metadata = {
  title: 'Krish',
  description: 'Where logic codes with imagination — this is my playground.',
}
