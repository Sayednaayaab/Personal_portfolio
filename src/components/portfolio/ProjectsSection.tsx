import { useState, useRef, useEffect } from 'react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { projects, type Project } from '@/data/developer';
import { ProjectCarousel } from './ProjectCarousel';
import { ProjectDetailsDialog } from './ProjectDetailsDialog';
import { OPEN_PROJECT_EVENT } from '@/lib/events';
import { PROJECT_GROUPS, projectGroup, type ProjectGroup } from '@/lib/projectGroups';
import { cn } from '@/lib/utils';

export function ProjectsSection() {
  const [activeGroup, setActiveGroup] = useState<ProjectGroup>('company');
  const [focusId, setFocusId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // The command menu can open a project directly: switch to its tab, bring it to the front, open details
  useEffect(() => {
    const onOpenProject = (e: Event) => {
      const project = projects.find((p) => p.id === (e as CustomEvent<string>).detail);
      if (!project) return;
      setActiveGroup(projectGroup(project));
      setFocusId(project.id);
      setTimeout(() => setSelectedProject(project), 450);
    };
    window.addEventListener(OPEN_PROJECT_EVENT, onOpenProject);
    return () => window.removeEventListener(OPEN_PROJECT_EVENT, onOpenProject);
  }, []);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });

  const groupProjects = projects.filter((p) => projectGroup(p) === activeGroup);

  const selectGroup = (group: ProjectGroup) => {
    if (group === activeGroup) return;
    setFocusId(null); // a new tab always starts from its first project
    setActiveGroup(group);
  };

  return (
    <section id="projects" className="section-padding relative overflow-hidden" ref={ref}>
      <div className="container-custom">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-12 space-y-4"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase">
            Portfolio
          </div>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight">
            Featured <span className="gradient-text">Projects</span>
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
            A curated collection of web apps, platforms, and mobile applications engineered with modern technologies.
          </p>
        </motion.div>

        {/* Company / College / Freelance tabs with a sliding active pill */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.15 }}
          role="tablist"
          aria-label="Project categories"
          className="mx-auto mb-10 flex max-w-full gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-white/[0.03] p-1.5 md:mb-14 md:max-w-fit [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {PROJECT_GROUPS.map(({ id, label }) => {
            const isActive = activeGroup === id;
            const count = projects.filter((p) => projectGroup(p) === id).length;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => selectGroup(id)}
                className={cn(
                  'relative flex flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-xs font-medium transition-colors cursor-pointer sm:px-5 sm:text-sm md:flex-none',
                  isActive ? 'text-white font-semibold' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeProjectGroup"
                    className="absolute inset-0 rounded-full bg-gradient-to-b from-primary/90 to-primary/70 ring-1 ring-inset ring-white/15 shadow-[0_0_18px_rgba(59,130,246,0.35)]"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative">{label}</span>
                <span
                  className={cn(
                    'relative rounded-full px-1.5 py-px font-mono text-[10px] tabular-nums',
                    isActive ? 'bg-white/20 text-white' : 'bg-white/[0.06] text-muted-foreground'
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </motion.div>

        {/* Layered carousel; switching tabs cross-fades to a fresh carousel starting at its first project */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeGroup}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <ProjectCarousel projects={groupProjects} focusId={focusId} onOpen={setSelectedProject} />
          </motion.div>
        </AnimatePresence>
      </div>

      <ProjectDetailsDialog project={selectedProject} onClose={() => setSelectedProject(null)} />
    </section>
  );
}
