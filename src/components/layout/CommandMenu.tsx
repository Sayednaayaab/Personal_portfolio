import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import {
  ArrowDown,
  ArrowUp,
  Bot,
  Briefcase,
  Code2,
  Copy,
  CornerDownLeft,
  FileDown,
  FolderGit2,
  Github,
  Home,
  Linkedin,
  Mail,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import { OPEN_CHAT_EVENT, OPEN_PROJECT_EVENT } from '@/lib/events';
import { useToast } from '@/hooks/use-toast';
import { developerInfo, projects } from '@/data/developer';
import { scrollToId, scrollToTarget } from '@/lib/smoothScroll';

/** Fired by the header button to open the menu. */
export const OPEN_COMMAND_MENU = 'open-command-menu';
/** Fired by the menu to open a project's details panel (handled in ProjectsSection). */
export { OPEN_PROJECT_EVENT };

const sections = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'projects', label: 'Projects', icon: FolderGit2 },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'skills', label: 'Skills & services', icon: Code2 },
  { id: 'about', label: 'About', icon: User },
  { id: 'contact', label: 'Contact', icon: Mail },
];

const groupClass =
  'px-2 pb-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.14em] [&_[cmdk-group-heading]]:text-muted-foreground/70';

interface ItemProps {
  value: string;
  icon: ComponentType<{ className?: string }>;
  onSelect: () => void;
  children: ReactNode;
  hint?: string;
}

/** One row: icon tile, label, optional hint. The selected row lights up with a soft accent. */
function Item({ value, icon: Icon, onSelect, children, hint }: ItemProps) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="group relative flex cursor-pointer select-none items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-muted-foreground outline-none transition-colors duration-150 data-[selected=true]:bg-white/[0.06] data-[selected=true]:text-foreground"
    >
      {/* Accent bar on the selected row */}
      <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 scale-y-0 rounded-full bg-primary transition-transform duration-200 group-data-[selected=true]:scale-y-100" />
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] transition-colors duration-150 group-data-[selected=true]:border-primary/40 group-data-[selected=true]:bg-primary/15 group-data-[selected=true]:text-primary">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint && (
        <span className="shrink-0 rounded-md border border-white/[0.06] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground/70">
          {hint}
        </span>
      )}
      <CornerDownLeft className="size-3.5 shrink-0 opacity-0 transition-opacity duration-150 group-data-[selected=true]:opacity-60" />
    </Command.Item>
  );
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-white/[0.1] bg-white/[0.04] px-1 font-mono text-[10px] text-muted-foreground">
      {children}
    </kbd>
  );
}

/**
 * Ctrl/⌘ + K quick menu: jump to sections, open projects, grab the resume or email.
 * A floating glass palette near the top of the screen that springs in, resizes smoothly as
 * results filter (cmdk's --cmdk-list-height), and highlights the selected row.
 */
export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((value) => !value);
      }
    };
    const onOpenRequest = () => setOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_COMMAND_MENU, onOpenRequest);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_COMMAND_MENU, onOpenRequest);
    };
  }, []);

  // Start fresh each time it opens
  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  // Close first, then act, so the dialog's focus/scroll lock doesn't fight the action
  const run = (action: () => void) => {
    setOpen(false);
    setTimeout(action, 160);
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(developerInfo.email);
      toast({ title: 'Email copied', description: developerInfo.email });
    } catch {
      toast({ title: 'Copy failed', description: `Email: ${developerInfo.email}` });
    }
  };

  const openUrl = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:duration-200 data-[state=closed]:duration-150" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-top-2 data-[state=open]:duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:duration-150 sm:top-[14vh]"
          style={{ animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
        >
          <DialogPrimitive.Title className="sr-only">Quick menu</DialogPrimitive.Title>
          {/* Gradient hairline border + glow around the glass panel */}
          <div className="rounded-2xl bg-gradient-to-b from-white/[0.14] via-white/[0.05] to-primary/20 p-px shadow-[0_24px_80px_-12px_rgba(0,0,0,0.75),0_0_48px_-12px_rgba(59,130,246,0.35)]">
            <Command
              loop
              className="overflow-hidden rounded-2xl bg-[hsl(222_30%_8%/0.92)] backdrop-blur-xl"
            >
              <div className="flex items-center gap-3 border-b border-white/[0.06] px-4">
                <Search className="size-[18px] shrink-0 text-primary" />
                <Command.Input
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Search sections, projects and actions…"
                  className="h-14 w-full bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground/70"
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="shrink-0 cursor-pointer rounded-md border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:text-foreground"
                  aria-label="Close"
                >
                  ESC
                </button>
              </div>

              <Command.List
                data-lenis-prevent
                className="h-[min(var(--cmdk-list-height),56vh)] overflow-y-auto overscroll-contain py-1 transition-[height] duration-200 ease-out [scrollbar-width:thin]"
              >
                <Command.Empty className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
                  <Search className="size-5 opacity-50" />
                  No results. Try “projects”, “resume” or “email”.
                </Command.Empty>

                <Command.Group heading="Go to" className={groupClass}>
                  {sections.map(({ id, label, icon }) => (
                    <Item
                      key={id}
                      value={`go ${label}`}
                      icon={icon}
                      onSelect={() => run(() => (id === 'home' ? scrollToTarget(0) : scrollToId(id)))}
                    >
                      {label}
                    </Item>
                  ))}
                </Command.Group>

                <Command.Group heading="Projects" className={groupClass}>
                  {projects.map((project) => (
                    <Item
                      key={project.id}
                      value={`project ${project.title} ${project.category} ${project.techStack.join(' ')}`}
                      icon={Sparkles}
                      hint={project.professional ? 'Company' : project.freelance ? 'Freelance' : project.category}
                      onSelect={() =>
                        run(() => {
                          scrollToId('projects');
                          window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: project.id }));
                        })
                      }
                    >
                      {project.title}
                    </Item>
                  ))}
                </Command.Group>

                <Command.Group heading="Actions" className={groupClass}>
                  <Item value="ask ai assistant chat question bot" icon={Bot} onSelect={() => run(() => window.dispatchEvent(new Event(OPEN_CHAT_EVENT)))}>
                    Ask the AI assistant
                  </Item>
                  <Item value="download resume cv" icon={FileDown} onSelect={() => run(() => openUrl(developerInfo.resumeUrl))}>
                    Open resume (PDF)
                  </Item>
                  <Item value="copy email address contact" icon={Copy} onSelect={() => run(copyEmail)}>
                    Copy email address
                  </Item>
                  <Item value="github code repositories" icon={Github} onSelect={() => run(() => openUrl(developerInfo.socialLinks.github))}>
                    GitHub
                  </Item>
                  <Item value="linkedin profile" icon={Linkedin} onSelect={() => run(() => openUrl(developerInfo.socialLinks.linkedin))}>
                    LinkedIn
                  </Item>
                </Command.Group>
              </Command.List>

              {/* Keyboard hints (hidden on touch-sized screens) */}
              <div className="hidden items-center justify-between border-t border-white/[0.06] px-4 py-2.5 text-[11px] text-muted-foreground sm:flex">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <Key><ArrowUp className="size-3" /></Key>
                    <Key><ArrowDown className="size-3" /></Key>
                    navigate
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Key><CornerDownLeft className="size-3" /></Key>
                    select
                  </span>
                </div>
                <span className="flex items-center gap-1.5">
                  <Key>Ctrl</Key>
                  <Key>K</Key>
                  toggle
                </span>
              </div>
            </Command>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
