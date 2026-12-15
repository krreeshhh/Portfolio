import React from 'react'
import type { Metadata } from 'next'

export const runtime = 'edge'
export const dynamic = 'force-dynamic'

import CTA from '@/components/CTA'
import GithubGraph from '@/components/GithubGraph'
import Intro from '@/components/Intro'
import Projects from '@/components/Projects'
import BlogSection from '@/components/BlogSection'
import Skills from '@/components/Skills'

const Home = () => {
  return (
    <main className='min-h-dvh flex flex-col gap-14 relative'>
      <div className='flex flex-col gap-6'>
        <Intro />
        <GithubGraph />
      </div>
      <Skills />
      <Projects />
      <BlogSection />
      <CTA />
    </main>
  )
}

export default Home

export const metadata: Metadata = {
  title: 'Krish',
  description: 'Where logic codes with imagination — this is my playground.',
}
