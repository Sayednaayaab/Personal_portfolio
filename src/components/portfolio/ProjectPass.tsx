import { memo } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowUpRight, Github } from 'lucide-react';
import type { Project } from '@/data/developer';
import './project-pass.css';

const JET = 'M50 0C48-4 42-5 36-5L16-5L-13-47L-19-48L-9-5L-34-4.5L-46-17L-51-17L-46-2Q-47 0-46 2L-51 17L-46 17L-34 4.5L-9 5L-19 48L-13 47L16 5L36 5C42 5 48 4 50 0Z';
/** When the jet takes off, and how long it flies, in seconds (after the pass starts printing) */
const TAKE_OFF = 0.75;
const FLIGHT = 4.2;

// `transform` strings rather than x/y: framer hands those to the compositor, so they stay smooth while React works
const pass: Variants = {
  waiting: { transform: 'translateY(-103%)' },
  printed: { transform: 'translateY(0%)', transition: { delay: 0.1, duration: 0.62, ease: [0.22, 1, 0.36, 1] } },
  gone: {},
};
// Leaving, it tears along the perforation: the top goes one way, the stub falls the other
const flat = 'translate(0%, 0px) rotate(0deg)';
const top: Variants = {
  waiting: { transform: flat, opacity: 1 },
  printed: { transform: flat, opacity: 1 },
  gone: { transform: 'translate(-5%, 40px) rotate(-4deg)', opacity: 0, transition: { duration: 0.26, ease: 'easeIn' } },
};
const stub: Variants = {
  waiting: { transform: flat, opacity: 1 },
  printed: { transform: flat, opacity: 1 },
  gone: { transform: 'translate(7%, 120px) rotate(9deg)', opacity: 0, transition: { duration: 0.32, ease: 'easeIn' } },
};
const still: Variants = { waiting: { opacity: 0 }, printed: { opacity: 1 }, gone: { opacity: 0 } };

/** The project's own building blocks as stops on a flight; the caption names each one as the jet passes it */
function Route({ project }: { project: Project }) {
  const stops = project.architecture ?? project.techStack;
  const at = (i: number) => `${TAKE_OFF + (FLIGHT * i) / (stops.length - 1 || 1)}s`;
  return (
    <div className="pass-route" style={{ '--off': `${TAKE_OFF}s`, '--flight': `${FLIGHT}s` } as React.CSSProperties}>
      <p className="sr-only">
        {project.architecture ? 'How it fits together' : 'Built with'}: {stops.join(', ')}
      </p>
      <div className="pass-track" aria-hidden="true">
        <i className="pass-flown" />
        {stops.map((s, i) => (
          <b key={s} style={{ left: `${(100 * i) / (stops.length - 1 || 1)}%`, animationDelay: at(i) }} />
        ))}
        <span className="pass-jet">
          <svg viewBox="-54 -54 108 108">
            <path d={JET} />
          </svg>
        </span>
      </div>
      <div className="pass-stops" aria-hidden="true">
        {stops.map((s, i) => (
          <span key={s} className={i === stops.length - 1 ? 'pass-last' : undefined} style={{ animationDelay: at(i), animationDuration: `${FLIGHT / (stops.length - 1 || 1)}s` }}>
            <em>
              {i + 1}/{stops.length}
            </em>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

interface ProjectPassProps {
  project: Project;
  name: string;
  group: string;
  /** Colour of this kind of work, as a hue */
  hue: number;
  image: string;
  /** False until the section is on screen */
  ready: boolean;
  onOpen: (project: Project) => void;
}

/** The highlighted project as a boarding pass, printed fresh each time another one is picked */
export const ProjectPass = memo(function ProjectPass({ project, name, group, hue, image, ready, onOpen }: ProjectPassProps) {
  const reduce = useReducedMotion();
  return (
    <div className="pass-printer" style={{ '--pass-h': hue } as React.CSSProperties}>
      <div className="pass-slot" aria-hidden="true">
        <i key={project.id} />
      </div>
      <div className="pass-out">
        <AnimatePresence>
          {ready && (
            <motion.article key={project.id} className="pass" style={{ '--pass-h': hue } as React.CSSProperties} variants={reduce ? still : pass} initial="waiting" animate="printed" exit="gone">
              <motion.div className="pass-top" variants={reduce ? undefined : top}>
                <div className="pass-photo">
                  <img src={image} alt="" decoding="async" className={image.startsWith('http') ? undefined : 'object-top'} />
                </div>
                <div className="pass-body">
                  <h3>{name}</h3>
                  <Route project={project} />
                  <p className="pass-text">{project.description}</p>
                </div>
              </motion.div>
              <motion.div className="pass-stub" variants={reduce ? undefined : stub}>
                <dl>
                  <div>
                    <dt>Type</dt>
                    <dd>{project.category}</dd>
                  </div>
                  <div>
                    <dt>Work</dt>
                    <dd>{group}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{project.liveUrl ? 'Live' : 'Private'}</dd>
                  </div>
                </dl>
                <div className="pass-actions">
                  <button type="button" onClick={() => onOpen(project)}>
                    How it's built
                  </button>
                  {project.liveUrl && (
                    <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                      Visit <ArrowUpRight className="size-4" />
                    </a>
                  )}
                  {project.githubUrl && (
                    <a href={project.githubUrl} target="_blank" rel="noopener noreferrer">
                      <Github className="size-4" /> Code
                    </a>
                  )}
                </div>
              </motion.div>
            </motion.article>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
});
