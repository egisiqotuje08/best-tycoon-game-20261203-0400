// wind.js — seeded randomness, the 30-day wind forecast, berth
// capacity, and the daily ship manifest.

import { SEASON_DAYS, WINDS } from './config.js';

export function seededRandom(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function forecastForSeason(seed) {
  const rand = seededRandom(seed * 7919 + 13);
  const days = [];
  for (let d = 0; d < SEASON_DAYS; d++) {
    const r = rand();
    days.push(r < 0.45 ? 'CALM' : r < 0.8 ? 'TRADEWIND' : 'STORM');
  }
  if (!days.slice(7, 14).includes('STORM')) days[10] = 'STORM';
  if (!days.slice(14, 24).includes('STORM')) days[19] = 'STORM';
  return days;
}

export function windKeyForDay(state, day) {
  return state.forecast[Math.min(day, SEASON_DAYS) - 1] || 'CALM';
}

export function berthCapacity(state) {
  const towers = state.plots.filter((p) => p.building && p.building.type === 'dock' && !p.building.damaged).length;
  return Math.min(5, 2 + towers + Math.min(2, state.crew.dockhand));
}

export function wordOfMouthShips(state) {
  return state.rating >= 4.5 ? 1 : 0;
}

export function arrivalsForDay(state, day, rand) {
  const windKey = windKeyForDay(state, day);
  const wind = WINDS[windKey];
  let ships = wind.ships + wordOfMouthShips(state);
  if (day === 7 || day === 21) ships += 1;
  if (day >= 21) ships += 1;
  if (state.debris) ships -= 1;
  ships = Math.max(1, ships);
  const berths = berthCapacity(state);
  const manifest = [];
  for (let i = 0; i < ships; i++) {
    let guests = wind.guestsMin + Math.floor(rand() * (wind.guestsMax - wind.guestsMin + 1));
    const waiting = i >= berths;
    if (waiting) guests = Math.max(1, guests - 1);
    manifest.push({ guests, waiting });
  }
  return { windKey, ships, berths, manifest };
}

export function forecastPills(state) {
  const pills = [];
  for (let i = 0; i < 3; i++) {
    const day = state.day + i;
    if (day > SEASON_DAYS) break;
    pills.push({ day, wind: WINDS[windKeyForDay(state, day)], today: i === 0 });
  }
  return pills;
}
