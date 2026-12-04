'use client'

import React from 'react'
import { type Project, type UpcomingProject } from '@/data/projects'
import Link from 'next/link'
import { Button } from './ui/button'
import Image from 'next/image'
import { IconExternalLink, IconX } from '@tabler/icons-react'
import { FaGithub } from 'react-icons/fa6'
import { motion } from 'motion/react'
import { Video } from './ui/video'
import Card from './Card'

export const ProjectCard = ({ project }: { project: Project | UpcomingProject }) => {
    return (
        <Card project={project} />
    )
}

export const ProjectPopup = ({ project, ref, onClose }: { project: Project, ref: React.Ref<HTMLDivElement>, onClose?: () => void }) => {
    return (
        <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={project.title}
            className='bg-card-solid/95 backdrop-blur-2xl border border-border/80 rounded-[1.75rem] max-w-[32rem] overflow-hidden relative z-50 shadow-card-hover flex flex-col'
        >
            <div className="relative flex items-center justify-center py-3 shrink-0">
                <div className="w-12 h-1 rounded-full bg-neutral-300/70 dark:bg-neutral-700/70" />
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close project details"
                        className="absolute right-4 top-2.5 flex items-center justify-center w-7 h-7 rounded-full bg-neutral-200/70 dark:bg-neutral-800/80 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <IconX size={15} />
                    </button>
                )}
            </div>
            <motion.div className="overflow-hidden mx-4 rounded-2xl border border-border/70 shadow-xs">
                {
                    project.demoLink ? (
                        <Video src={project.demoLink} />
                    ) : (
                        <Image
                            src={project.image || ''}
                            height={300}
                            width={400}
                            alt={`${project.title}-image`}
                            className='w-full h-full object-cover'
                        />
                    )
                }
            </motion.div>
            <div className='p-6 w-full flex flex-col justify-between flex-1 gap-4'>
                <div>
                    <motion.h3 className='font-sans tracking-tight font-semibold text-2xl mb-2 text-foreground'>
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
                            opacity: 0
                        }}
                        transition={{ type: 'spring', duration: 0.4 }}
                        className='text-sm leading-relaxed font-normal text-muted-foreground'
                    >
                        {project.content}
                    </motion.div>
                </div>
                <motion.div className={`grid ${project.sourceLink && project.liveLink ? 'grid-cols-2' : 'grid-cols-1'} gap-3 h-max mt-2`}>
                    {project.sourceLink && (
                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            <Button variant={"secondary"} asChild className='group/button rounded-xl w-full border border-border/80 bg-card/70 hover:bg-accent-soft'>
                                <Link href={project.sourceLink} target='_blank' className='flex items-center gap-2 justify-center w-full'>
                                    <FaGithub size={15} className='group-hover/button:-rotate-12 rotate-0 group-hover/button:-translate-[1px] transition-transform duration-300' />
                                    Source
                                </Link>
                            </Button>
                        </motion.div>
                    )}
                    {project.liveLink && (
                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            <Button asChild className='group/button rounded-xl w-full bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200'>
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
