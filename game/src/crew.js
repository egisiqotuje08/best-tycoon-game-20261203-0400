// crew.js — dockhands add berths, hosts speed service and lift the
// rating, mechanics stop storm damage before it happens.

import { CREW_ROLES } from './config.js';

export function emptyCrew() {
  return { dockhand: 0, host: 0, mechanic: 0 };
}

export function hireCrew(state, roleKey) {
  if (!CREW_ROLES[roleKey] || state.crew[roleKey] >= 3) return false;
  state.crew[roleKey] += 1;
  return true;
}

export function fireCrew(state, roleKey) {
  if (!CREW_ROLES[roleKey] || state.crew[roleKey] <= 0) return false;
  state.crew[roleKey] -= 1;
  return true;
}

export function dailyWages(state) {
  return Object.values(CREW_ROLES).reduce((sum, role) => sum + state.crew[role.key] * role.wage, 0);
}

export function serviceSpeedMultiplier(state) {
  return 1 + Math.min(2, state.crew.host) * 0.25;
}

export function hostRatingBonus(state) {
  return Math.min(2, state.crew.host) * 0.008;
}

export function crewSummaryLine(state) {
  const parts = Object.values(CREW_ROLES)
    .filter((role) => state.crew[role.key] > 0)
    .map((role) => `${role.name} x${state.crew[role.key]}`);
  return parts.length ? `Crew: ${parts.join(' · ')}` : 'Crew: none hired yet';
}
