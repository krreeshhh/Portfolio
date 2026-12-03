'use client'

import React from 'react'

type ItemType = {
  name: string,
  logo?: React.ReactNode
}

export const Tags = ({ items }: { items: ItemType[] }) => {
  return (
    <div className='flex flex-wrap gap-1.5'>
      {
        items.map(i => (
          <TagItem item={i} key={i.name} />
        ))
      }
    </div>
  )
}

const TagItem = ({ item }: { item: ItemType }) => {
  return (
    <span
      className='inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-neutral-100/80 dark:bg-neutral-800/60 text-neutral-700 dark:text-neutral-300 border border-border/60'
    >
      <span className='flex items-center [&>svg]:w-3.5 [&>svg]:h-3.5'>
        {item.logo ?? <span className='h-3 w-3 rounded-full dark:bg-neutral-200 bg-zinc-800' />}
      </span>
      <span className='whitespace-nowrap font-sans'>{item.name}</span>
    </span>
  )
}
