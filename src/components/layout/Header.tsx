import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { OPEN_COMMAND_MENU } from './CommandMenu';
import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { MobileMenu, MenuToggle } from './MobileMenu';
import { cn } from '@/lib/utils';
import { scrollToTarget } from '@/lib/smoothScroll';
import { NeonLogoText } from './NeonLogoText';

const navLinks = [
  { name: 'Home', id: 'home' },
  { name: 'Projects', id: 'projects' },
  { name: 'Experience', id: 'experience' },
  { name: 'Skills', id: 'skills' },
  { name: 'About', id: 'about' },
  { name: 'Contact', id: 'contact' },
];

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');


  // Track active section on scroll
  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveSection('');
      return;
    }

    // The browser reports which section crosses a band near the top of the viewport,
    // so nothing is measured on each scroll frame (no forced layout while animating).
    const visible = new Set<string>();
    const pick = () => {
      // Last nav section (in page order) inside the band wins. Between sections
      // (e.g. "How I build", which isn't in the nav) keep the previous one.
      const active = [...navLinks].reverse().find((link) => visible.has(link.id));
      if (active) setActiveSection(active.id);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        pick();
      },
      // Band from 200px below the top to 55% down the screen
      { rootMargin: '-200px 0px -45% 0px' }
    );

    // Sections mount lazily after the splash; retry briefly until they exist
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;
    const observeSections = () => {
      const sections = navLinks.map((link) => document.getElementById(link.id)).filter(Boolean) as HTMLElement[];
      if (sections.length < navLinks.length && attempts++ < 80) {
        timer = setTimeout(observeSections, 250);
      }
      sections.forEach((section) => observer.observe(section));
    };
    observeSections();

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [location.pathname]);

  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  const handleNavClick = (id: string) => {
    // From the mobile menu: let it close (and release the scroll lock) before scrolling
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
      setTimeout(() => goTo(id), 90);
      return;
    }
    goTo(id);
  };

  const goTo = (id: string) => {
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        scrollToId(id);
      }, 150);
      return;
    }

    scrollToId(id);
  };

  const scrollToId = (id: string) => {
    if (id === 'home') {
      scrollToTarget(0);
      setActiveSection('home');
      return;
    }

    const element = document.getElementById(id);
    if (element) {
      scrollToTarget(element);
      setActiveSection(id);
    }
  };

  return (
    <>

      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          'fixed inset-x-0 top-0 pt-3',
          mobileMenuOpen ? 'z-[70]' : 'z-50'
        )}
      >
        <div className="container-custom">
          <div className="flex h-14 items-center justify-between rounded-full bg-background/95 pl-5 pr-2 shadow-lg shadow-black/20">
            {/* Logo */}
            <Link
              to="/"
              onClick={() => scrollToId('home')}
              className="inline-flex items-center gap-2.5 text-xl font-bold h-full group"
            >
              {/* Neon tube light with two lights that meet in the middle */}
              <NeonLogoText text="Sayed.dev" />
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-0.5 lg:gap-1">
              {navLinks.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <button
                    key={link.id}
                    onClick={() => handleNavClick(link.id)}
                    className={cn(
                      'relative px-3 lg:px-4 py-1.5 text-sm font-medium rounded-full transition-colors cursor-pointer',
                      isActive ? 'text-background' : 'text-muted-foreground hover:text-foreground hover:bg-white/[0.04]'
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeNavIndicator"
                        className="absolute inset-0 rounded-full bg-foreground"
                        transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">{link.name}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right Actions */}
            <div className="hidden md:flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event(OPEN_COMMAND_MENU))}
                className="hidden lg:inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors cursor-pointer"
                aria-label="Open quick menu (Ctrl+K)"
              >
                <Search className="size-3.5" />
                <kbd className="font-mono text-[10px]">Ctrl K</kbd>
              </button>
              <Button
                size="sm"
                onClick={() => handleNavClick('contact')}
                className="cursor-pointer rounded-full h-10 px-5 font-semibold"
              >
                Hire me
              </Button>
            </div>

            {/* Mobile menu toggle (the menu itself renders outside the header, below it) */}
            <div className="md:hidden flex items-center gap-2">
              <MenuToggle open={mobileMenuOpen} onClick={() => setMobileMenuOpen((v) => !v)} />
            </div>
          </div>
        </div>
      </motion.header>

      <MobileMenu
        open={mobileMenuOpen}
        links={navLinks}
        activeSection={activeSection}
        onClose={closeMobileMenu}
        onNavigate={handleNavClick}
        onSearch={() => {
          setMobileMenuOpen(false);
          setTimeout(() => window.dispatchEvent(new Event(OPEN_COMMAND_MENU)), 220);
        }}
      />
    </>
  );
}
