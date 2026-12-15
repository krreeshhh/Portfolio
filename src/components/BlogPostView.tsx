'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { IconArrowLeft, IconCheck, IconCopy, IconShare } from '@tabler/icons-react';
import type { BlogPost } from '@/data/blog';
import { BlogList, WavyDivider } from './BlogList';
import { playTapSound } from '@/lib/audio';

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    playTapSound('click');
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={handleCopyCode}
        aria-label="Copy code"
        className="press absolute top-2 right-3 z-10 inline-flex h-7 items-center gap-1 rounded-md border border-border bg-background/80 px-2 text-[11px] font-mono text-muted-foreground backdrop-blur-xs transition-colors hover:text-foreground cursor-pointer"
      >
        {copied ? <IconCheck size={12} /> : <IconCopy size={12} />}
        <span>{copied ? 'Copied' : 'Copy'}</span>
      </button>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function BlogPostView({
  post,
  related,
}: {
  post: BlogPost;
  related: BlogPost[];
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    playTapSound('click');
    const plain = [
      post.title,
      post.displayDate,
      '',
      ...post.blocks.map((b) => {
        if (b.type === 'ul') return b.items.map((x) => `- ${x}`).join('\n');
        if (b.type === 'ol') return b.items.map((x, i) => `${i + 1}. ${x}`).join('\n');
        if (b.type === 'code') return b.code;
        if (b.type === 'table')
          return [b.headers.join(' | '), ...b.rows.map((r) => r.join(' | '))].join('\n');
        return b.text;
      }),
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(plain);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const handleShare = async () => {
    playTapSound('click');
    if (navigator.share) {
      try {
        await navigator.share({ title: post.title, url: window.location.href });
        return;
      } catch {
        /* fallback */
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="px-4 md:px-8 py-4">
      <Link
        href="/blog"
        onClick={() => playTapSound('click')}
        className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm text-muted-foreground transition-all hover:bg-teal-500/10 hover:text-teal-600 dark:hover:bg-teal-400/10 dark:hover:text-teal-400"
      >
        <IconArrowLeft size={15} />
        <span>Back to blog</span>
      </Link>

      <WavyDivider className="mt-4" />

      <header className="mt-10 mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
          {post.title}
        </h1>
        <time className="mt-3 block font-mono text-xs tracking-wider text-muted-foreground uppercase">
          {post.displayDate}
        </time>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {post.tags.map((t) => (
              <span
                key={t.name}
                className="rounded-md border border-dashed border-border px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
              >
                #{t.name}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy article"
              className="press inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
            >
              {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share post"
              className="press inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
            >
              <IconShare size={14} />
              <span>Share</span>
            </button>
          </div>
        </div>
      </header>

      <article className="blog-prose">
        {post.blocks.map((block, idx) => {
          if (block.type === 'p') return <p key={idx}>{block.text}</p>;
          if (block.type === 'h2')
            return (
              <h2 key={idx} id={block.id}>
                {block.text}
              </h2>
            );
          if (block.type === 'h3')
            return (
              <h3 key={idx} id={block.id}>
                {block.text}
              </h3>
            );
          if (block.type === 'quote') return <blockquote key={idx}>{block.text}</blockquote>;
          if (block.type === 'code') return <CodeBlock key={idx} code={block.code} />;
          if (block.type === 'table')
            return (
              <div key={idx} className="my-6 overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-card">
                      {block.headers.map((h, i) => (
                        <th key={i} className="px-4 py-2.5 font-semibold text-foreground">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-4 py-2.5 text-muted-foreground">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          if (block.type === 'ol')
            return (
              <ol key={idx} className="list-decimal pl-5 my-4 space-y-1.5">
                {block.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ol>
            );
          return (
            <ul key={idx}>
              {block.items.map((item, j) => (
                <li key={j}>{item}</li>
              ))}
            </ul>
          );
        })}
      </article>

      <div className="mt-12">
        <Link
          href="/blog"
          onClick={() => playTapSound('click')}
          className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm text-muted-foreground transition-all hover:bg-teal-500/10 hover:text-teal-600 dark:hover:bg-teal-400/10 dark:hover:text-teal-400"
        >
          <IconArrowLeft size={15} />
          <span>Back to blog</span>
        </Link>
      </div>

      {related.length > 0 && (
        <section className="mt-12 border-t border-border pt-8">
          <h2 className="mb-5 text-base sm:text-lg font-medium text-foreground">
            Read related blogs
          </h2>
          <BlogList posts={related} label="MORE POSTS" showIndex={false} />
        </section>
      )}
    </div>
  );
}
