import { useEffect, useState } from 'react';
import { projects, type Project } from '@/data/developer';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { OPEN_PROJECT_EVENT } from '@/lib/events';
import { projectGroup } from '@/lib/projectGroups';
import { ProjectBoard } from './ProjectBoard';
import { ProjectDetailsDialog } from './ProjectDetailsDialog';

// Company work first, then clients, then college; Air India leads
const LEAD_ID = 'airline-irrops-passenger-management';
const GROUP_ORDER = { company: 0, freelance: 1, college: 2 } as const;
const rank = (p: Project) => (p.id === LEAD_ID ? -1 : GROUP_ORDER[projectGroup(p)]);
const board = [...projects].sort((a, b) => rank(a) - rank(b));

export function ProjectsSection() {
  const [focusId, setFocusId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Project | null>(null);

  // The command menu and the experience diagram can open a project directly
  useEffect(() => {
    const onOpenProject = (e: Event) => {
      const project = projects.find((p) => p.id === (e as CustomEvent<string>).detail);
      if (!project) return;
      setFocusId(project.id);
      setTimeout(() => setSelected(project), 450);
    };
    window.addEventListener(OPEN_PROJECT_EVENT, onOpenProject);
    return () => window.removeEventListener(OPEN_PROJECT_EVENT, onOpenProject);
  }, []);

  return (
    <section id="projects" className="section-padding relative">
      <div className="container-custom">
        <SectionHeading title="Projects on the board">
          Products for airlines, fleets and small businesses, plus the apps I taught myself on. Pick one to see how it fits together.
        </SectionHeading>
        <ProjectBoard projects={board} focusId={focusId} paused={selected !== null} onOpen={setSelected} />
      </div>
      <ProjectDetailsDialog project={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
