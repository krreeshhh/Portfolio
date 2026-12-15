'use client'
import React, { useState } from 'react'
import './style.css'
import { type Project, projects, upcomingProjects } from '@/data/projects'
import Link from 'next/link'
import { IconChevronDown } from '@tabler/icons-react'
import { AnimatePresence, motion } from 'motion/react'
import { ProjectPopup, ProjectCard } from './ProjectsCards'
import { useOutsideClick } from '@/hooks/useOutsideClick'

function Projects() {
  const [current, setCurrent] = useState<Project | null>(null);
  const ref = useOutsideClick(() => setCurrent(null));

  const childVariant = {
    hidden: {
      opacity: 0,
      y: 20,
      filter: 'blur(8px)',
    },
    show: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: {
        type: 'spring',
        bounce: 0,
        duration: 0.4
      }
    }
  }

  const parentVariant = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.05
      }
    }
  }

  return (
    <motion.div
      initial={'hidden'}
      animate={'show'}
      variants={parentVariant}
      className='scroll-mt-24 flex flex-col gap-y-8' id='projects'
    >
      <AnimatePresence>
        {current && (
          <motion.div
            initial={{
              backdropFilter: "blur(0px)",
              backgroundColor: "rgba(0, 0, 0, 0)",
            }}
            animate={{
              backdropFilter: "blur(12px)",
              backgroundColor: "rgba(0, 0, 0, 0.4)",
            }}
            exit={{
              backdropFilter: "blur(0px)",
              backgroundColor: "rgba(0, 0, 0, 0)",
            }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className='fixed inset-0 flex justify-center items-center z-[100] px-4'
            onClick={() => setCurrent(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 80 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 100 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[32rem] relative z-50 origin-bottom"
            >
              <ProjectPopup ref={ref} project={current} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div variants={childVariant} className='w-full flex flex-col justify-center gap-y-4'>
        <h2 className='text-3xl md:text-4xl font-bold font-sans tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-neutral-900 to-neutral-600 dark:from-neutral-700 dark:to-white'>Works</h2>

        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
          {projects.map(project => (
            <ProjectCard
              key={project.title}
              project={project}
              onClick={() => setCurrent(project)}
            />
          ))}
        </div>
      </motion.div>

      <Link href={'https://github.com/krreeshhh'} target='_blank' className='w-fit mx-auto'>
        <button className='press flex items-center gap-1 text-sm px-3 py-2 rounded-lg hover:bg-black hover:text-white dark:hover:bg-neutral-900 transition-colors duration-200 cursor-pointer [--press:0.97]'>
          See More <IconChevronDown size={16} />
        </button>
      </Link>

      {upcomingProjects.length > 0 && (
        <motion.div variants={childVariant} className='w-full flex flex-col justify-center gap-y-4 sm:gap-y-6'>
          <h2 className='text-3xl md:text-4xl font-bold font-sans tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-neutral-900 to-neutral-600 dark:from-neutral-700 dark:to-white'>Under Construction</h2>
          <div className='grid grid-cols-2 gap-3 sm:gap-6'>
            {upcomingProjects.map(upcomingProject => (
              <ProjectCard key={upcomingProject.title} project={upcomingProject} />
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}

export default Projects
