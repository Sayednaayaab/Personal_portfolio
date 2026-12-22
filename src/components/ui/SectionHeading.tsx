import { motion } from 'framer-motion';
import { Fragment, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  id?: string;
  title: string;
  children?: ReactNode;
  as?: 'h2' | 'h3';
  className?: string;
}

/** Section title: large and left-aligned; its words swing up into place one after another */
export function SectionHeading({ id, title, children, as: Tag = 'h2', className }: SectionHeadingProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-60px' }}
      className={cn('mb-10 grid gap-4 md:mb-14 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-end lg:gap-12', className)}
    >
      <Tag id={id} className={cn('text-balance', Tag === 'h2' ? 'text-[clamp(2.25rem,5.6vw,4.75rem)]' : 'text-[clamp(1.9rem,4vw,3.25rem)]', 'leading-none')}>
        {title.split(' ').map((word, i) => (
          <Fragment key={i}>
            {i > 0 && ' '}
            {/* Padding keeps descenders inside the clip; the matching margin keeps line spacing unchanged */}
            <span className="-mb-[0.2em] inline-block overflow-hidden pb-[0.2em] align-bottom">
              <motion.span
                className="inline-block origin-bottom-left will-change-transform"
                variants={{
                  hidden: { y: '115%', rotate: 7 },
                  visible: { y: 0, rotate: 0, transition: { duration: 1.1, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] } },
                }}
              >
                {word}
              </motion.span>
            </span>
          </Fragment>
        ))}
      </Tag>
      {children && (
        <motion.p
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.8, delay: 0.35 } } }}
          className="max-w-[46ch] text-base leading-relaxed text-muted-foreground md:text-lg lg:pb-2"
        >
          {children}
        </motion.p>
      )}
    </motion.div>
  );
}
