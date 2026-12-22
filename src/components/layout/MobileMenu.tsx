import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Github, Linkedin, Mail, Search, Twitter } from 'lucide-react';
import { developerInfo } from '@/data/developer';
import { cn } from '@/lib/utils';

interface NavLink {
  name: string;
  id: string;
}

interface MobileMenuProps {
  open: boolean;
  links: NavLink[];
  activeSection: string;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onSearch: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/** Hamburger that morphs into an X (three bars: the middle fades, the outer two rotate in) */
export function MenuToggle({ open, onClick }: { open: boolean; onClick: () => void }) {
  const bar = 'absolute left-1/2 h-[2px] w-[18px] -translate-x-1/2 rounded-full bg-current';
  const spring = { type: 'spring', stiffness: 420, damping: 30 } as const;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={open ? 'Close menu' : 'Open menu'}
      aria-expanded={open}
      aria-controls="mobile-menu"
      className={cn(
        'relative size-10 rounded-full border text-foreground transition-colors duration-300 cursor-pointer',
        open ? 'border-primary/40 bg-primary/15' : 'border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06]'
      )}
    >
      <motion.span className={bar} style={{ top: 13 }} animate={open ? { y: 6, rotate: 45 } : { y: 0, rotate: 0 }} transition={spring} />
      <motion.span className={bar} style={{ top: 19 }} animate={open ? { opacity: 0, scaleX: 0.3 } : { opacity: 1, scaleX: 1 }} transition={{ duration: 0.18 }} />
      <motion.span className={bar} style={{ top: 25 }} animate={open ? { y: -6, rotate: -45 } : { y: 0, rotate: 0 }} transition={spring} />
    </button>
  );
}

/**
 * Full-screen glass menu for phones. It sits just under the header (so the X stays put), reveals with a
 * soft fade and drop, staggers the links in, and slides an active marker between them.
 * Escape closes it, focus moves into it, and the page behind doesn't scroll.
 */
export function MobileMenu({ open, links, activeSection, onClose, onNavigate, onSearch }: MobileMenuProps) {
  const reduceMotion = useReducedMotion();
  const firstLinkRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    // Lock page scroll without a jump (keeps the scrollbar gutter)
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    const focusTimer = window.setTimeout(() => firstLinkRef.current?.focus({ preventScroll: true }), 250);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  const socials = [
    { href: developerInfo.socialLinks.github, label: 'GitHub', icon: Github },
    { href: developerInfo.socialLinks.linkedin, label: 'LinkedIn', icon: Linkedin },
    { href: developerInfo.socialLinks.twitter, label: 'X (Twitter)', icon: Twitter },
    { href: developerInfo.socialLinks.email, label: 'Email', icon: Mail },
  ];

  const item = (i: number) => ({
    initial: { opacity: 0, y: reduceMotion ? 0 : 18 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE, delay: 0.08 + i * 0.05 } },
    exit: { opacity: 0, y: reduceMotion ? 0 : -8, transition: { duration: 0.18 } },
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          // Above the floating chat button (z-50); the header lifts above this while the menu is open
          className="fixed inset-0 z-[60] md:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25, delay: 0.05 } }}
          transition={{ duration: 0.3 }}
        >
          {/* Backdrop: tap anywhere outside the links to close */}
          <div className="absolute inset-0 bg-background/90 backdrop-blur-xl" onClick={onClose} />
          {/* Soft colour wash */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(120% 60% at 100% 0%, rgba(255,97,36,0.16), transparent 60%), radial-gradient(90% 50% at 0% 100%, rgba(205,221,212,0.12), transparent 60%)',
            }}
          />

          <motion.nav
            className="relative flex h-full flex-col px-6 pt-24 pb-8"
            initial={{ y: reduceMotion ? 0 : -12 }}
            animate={{ y: 0 }}
            exit={{ y: reduceMotion ? 0 : -12 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            {/* Quick search (the Ctrl K palette) */}
            <motion.button
              type="button"
              {...item(0)}
              onClick={onSearch}
              className="mb-6 flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-left text-sm text-muted-foreground active:scale-[0.99] transition-transform cursor-pointer"
            >
              <Search className="size-4 text-primary" />
              <span className="flex-1">Search projects, sections…</span>
            </motion.button>

            <ul className="flex flex-col gap-1">
              {links.map((link, i) => {
                const active = activeSection === link.id;
                return (
                  <motion.li key={link.id} {...item(i + 1)}>
                    <button
                      ref={i === 0 ? firstLinkRef : undefined}
                      type="button"
                      onClick={() => onNavigate(link.id)}
                      aria-current={active ? 'true' : undefined}
                      className={cn(
                        'group relative flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        active ? 'text-foreground' : 'text-muted-foreground active:text-foreground'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="mobileActiveLink"
                          className="absolute inset-0 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/20 to-primary/5"
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        />
                      )}
                      <span className={cn('relative font-mono text-xs tabular-nums', active ? 'text-primary' : 'text-muted-foreground/60')}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="relative flex-1 text-2xl font-semibold tracking-tight">{link.name}</span>
                      <ArrowUpRight
                        className={cn(
                          'relative size-5 transition-all duration-300',
                          active ? 'text-primary opacity-100' : 'opacity-0 -translate-x-1 group-active:opacity-60'
                        )}
                      />
                    </button>
                  </motion.li>
                );
              })}
            </ul>

            <div className="mt-auto space-y-5">
              {developerInfo.availability.open && (
                <motion.p {...item(links.length + 1)} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
                  </span>
                  {developerInfo.availability.label}
                </motion.p>
              )}
              <motion.button
                type="button"
                {...item(links.length + 2)}
                onClick={() => onNavigate('contact')}
                className="w-full rounded-2xl bg-gradient-to-b from-primary to-primary/80 py-3.5 text-base font-semibold text-primary-foreground ring-1 ring-inset ring-white/15 shadow-[0_0_24px_rgba(238,31,112,0.35)] active:scale-[0.99] transition-transform cursor-pointer"
              >
                Hire Me
              </motion.button>
              <motion.div {...item(links.length + 3)} className="flex items-center justify-center gap-3">
                {socials.map(({ href, label, icon: Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target={href.startsWith('mailto:') ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex size-11 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] text-muted-foreground transition-colors active:text-foreground active:border-primary/40"
                  >
                    <Icon className="size-[18px]" />
                  </a>
                ))}
              </motion.div>
            </div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
