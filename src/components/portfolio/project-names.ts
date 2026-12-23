import type { Project } from '@/data/developer';

/** Short names for the departures board (at most 14 letters) and the route map; anything not listed falls back to its title */
const BOARD_NAMES: Record<string, string> = {
  'airline-irrops-passenger-management': 'Air India Ops',
  'b2b-transport-fleet-management': 'Ride Dispatch',
  'geelo-odoo-communication': 'GeeLo Chat',
  'irrops-communication-module': 'IRROPS Comms',
  'hotel-pulse': 'Hotel Pulse',
  'mm-rentals': 'MM Rentals',
  'gym-management-app': 'Gym Manager',
  'vivid-commerce': 'Vivid Commerce',
  'health-care-website': 'HealthBloom',
  'resume-builder-analyzer': 'Resume Savvy',
  'gym-guide-website': 'Gym Buddy',
  'farmers-friend-website': 'FarmWise Hub',
};

export const boardName = (p: Project) => BOARD_NAMES[p.id] ?? p.title;
