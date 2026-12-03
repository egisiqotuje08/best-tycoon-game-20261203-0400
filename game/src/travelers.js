// travelers.js — guests: moods that follow the wind, willingness to
// pay, choosing a building, queueing, paying, or turning away with a
// labeled reason (TOO PRICEY / QUEUE TOO LONG / NO STORES).

import { BUILDINGS, MOODS, QUEUE_MAX, payoutFor } from './config.js';
import { builtPlots, plotCenter, serviceCapacityFor } from './buildings.js';
import { serviceSpeedMultiplier } from './crew.js';
import { windKeyForDay } from './wind.js';

export function moodForGuest(windKey, rand, festival) {
  const r = rand();
  if (windKey === 'TRADEWIND') {
    if (r < 0.34) return 'RICH';
    if (r < 0.62) return 'CURIOUS';
    if (r < 0.74) return 'RUSHED';
    if (r < 0.87) return 'HUNGRY';
    return 'TIRED';
  }
  if (windKey === 'STORM') {
    if (r < 0.45) return 'RUSHED';
    if (r < 0.6) return 'CURIOUS';
    if (r < 0.72) return 'RICH';
    if (r < 0.85) return 'HUNGRY';
    return 'TIRED';
  }
  if (festival && r < 0.18) return 'RICH';
  if (r < 0.27) return 'HUNGRY';
  if (r < 0.54) return 'TIRED';
  if (r < 0.78) return 'CURIOUS';
  if (r < 0.88) return 'RICH';
  return 'RUSHED';
}

export function willingnessForGuest(guest, state, windKey) {
  let w = guest.baseWill;
  if (guest.mood === 'RICH') w += 0.4;
  if (windKey === 'TRADEWIND') w += 0.25;
  if (windKey === 'STORM' && guest.mood === 'RUSHED') w += 0.3;
  if (windKey === 'CALM' && (guest.mood === 'TIRED' || guest.mood === 'HUNGRY')) w -= 0.2;
  if (guest.waiting) w -= 0.05;
  w += (state.rating - 3.2) * 0.2;
  return w;
}

export function priceRatioFor(building) {
  return building.price / BUILDINGS[building.type].basePrice;
}

export function acceptShareFor(state, building) {
  const windKey = windKeyForDay(state, state.day);
  let adj = (state.rating - 3.2) * 0.2;
  if (windKey === 'TRADEWIND') adj += 0.25;
  const ratio = priceRatioFor(building);
  const share = (1.7 + adj - ratio) / 0.88;
  return Math.max(0, Math.min(1, share));
}

export function dailyThroughput(building, state) {
  const spec = BUILDINGS[building.type];
  const cycles = Math.max(1, Math.round((24 / spec.serviceTime) * serviceSpeedMultiplier(state)));
  // Guests arrive in bunches and decide once, so a day sells under
  // half of the theoretical service slots.
  return Math.max(serviceCapacityFor(building), Math.round(serviceCapacityFor(building) * cycles * 0.45));
}

export function guestVerdict(state, guest, windKey, loadOf, limitOf) {
  const will = willingnessForGuest(guest, state, windKey);
  const open = builtPlots(state).filter((p) => !p.building.damaged);
  if (!open.length) return { ok: false, reason: 'queue', label: 'NO SERVICES OPEN', plotIndex: -1 };
  const favorite = MOODS[guest.mood].favorite;
  const favorites = open.filter((p) => p.building.type === favorite);
  const pool = !guest.flexible && favorites.length ? favorites : open;
  const sorted = [...pool].sort((a, b) => priceRatioFor(a.building) - priceRatioFor(b.building));
  let sawPricey = false;
  let sawStores = false;
  let priceyPlot = -1;
  for (const plot of sorted) {
    const b = plot.building;
    if (priceRatioFor(b) > will) { sawPricey = true; priceyPlot = plot.index; continue; }
    if (BUILDINGS[b.type].storesUse > state.stores) { sawStores = true; continue; }
    if (loadOf(plot) >= limitOf(plot)) continue;
    return { ok: true, plotIndex: plot.index };
  }
  if (sawPricey) {
    const plot = state.plots[priceyPlot];
    return { ok: false, reason: 'price', label: `TOO PRICEY $${plot.building.price}`, plotIndex: priceyPlot };
  }
  if (sawStores) return { ok: false, reason: 'stores', label: 'NO STORES', plotIndex: sorted[0].index };
  return { ok: false, reason: 'queue', label: 'QUEUE TOO LONG', plotIndex: sorted[0].index };
}

export function payGuest(state, building) {
  const amount = payoutFor(building);
  state.cash += amount;
  state.today.revenue += amount;
  state.today.served += 1;
  state.totals.served += 1;
  state.totals.revenue += amount;
  building.servedToday += 1;
  building.earnedToday += amount;
  building.servedTotal += 1;
  building.earnedTotal += amount;
  return amount;
}

export function recordTurnaway(state, building, reason) {
  state.today.turnaways += 1;
  state.totals.turnaways += 1;
  if (reason === 'price') { state.today.priceTurnaways += 1; state.totals.priceTurnaways += 1; }
  if (reason === 'queue') { state.today.queueTurnaways += 1; state.totals.queueTurnaways += 1; }
  if (reason === 'stores') { state.today.stockouts += 1; state.totals.stockouts += 1; }
  if (building) building.turnawaysToday += 1;
}

export function spawnTravelers(state, count, rand, ship) {
  const windKey = windKeyForDay(state, state.day);
  const festival = state.day === 7 || state.day === 21;
  for (let i = 0; i < count; i++) {
    state.travelers.push({
      x: 118 + rand() * 70, y: 152 + rand() * 22, px: 118, py: 152,
      mood: moodForGuest(windKey, rand, festival),
      baseWill: 0.82 + rand() * 0.88,
      waiting: ship.waiting, flexible: rand() < 0.25,
      status: 'walk', plotIndex: -1, decided: false, waitT: 0, retries: 0,
      plazaX: 190 + rand() * 90, plazaY: 196 + rand() * 30,
      speed: 62 + rand() * 34, bob: rand() * Math.PI * 2,
    });
  }
}

export function queueSpot(plotIndex, slot) {
  const c = plotCenter(plotIndex);
  return { x: c.x - 36 + (slot % 4) * 22, y: c.y + 34 + Math.floor(slot / 4) * 15 };
}

function moveToward(t, x, y, dt) {
  t.px = t.x; t.py = t.y;
  const dx = x - t.x;
  const dy = y - t.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return true;
  const step = Math.min(dist, t.speed * dt);
  t.x += (dx / dist) * step;
  t.y += (dy / dist) * step;
  return dist - step < 3;
}

export function addFloater(state, plotIndex, text, kind) {
  const c = plotCenter(plotIndex >= 0 ? plotIndex : 8);
  state.floaters.push({ x: c.x, y: c.y - 52, text, kind, t: 0 });
}

export function stepTravelers(state, dt) {
  const windKey = windKeyForDay(state, state.day);
  const speedMult = serviceSpeedMultiplier(state);
  for (const plot of builtPlots(state)) {
    const b = plot.building;
    if (b.damaged) continue;
    for (let i = b.serving.length - 1; i >= 0; i--) {
      const job = b.serving[i];
      job.tLeft -= dt;
      if (job.tLeft <= 0) {
        b.serving.splice(i, 1);
        const amount = payGuest(state, b);
        const c = plotCenter(plot.index);
        state.coins.push({ x: c.x, y: c.y - 26, t: 0, dur: 0.95, amount });
        state.soundQueue.push('coin');
        job.traveler.status = 'leave';
        job.traveler.plotIndex = -1;
      }
    }
    while (b.serving.length < serviceCapacityFor(b) && b.queue.length) {
      const traveler = b.queue[0];
      const spec = BUILDINGS[b.type];
      if (spec.storesUse > state.stores) {
        b.queue.shift();
        recordTurnaway(state, b, 'stores');
        addFloater(state, plot.index, 'NO STORES', 'bad');
        traveler.status = 'leave';
        continue;
      }
      b.queue.shift();
      state.stores -= spec.storesUse;
      traveler.status = 'serve';
      const tTotal = spec.serviceTime / speedMult;
      b.serving.push({ traveler, tLeft: tTotal, tTotal });
    }
  }
  for (const t of state.travelers) {
    t.bob += dt * 6;
    if (t.status === 'walk' && !t.decided) {
      moveToward(t, t.plazaX, t.plazaY, dt);
      t.waitT += dt;
      if (t.waitT >= 1.2) {
        const verdict = guestVerdict(state, t, windKey,
          (p) => p.building.serving.length + p.building.queue.length,
          (p) => serviceCapacityFor(p.building) + QUEUE_MAX);
        if (verdict.ok) {
          t.decided = true;
          t.plotIndex = verdict.plotIndex;
        } else if (verdict.reason === 'queue' && t.retries < 5) {
          // Patient guests linger on the plaza and try again as
          // service slots free up, instead of vanishing at spawn.
          t.retries += 1;
          t.waitT = 0;
        } else {
          t.decided = true;
          const plot = verdict.plotIndex >= 0 ? state.plots[verdict.plotIndex] : null;
          recordTurnaway(state, plot ? plot.building : null, verdict.reason);
          addFloater(state, verdict.plotIndex, verdict.label, verdict.reason === 'price' ? 'price' : 'bad');
          state.soundQueue.push('turnaway');
          t.status = 'leave';
        }
      }
    }
    if (t.status === 'walk' && t.plotIndex >= 0) {
      const b = state.plots[t.plotIndex].building;
      const target = queueSpot(t.plotIndex, b.queue.length + b.serving.length);
      if (moveToward(t, target.x, target.y, dt)) {
        t.status = 'queue';
        b.queue.push(t);
      }
    } else if (t.status === 'queue') {
      const b = state.plots[t.plotIndex].building;
      const slot = b.serving.length + Math.max(0, b.queue.indexOf(t));
      const target = queueSpot(t.plotIndex, slot);
      moveToward(t, target.x, target.y, dt);
    } else if (t.status === 'serve') {
      const c = plotCenter(t.plotIndex);
      moveToward(t, c.x, c.y + 8, dt);
    } else if (t.status === 'leave') {
      if (moveToward(t, 108, 160, dt)) t.status = 'gone';
    }
  }
  state.travelers = state.travelers.filter((t) => t.status !== 'gone');
  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < 2.6);
}
