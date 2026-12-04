'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react';
import { IconMenu2, IconX } from '@tabler/icons-react';
import { playTapSound } from '@/lib/audio'
import { useOutsideClick } from '@/hooks/useOutsideClick'

const items = [
  {
    name: 'Home',
    link: '/#home',
  },
  {
    name: 'Projects',
    link: '/#projects',
  },
  {
    name: 'Contact',
    link: '/#contact',
  },
]

function Navigation() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const mobileMenuRef = useOutsideClick(() => setIsOpen(false));

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleMobileNavToggle = () => setIsOpen(prev => !prev);

  return (
    <nav aria-label="Primary" className='flex items-center'>
      <div
        onMouseLeave={() => setHoveredIdx(null)}
        className='hidden items-center gap-0.5 rounded-full border border-border/70 bg-neutral-100/50 p-1 text-sm font-medium dark:bg-neutral-900/50 lg:flex'
      >
        {
          items.map((item, idx) => (
            <motion.div
              key={`link-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              className='relative rounded-full px-3.5 py-1.5 text-neutral-600 dark:text-neutral-300 transition-colors duration-200 hover:text-neutral-950 dark:hover:text-white'
              whileTap={{ scale: 0.95 }}
              onClick={() => playTapSound('click')}
            >
              <Link href={item.link} className="relative z-20 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {item.name}
              </Link>
              {hoveredIdx === idx && (
                <motion.div
                  layoutId="nav-highlight"
                  className="absolute inset-0 h-full w-full rounded-full bg-white shadow-xs ring-1 ring-black/5 dark:bg-neutral-800 dark:ring-white/10"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
            </motion.div>
          ))
        }
      </div>
      <div ref={mobileMenuRef} className='lg:hidden relative flex items-center justify-center'>
        <MobileNavToggle
          isOpen={isOpen}
          onClick={() => {
            playTapSound('toggle');
            handleMobileNavToggle();
          }}
        />
        <AnimatePresence>
          {
            isOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.96 }}
                transition={{ type: 'spring', duration: 0.35, bounce: 0.1 }}
                className='absolute right-0 top-12 z-50 flex w-[14rem] flex-col gap-1 rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl p-2 shadow-card-hover border border-border/80'
              >
                {
                  items.map((item, idx) => (
                    <Link
                      key={`link-${idx}`}
                      href={item.link}
                      className='px-3 py-2.5 rounded-xl hover:bg-accent-soft w-full text-sm font-medium transition-colors duration-150 text-neutral-800 dark:text-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                      onClick={() => {
                        playTapSound('click');
                        setIsOpen(false);
                      }}
                    >
                      {item.name}
                    </Link>
                  ))
                }
              </motion.div>
            )
          }
        </AnimatePresence>
      </div>
    </nav>
  );
};

const MobileNavToggle = ({
  isOpen,
  onClick,
}: {
  isOpen: boolean;
  onClick: () => void;
}) => {
  return (
    <button
      type='button'
      onClick={onClick}
      aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
      aria-expanded={isOpen}
      className='flex items-center justify-center w-9 h-9 rounded-full bg-white/60 dark:bg-neutral-800/60 hover:bg-accent-soft border border-border/80 active:scale-95 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
    >
      {isOpen ? (
        <IconX className="h-4 w-4 text-neutral-900 dark:text-neutral-100" />
      ) : (
        <IconMenu2 className="h-4 w-4 text-neutral-900 dark:text-neutral-100" />
      )}
    </button>
  );
};

export default Navigation

