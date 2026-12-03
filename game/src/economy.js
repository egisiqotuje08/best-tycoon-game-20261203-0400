// economy.js — season state, the nightly ledger, rating movement,
// worst-stretch analysis, and headless season runs that share the
// live game's guest math (used by the profit screen and tuning sims).

import { BUILDINGS, SEASON_DAYS, START_CASH, START_RATING, START_STORES, STORES_CAP, money } from './config.js';
import { buildOnPlot, dailyUpkeep, emptyPlots, firstEmptyPlot, netWorth, storesMadeToday, upgradeBuilding } from './buildings.js';
import { dailyWages, emptyCrew, hireCrew, hostRatingBonus } from './crew.js';
import { applyStormDamage, settleRoyalVisit } from './events.js';
import { arrivalsForDay, forecastForSeason, seededRandom, windKeyForDay } from './wind.js';
import { dailyThroughput, guestVerdict, moodForGuest, payGuest, recordTurnaway } from './travelers.js';

export function freshToday() {
  return { served: 0, revenue: 0, turnaways: 0, priceTurnaways: 0, queueTurnaways: 0, stockouts: 0, repairs: 0 };
}

export function createSeason(seed) {
  return {
    seed, forecast: forecastForSeason(seed), day: 1,
    cash: START_CASH, rating: START_RATING, stores: START_STORES,
    plots: emptyPlots(), crew: emptyCrew(), ledger: [], today: freshToday(),
    totals: { served: 0, revenue: 0, turnaways: 0, priceTurnaways: 0, queueTurnaways: 0, stockouts: 0, repairCost: 0, stormHits: 0 },
    travelers: [], floaters: [], coins: [], ships: [], soundQueue: [], uiButtons: [],
    debris: false, dayClock: 0, shipsLaunched: 0, arrivals: null,
    screen: 'title', speed: 1, paused: false, frozen: false, time: 0,
    balloonT: 0.2, windPhase: 0,
    selectedCard: 'inn', selectedPlot: -1, cursorPlot: 7, showHelp: false,
    message: '', stormCompare: null, lastPayout: 0,
  };
}

export function settleDayLedger(state) {
  const windKey = windKeyForDay(state, state.day);
  const upkeep = dailyUpkeep(state);
  const wages = dailyWages(state);
  const repairs = state.today.repairs;
  state.stores = Math.min(STORES_CAP, state.stores + storesMadeToday(state, state.day));
  const royal = settleRoyalVisit(state);
  state.cash -= upkeep + wages;
  const profit = state.today.revenue - upkeep - wages - repairs + royal;
  const decided = state.today.served + state.today.turnaways;
  const ratio = decided ? state.today.served / decided : 0.7;
  let delta = (ratio - 0.7) * 0.22 + hostRatingBonus(state);
  if (state.today.stockouts > 4) delta -= 0.06;
  state.rating = Math.max(1, Math.min(5, state.rating + delta));
  const entry = {
    day: state.day, wind: windKey, revenue: state.today.revenue, upkeep, wages,
    repairs, royal, profit, served: state.today.served, turnaways: state.today.turnaways,
    priceTurnaways: state.today.priceTurnaways, queueTurnaways: state.today.queueTurnaways,
    stockouts: state.today.stockouts,
    ratingAfter: Math.round(state.rating * 100) / 100,
    netWorthAfter: netWorth(state), storesAfter: state.stores,
  };
  state.ledger.push(entry);
  state.today = freshToday();
  for (const p of state.plots) {
    if (!p.building) continue;
    p.building.servedToday = 0;
    p.building.earnedToday = 0;
    p.building.turnawaysToday = 0;
    p.building.queue = [];
    p.building.serving = [];
  }
  state.travelers = [];
  state.ships = [];
  state.shipsLaunched = 0;
  state.dayClock = 0;
  return entry;
}

export function autoRepairDamaged(state) {
  for (const plot of state.plots) {
    const b = plot.building;
    if (!b || !b.damaged || b.damagedDay >= state.day) continue;
    if (state.crew.mechanic === 0) {
      state.cash -= 220;
      state.today.repairs += 220;
      state.totals.repairCost += 220;
    }
    b.damaged = false;
    b.damagedDay = -1;
  }
}

export function simulateDay(state, rand) {
  const windKey = windKeyForDay(state, state.day);
  const arrivals = arrivalsForDay(state, state.day, rand);
  state.debris = false;
  autoRepairDamaged(state);
  if (windKey === 'STORM') applyStormDamage(state, rand);
  const assigned = new Map();
  const festival = state.day === 7 || state.day === 21;
  for (const ship of arrivals.manifest) {
    for (let g = 0; g < ship.guests; g++) {
      const guest = {
        mood: moodForGuest(windKey, rand, festival),
        baseWill: 0.82 + rand() * 0.88,
        waiting: ship.waiting, flexible: rand() < 0.25,
      };
      const verdict = guestVerdict(state, guest, windKey,
        (p) => assigned.get(p.index) || 0,
        (p) => dailyThroughput(p.building, state));
      if (verdict.ok) {
        const plot = state.plots[verdict.plotIndex];
        assigned.set(plot.index, (assigned.get(plot.index) || 0) + 1);
        state.stores -= BUILDINGS[plot.building.type].storesUse;
        payGuest(state, plot.building);
      } else {
        const plot = verdict.plotIndex >= 0 ? state.plots[verdict.plotIndex] : null;
        recordTurnaway(state, plot ? plot.building : null, verdict.reason);
      }
    }
  }
  return settleDayLedger(state);
}

export function setPricesForPolicy(state, policy) {
  const windKey = windKeyForDay(state, state.day);
  for (const plot of state.plots) {
    if (!plot.building) continue;
    const spec = BUILDINGS[plot.building.type];
    let mult = 1;
    if (policy === 'greedy') mult = 1.6;
    if (policy === 'adaptive') {
      if (windKey === 'TRADEWIND') mult = plot.building.type === 'inn' ? 1.35 : plot.building.type === 'observatory' ? 1.28 : 1.15;
      else if (windKey === 'CALM') mult = plot.building.type === 'inn' || plot.building.type === 'market' ? 0.8 : plot.building.type === 'observatory' ? 0.88 : 0.95;
      else if (windKey === 'STORM') mult = plot.building.type === 'balloon' ? 1.35 : plot.building.type === 'dock' ? 1.25 : 1.05;
      if (state.day <= 8) mult *= 0.95;
    }
    plot.building.price = Math.max(5, Math.round(spec.basePrice * mult));
  }
}

export function applyPlanDay(state, plan) {
  const build = (type) => {
    const idx = firstEmptyPlot(state);
    if (idx >= 0) buildOnPlot(state, idx, type);
  };
  const upgradeFirst = (type) => {
    const plot = state.plots.find((p) => p.building && p.building.type === type && p.building.level < 3);
    if (plot) upgradeBuilding(state, plot.index);
  };
  if (plan.name === 'naive') {
    if (state.day === 1) { build('market'); build('balloon'); }
    if (state.day === 3) build('market');
    if (state.day === 6) build('balloon');
    return;
  }
  const d = state.day;
  if (d === 1) { if (!plan.noCrane) build('crane'); build('market'); }
  if (d === 2) { build('dock'); hireCrew(state, 'dockhand'); }
  if (d === 3) build('inn');
  if (d === 4) build('balloon');
  if (d === 5) { build('observatory'); if (!plan.noHost) hireCrew(state, 'host'); }
  if (d === 6) { build('market'); if (!plan.noCrane) build('crane'); }
  if (d === 8) { if (!plan.noMechanic) hireCrew(state, 'mechanic'); build('inn'); }
  if (d === 10) { upgradeFirst('inn'); hireCrew(state, 'dockhand'); }
  if (d === 12) { build('dock'); upgradeFirst('observatory'); }
  if (d === 14) { upgradeFirst('inn'); if (!plan.noHost) hireCrew(state, 'host'); }
  if (d === 16) { upgradeFirst('market'); upgradeFirst('balloon'); }
  if (d === 18) { build('inn'); upgradeFirst('dock'); }
  if (d === 21) { upgradeFirst('inn'); upgradeFirst('observatory'); }
  if (d === 24) { build('market'); upgradeFirst('crane'); }
}

export function runSeason(seed, plan) {
  const state = createSeason(seed);
  state.screen = 'game';
  const rand = seededRandom(seed * 104729 + 7);
  for (let day = 1; day <= SEASON_DAYS; day++) {
    state.day = day;
    applyPlanDay(state, plan);
    setPricesForPolicy(state, plan.policy);
    simulateDay(state, rand);
  }
  const nw = netWorth(state);
  return { state, netWorth: nw, rating: state.rating, won: nw >= 11500 && state.rating >= 4.0 };
}

export function stormRepairCompare(seed) {
  const withMech = runSeason(seed, { name: 'good', policy: 'adaptive' });
  const without = runSeason(seed, { name: 'good', policy: 'adaptive', noMechanic: true });
  return {
    withMechanic: withMech.state.totals.repairCost,
    withoutMechanic: without.state.totals.repairCost,
    withHits: withMech.state.totals.stormHits,
    withoutHits: without.state.totals.stormHits,
  };
}

export function worstProfitStretch(ledger) {
  if (ledger.length < 3) return null;
  let worst = null;
  for (let i = 0; i + 2 < ledger.length; i++) {
    const slice = ledger.slice(i, i + 3);
    const total = slice.reduce((s, e) => s + e.profit, 0);
    if (!worst || total < worst.total) {
      worst = {
        fromDay: slice[0].day, toDay: slice[2].day, total,
        priceTurnaways: slice.reduce((s, e) => s + e.priceTurnaways, 0),
        queueTurnaways: slice.reduce((s, e) => s + e.queueTurnaways, 0),
        stockouts: slice.reduce((s, e) => s + e.stockouts, 0),
        repairs: slice.reduce((s, e) => s + e.repairs, 0),
      };
    }
  }
  return worst;
}

export function profitTotals(ledger) {
  return ledger.reduce((acc, e) => ({
    revenue: acc.revenue + e.revenue, upkeep: acc.upkeep + e.upkeep,
    wages: acc.wages + e.wages, repairs: acc.repairs + e.repairs,
    profit: acc.profit + e.profit, served: acc.served + e.served,
    turnaways: acc.turnaways + e.turnaways,
  }), { revenue: 0, upkeep: 0, wages: 0, repairs: 0, profit: 0, served: 0, turnaways: 0 });
}

export function avoidableLossNotes(state) {
  const notes = [];
  const worst = worstProfitStretch(state.ledger);
  if (worst) {
    notes.push(`Days ${worst.fromDay}–${worst.toDay}: ${money(worst.total)} — ${worst.priceTurnaways} priced out · ${worst.queueTurnaways} queue-full · ${worst.stockouts} no-stores · ${money(worst.repairs)} repairs`);
  }
  if (state.totals.priceTurnaways > state.totals.queueTurnaways && state.totals.priceTurnaways > 0) {
    notes.push(`${state.totals.priceTurnaways} guests priced out all season — match prices to the wind forecast.`);
  } else if (state.totals.queueTurnaways > 0) {
    notes.push(`${state.totals.queueTurnaways} guests lost to full queues — raise prices or add capacity.`);
  }
  if (state.totals.stockouts > 4) notes.push(`${state.totals.stockouts} stockouts — a Cargo Crane makes 20 stores a day.`);
  if (state.crew.mechanic === 0 && state.totals.repairCost > 0) {
    notes.push(`${money(state.totals.repairCost)} of storm repairs — a Mechanic ($30/day) prevents every hit.`);
  }
  if (!notes.length) notes.push('No avoidable losses: pricing, stores, and storm cover all held.');
  return notes;
}
