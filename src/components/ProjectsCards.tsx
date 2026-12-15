'use client'

import React from 'react'
import { type Project, type UpcomingProject } from '@/data/projects'
import Link from 'next/link'
import { Button } from './ui/button'
import Image from 'next/image'
import { IconExternalLink } from '@tabler/icons-react'
import { FaGithub } from 'react-icons/fa6'
import { motion } from 'motion/react'
import { Video } from './ui/video'
import { playTapSound } from '@/lib/audio'

export const ProjectCard = ({
  project,
  onClick,
}: {
  project: Project | UpcomingProject;
  onClick?: () => void;
}) => {
  const isInteractive = Boolean(onClick);
  const Tag = isInteractive ? 'button' : 'div';

  return (
    <Tag
      {...(isInteractive
        ? {
            type: 'button' as const,
            onClick: () => {
              playTapSound('click');
              onClick?.();
            },
          }
        : {})}
      className={`press flex w-full flex-col gap-y-2 text-left [--press:0.985] ${
        isInteractive ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      <span className='relative block w-full aspect-[4/3] overflow-hidden rounded-xl border-[3px] border-white dark:border-neutral-900 sm:rounded-2xl sm:border-4 bg-neutral-100 dark:bg-neutral-900 ring-1 ring-neutral-200 dark:ring-neutral-800'>
        {project.image ? (
          <Image
            src={project.image}
            alt={project.title}
            fill
            sizes='(min-width: 640px) 336px, 50vw'
            className='object-cover scale-[1.15]'
          />
        ) : (
          <span className='flex h-full w-full flex-col items-center justify-center gap-1 px-4 text-center'>
            <span className='text-sm sm:text-base font-medium text-neutral-700 dark:text-neutral-300'>
              {project.title}
            </span>
            <span className='text-[11px] text-neutral-400 dark:text-neutral-500 line-clamp-2'>
              {project.description}
            </span>
          </span>
        )}
      </span>
      <span className='text-sm text-foreground sm:text-base'>{project.title}</span>
    </Tag>
  )
}

export const ProjectPopup = ({ project, ref }: { project: Project; ref: React.Ref<HTMLDivElement> }) => {
  return (
    <motion.div
      ref={ref}
      className='bg-white/90 dark:bg-neutral-900/90 backdrop-blur-2xl border border-neutral-200/40 dark:border-neutral-800/40 rounded-3xl max-w-[32rem] max-h-[85dvh] overflow-y-auto relative z-50 shadow-2xl flex flex-col'
    >
      <div className="w-12 h-1 bg-neutral-300/60 dark:bg-neutral-700/60 rounded-full mx-auto my-3 shrink-0" />
      <motion.div className="overflow-hidden mx-4 rounded-2xl border border-border">
        {project.demoLink ? (
          <Video src={project.demoLink} />
        ) : (
          <Image
            src={project.image || ''}
            height={300}
            width={400}
            alt={`${project.title}-image`}
            className='w-full h-full object-cover'
          />
        )}
      </motion.div>
      <div className='p-6 w-full flex flex-col justify-between flex-1 gap-4'>
        <div>
          <motion.h3 className='font-sans tracking-tight font-semibold text-2xl mb-2 text-neutral-900 dark:text-neutral-100'>
            {project.title}
          </motion.h3>
          <motion.div
            initial={{
              filter: "blur(4px)",
              opacity: 0,
            }}
            animate={{
              filter: "blur(0px)",
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{ type: 'spring', duration: 0.4 }}
            className='text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed font-normal'
          >
            {project.content}
          </motion.div>
        </div>
        <motion.div className={`grid ${project.sourceLink && project.liveLink ? 'grid-cols-2' : 'grid-cols-1'} gap-3 h-max mt-2`}>
          {project.sourceLink && (
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button variant={"secondary"} asChild className='group/button hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded-xl w-full border border-border bg-neutral-100/55 dark:bg-neutral-800/40'>
                <Link href={project.sourceLink} target='_blank' className='flex items-center gap-2 justify-center w-full'>
                  <FaGithub size={15} className='group-hover/button:-rotate-12 rotate-0 group-hover/button:-translate-[1px] transition-transform duration-300' />
                  Source
                </Link>
              </Button>
            </motion.div>
          )}
          {project.liveLink && (
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button asChild className='group/button hover:bg-neutral-800 dark:hover:bg-neutral-200 rounded-xl w-full bg-neutral-900 text-white dark:bg-white dark:text-black'>
                <Link href={project.liveLink} target='_blank' className='flex items-center gap-2 justify-center w-full'>
                  <IconExternalLink size={15} className='group-hover/button:-rotate-12 rotate-0 group-hover/button:-translate-[1px] transition-transform duration-300' />
                  Live
                </Link>
              </Button>
            </motion.div>
          )}
        </motion.div>
      </div>
    </motion.div>
  )
}
