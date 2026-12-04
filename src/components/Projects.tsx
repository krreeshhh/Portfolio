'use client'
import React, { useEffect, useState } from 'react'
import './style.css'
import { type Project, projects, upcomingProjects } from '@/data/projects'
import Link from 'next/link'
import { IconArrowUpRight } from '@tabler/icons-react'
import { AnimatePresence, motion } from 'motion/react'
import { ProjectPopup, ProjectCard } from './ProjectsCards'
import { useOutsideClick } from '@/hooks/useOutsideClick'

function Projects() {
  const [current, setCurrent] = useState<Project | null>(null);
  const ref = useOutsideClick(() => setCurrent(null));

  useEffect(() => {
    if (!current) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCurrent(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current]);

  const handleProjectCardClick = (e: React.MouseEvent, project: Project) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) {
      return;
    }

    setCurrent(project);
  }

  const childVariant = {
    hidden: {
      opacity: 0,
      y: 10,
    },
    show: {
      opacity: 1,
      y: 0,
      transition: {
        type: 'spring',
        bounce: 0,
        duration: 0.35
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
      className='scroll-mt-24' id='projects'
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
              drag="y"
              dragConstraints={{ top: 0, bottom: 250 }}
              dragElastic={{ top: 0, bottom: 0.5 }}
              onDragEnd={(event, info) => {
                if (info.offset.y > 140 || info.velocity.y > 350) {
                  setCurrent(null);
                }
              }}
              initial={{ opacity: 0, scale: 0.96, y: 80 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 100 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="cursor-grab active:cursor-grabbing w-full max-w-[32rem] relative z-50 origin-bottom"
            >
              <ProjectPopup ref={ref} project={current} onClose={() => setCurrent(null)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.h2 variants={childVariant} className='section-title mb-6'>Projects</motion.h2>

      <div className='grid gap-4 sm:grid-cols-2'>
        {projects.map(project => (
          <motion.div
            key={project.title}
            variants={childVariant}
            role="button"
            tabIndex={0}
            aria-label={`Open ${project.title} details`}
            onClick={(e) => handleProjectCardClick(e, project)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setCurrent(project);
              }
            }}
            className="projects h-full cursor-pointer rounded-card focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ProjectCard project={project} />
          </motion.div>
        ))}
      </div>

      <div className='flex justify-center my-8'>
        <Link
          href={'https://github.com/krreeshhh'}
          target='_blank'
          className='inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full border border-border/80 bg-card/70 shadow-card hover:bg-neutral-900 hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        >
          See more on GitHub <IconArrowUpRight size={16} />
        </Link>
      </div>

      <motion.h2 variants={childVariant} className='section-title mt-4 mb-6'>Under Construction</motion.h2>
      <div className='grid gap-4 sm:grid-cols-2'>
        {upcomingProjects.map(upcomingProject => (
          <div key={upcomingProject.title} className="projects h-full">
            <ProjectCard project={upcomingProject} />
          </div>
        ))}
      </div>
    </motion.div>
  )
}

export default Projects
