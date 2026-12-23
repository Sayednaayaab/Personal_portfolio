import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { developerInfo } from '@/data/developer';
import { SPLASH_LIFT_EVENT, splashIsUp } from '@/lib/heroName';
import { scrollToId } from '@/lib/smoothScroll';
import { WaterPortrait } from './WaterPortrait';

const EASE = [0.16, 1, 0.3, 1] as const;

export function Hero() {
  // The words wait for the splash to clear
  const [shown, setShown] = useState(() => !splashIsUp());
  useEffect(() => {
    const show = () => setShown(true);
    if (!splashIsUp()) show();
    window.addEventListener(SPLASH_LIFT_EVENT, show);
    return () => window.removeEventListener(SPLASH_LIFT_EVENT, show);
  }, []);

  return (
    <section id="home" className="relative flex h-[100svh] min-h-[640px] items-end overflow-hidden">
      <WaterPortrait className="absolute inset-0" />

      <div className="container-custom pointer-events-none relative z-10 w-full pb-24 md:pb-14">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
          transition={{ duration: 1, delay: 0.7, ease: EASE }}
          className="max-w-[34rem] space-y-5"
        >
          <h1 className="text-balance text-[clamp(1.75rem,3.1vw,2.75rem)] leading-[1.08]">
            I build software for the day the flights get cancelled.
          </h1>
          <p className="max-w-[30rem] text-base leading-relaxed text-foreground/85">
            I'm {developerInfo.name}, a full-stack and mobile developer. My work runs airline disruption desks, fleet
            dispatch and team messaging, in React, Flutter, Django and Odoo.
          </p>
          <div className="pointer-events-auto flex flex-wrap gap-3 pt-1">
            <Button size="lg" onClick={() => scrollToId('projects')} className="h-12 cursor-pointer rounded-full px-6 text-base font-semibold">
              See the work
              <ArrowDown className="size-4" />
            </Button>
            <Button size="lg" variant="outline" asChild className="h-12 rounded-full border-foreground/40 bg-background/40 px-6 text-base font-semibold hover:bg-foreground hover:text-background">
              <a href={developerInfo.resumeUrl} download="Sayed_Mirchoni_Resume.pdf">
                <Download className="size-4" />
                Resume
              </a>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
