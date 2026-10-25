import type { Project } from '@/data/developer';

export type ProjectGroup = 'company' | 'college' | 'freelance';

export const PROJECT_GROUPS: { id: ProjectGroup; label: string }[] = [
  { id: 'company', label: 'Company Projects' },
  { id: 'college', label: 'College Projects' },
  { id: 'freelance', label: 'Freelance Projects' },
];

/**
 * Which tab a project belongs to, from the flags already in src/data/developer.ts:
 * `professional` = company work, `freelance` = client work, everything else = built during college.
 */
export function projectGroup(project: Project): ProjectGroup {
  if (project.professional) return 'company';
  if (project.freelance) return 'freelance';
  return 'college';
}
