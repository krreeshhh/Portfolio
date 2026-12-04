'use client'

import React from 'react'
import { motion } from 'motion/react'
import { IconBrandJavascript, IconBrandNextjs, IconBrandReact, IconBrandTailwind, IconBrandTypescript } from "@tabler/icons-react"
import { FaPython,FaCss3, FaHtml5, FaNodeJs   } from "react-icons/fa";
import { VscTerminalPowershell } from "react-icons/vsc";
import { SiVite , SiTauri } from "react-icons/si";
import { AnimationWrapper, childVariant } from './ui/animation-wrapper'

type Skill = {
  name: string,
  logo?: React.ReactNode
}

const skills: Skill[] = [
  { name: 'JavaScript', logo: <IconBrandJavascript /> },
  { name: 'TypeScript', logo: <IconBrandTypescript /> },
    { name: 'Python', logo: <FaPython /> },
  { name: 'React', logo: <IconBrandReact /> },
  { name: 'Next.js', logo: <IconBrandNextjs /> },
  { name: 'Node.js', logo: <FaNodeJs  /> },
    { name: 'Vite.js', logo: <SiVite /> },
  {name: 'Tauri', logo: <SiTauri />},
  { name: 'HTML', logo: <FaHtml5 /> },
  { name: 'CSS', logo: <FaCss3 /> },
  { name: 'Tailwind CSS', logo: <IconBrandTailwind /> },
  {name: 'Shell', logo: <VscTerminalPowershell />},
]

function Skills() {
  return (
    <AnimationWrapper
      className='scroll-mt-24'
      id='skills'
    >
      <motion.h2
        variants={childVariant}
        className='section-title mb-6'
      >
        Toolkit
      </motion.h2>
      <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4'>
        {skills.map(skill => (
          <motion.div
            key={skill.name}
            variants={childVariant}
            whileHover={{ y: -3, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 450, damping: 20 }}
            className='group flex flex-col items-start gap-2.5 rounded-2xl border border-border/70 bg-card/60 p-3.5 text-neutral-700 dark:text-neutral-300 transition-colors duration-150 hover:border-border hover:bg-card'
          >
            <span className='flex size-8 items-center justify-center rounded-xl bg-accent-soft text-accent transition-transform duration-150 group-hover:scale-105 [&>svg]:size-4'>
              {skill.logo ?? null}
            </span>
            <span className='font-sans text-[13px] font-medium leading-tight'>{skill.name}</span>
          </motion.div>
        ))}
      </div>
    </AnimationWrapper>
  )
}

export default Skills


