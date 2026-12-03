// events.js — the season calendar: festivals, the royal visit, the
// supply shortage, and storm damage a mechanic prevents.

import { STORM_STORES_LOSS } from './config.js';
import { builtPlots } from './buildings.js';
import { windKeyForDay } from './wind.js';

export function eventForDay(day) {
  if (day === 7 || day === 21) return { key: 'festival', name: 'FESTIVAL', text: 'FESTIVAL: +1 airship, guests in a spending mood' };
  if (day === 15) return { key: 'royal', name: 'ROYAL VISIT', text: 'ROYAL VISIT: rating ★4.0+ earns an $800 bonus tonight' };
  if (day === 18 || day === 19) return { key: 'shortage', name: 'SUPPLY SHORTAGE', text: 'SUPPLY SHORTAGE: cranes make half stores today' };
  return null;
}

export function applyStormDamage(state, rand) {
  if (state.crew.mechanic > 0) return { prevented: true, damagedPlot: -1, storesLost: 0 };
  const built = builtPlots(state).filter((p) => !p.building.damaged);
  if (!built.length) return { prevented: false, damagedPlot: -1, storesLost: 0 };
  const victim = built[Math.floor(rand() * built.length)];
  victim.building.damaged = true;
  victim.building.damagedDay = state.day;
  victim.building.queue = [];
  victim.building.serving = [];
  const storesLost = Math.min(STORM_STORES_LOSS, state.stores);
  state.stores -= storesLost;
  state.debris = true;
  state.totals.stormHits += 1;
  return { prevented: false, damagedPlot: victim.index, storesLost };
}

export function settleRoyalVisit(state) {
  if (state.day !== 15 || state.rating < 4.0) return 0;
  state.cash += 800;
  return 800;
}

export function bannerForDay(state) {
  const ev = eventForDay(state.day);
  if (ev) return ev.text;
  const wind = windKeyForDay(state, state.day);
  if (wind === 'TRADEWIND') return 'TRADEWIND: rich guests arriving — watch the Sky Inn queue and price!';
  if (wind === 'STORM') return 'STORM: rushed guests pay premiums; unguarded roofs risk damage';
  return 'CALM: slow day — lower prices fill the queues';
}
