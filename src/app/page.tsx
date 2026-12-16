import React from 'react'
import type { Metadata } from 'next'

export const runtime = 'edge'
export const dynamic = 'force-dynamic'

import GithubGraph from '@/components/GithubGraph'
import Intro from '@/components/Intro'
import Projects from '@/components/Projects'
import BlogSection from '@/components/BlogSection'
import Skills from '@/components/Skills'
import { WavyDashDivider } from '@/components/ui/wavy-dash-divider'

const Home = () => {
  return (
    <main className='flex flex-col gap-10 relative'>
      <Intro />
      <WavyDashDivider />
      <GithubGraph />
      <WavyDashDivider />
      <Skills />
      <WavyDashDivider />
      <Projects />
      <WavyDashDivider />
      <BlogSection />
    </main>
  )
}

export default Home

export const metadata: Metadata = {
  title: 'Krish',
  description: 'Where logic codes with imagination — this is my playground.',
}
