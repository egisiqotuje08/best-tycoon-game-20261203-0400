// shots.js — deterministic screenshot staging. Cover freezes the
// causal chain in one frame: a ship mid-arrival on its cloud wake,
// guests mid-step and queueing, service rings mid-payout, a rising
// tour balloon, wind streaks, TOO PRICEY turnaway, coins arcing to
// CASH, and the ledger. Staff staging is a storm day with a damaged
// crane. Profit staging runs a real 30-day season through the
// game's own modules, so every number on screen is earned.

import { buildOnPlot, upgradeBuilding } from './buildings.js';
import { runSeason, stormRepairCompare } from './economy.js';
import { queueSpot } from './travelers.js';
import { seededRandom } from './wind.js';

function place(state, index, type, price, levels = 1) {
  state.cash += 100000;
  buildOnPlot(state, index, type);
  for (let i = 1; i < levels; i++) upgradeBuilding(state, index);
  state.cash -= 100000;
  const b = state.plots[index].building;
  if (price) b.price = price;
  return b;
}

function guest(state, x, y, mood, status, plotIndex, extra = {}) {
  const t = {
    x, y, px: x - 14, py: y + 4, mood, baseWill: 1.3, waiting: false,
    flexible: false, status, plotIndex, decided: true, speed: 70, bob: x * 0.05, ...extra,
  };
  state.travelers.push(t);
  return t;
}

export function stageCover(state) {
  state.day = 12;
  state.forecast[11] = 'TRADEWIND';
  state.forecast[12] = 'CALM';
  state.forecast[13] = 'STORM';
  state.crew = { dockhand: 1, host: 2, mechanic: 1 };
  state.stores = 38;
  state.rating = 4.2;
  place(state, 0, 'dock', 28);
  place(state, 1, 'crane', 20);
  const inn = place(state, 2, 'inn', 95, 2);
  place(state, 3, 'balloon', 40);
  place(state, 4, 'observatory', 62);
  place(state, 5, 'market', 24);
  place(state, 6, 'inn', 88, 2);
  place(state, 7, 'market', 24);
  place(state, 9, 'dock', 28);
  place(state, 10, 'crane', 20);
  place(state, 11, 'inn', 80);
  place(state, 12, 'balloon', 40, 2);
  place(state, 14, 'observatory', 62, 2);
  place(state, 16, 'market', 24, 2);
  place(state, 19, 'market', 24);
  place(state, 21, 'balloon', 40);
  place(state, 23, 'dock', 28);
  state.cash = 4860;
  inn.servedToday = 9;
  inn.earnedToday = 855;
  inn.turnawaysToday = 3;
  state.today = { served: 14, revenue: 612, turnaways: 4, priceTurnaways: 3, queueTurnaways: 1, stockouts: 0, repairs: 0 };
  state.totals = { served: 231, revenue: 9840, turnaways: 38, priceTurnaways: 21, queueTurnaways: 12, stockouts: 5, repairCost: 440, stormHits: 2 };
  const profits = [180, 240, 310, 260, 420, 390, 510, 470, 540, 590, 625];
  let nw = 2600;
  state.ledger = profits.map((profit, i) => {
    nw += profit + 320;
    return {
      day: i + 1, wind: i % 3 === 0 ? 'CALM' : 'TRADEWIND', revenue: profit + 210,
      upkeep: 128, wages: 82, repairs: i === 8 ? 220 : 0, royal: 0, profit,
      served: 16 + i, turnaways: 9 - Math.min(4, i), priceTurnaways: 4,
      queueTurnaways: 3, stockouts: 0, ratingAfter: 3.2 + i * 0.09,
      netWorthAfter: nw, storesAfter: 30 + i,
    };
  });
  for (let i = 0; i < 5; i++) {
    const spot = queueSpot(2, i + 2);
    const t = guest(state, spot.x, spot.y, i % 2 ? 'TIRED' : 'RICH', 'queue', 2);
    inn.queue.push(t);
  }
  const serveA = guest(state, 336, 214, 'RICH', 'serve', 2);
  inn.serving.push({ traveler: serveA, tLeft: 1.6, tTotal: 5 });
  const serveB = guest(state, 362, 218, 'TIRED', 'serve', 2);
  inn.serving.push({ traveler: serveB, tLeft: 3.8, tTotal: 5 });
  const market = state.plots[5].building;
  const serveC = guest(state, 728, 214, 'HUNGRY', 'serve', 5);
  market.serving.push({ traveler: serveC, tLeft: 0.9, tTotal: 2.2 });
  guest(state, 210, 196, 'RICH', 'walk', 2, { route: true });
  guest(state, 262, 210, 'CURIOUS', 'walk', 2, { route: true });
  guest(state, 316, 222, 'TIRED', 'walk', 2, { route: true });
  guest(state, 286, 238, 'RICH', 'leave', -1, { px: 300, py: 234 });
  guest(state, 640, 240, 'HUNGRY', 'walk', 5, { route: true });
  guest(state, 560, 340, 'RUSHED', 'walk', 12);
  guest(state, 700, 370, 'CURIOUS', 'queue', 14);
  guest(state, 250, 360, 'HUNGRY', 'queue', 7);
  guest(state, 470, 450, 'TIRED', 'walk', 11);
  guest(state, 150, 470, 'RUSHED', 'walk', 12, { route: true });
  state.ships = [
    { x: 250, y: 150, waiting: false, arriving: true, guests: 5, launched: true },
    { x: 492, y: 150, waiting: true, guests: 4, launched: true },
  ];
  state.balloonT = 0.45;
  state.coins = [
    { x: 351, y: 182, t: 0.3, dur: 0.95, amount: 95 },
    { x: 735, y: 182, t: 0.52, dur: 0.95, amount: 24 },
    { x: 479, y: 182, t: 0.66, dur: 0.95, amount: 40 },
    { x: 607, y: 182, t: 0.16, dur: 0.95, amount: 62 },
  ];
  state.floaters = [
    { x: 408, y: 208, text: 'TOO PRICEY $95', kind: 'price', t: 0.2 },
    { x: 735, y: 156, text: '+$24', kind: 'gain', t: 0.6 },
    { x: 282, y: 192, text: '+$95 PAID', kind: 'gain', t: 0.35 },
    { x: 528, y: 252, text: '+$40', kind: 'gain', t: 0.5 },
  ];
  state.selectedPlot = 2;
  state.cursorPlot = 2;
  state.selectedCard = 'inn';
  state.dayClock = 9;
  state.screen = 'game';
  state.frozen = true;
  return state;
}

export function stageTitle(state) {
  place(state, 1, 'crane', 18);
  place(state, 2, 'inn', 70);
  place(state, 3, 'balloon', 35);
  place(state, 8, 'dock', 25);
  place(state, 10, 'observatory', 55);
  place(state, 15, 'market', 22);
  state.cash = 2200;
  state.ships = [{ x: 222, y: 146, waiting: false, arriving: true, guests: 4, launched: true }];
  state.balloonT = 0.5;
  guest(state, 210, 220, 'RICH', 'walk', 2, { route: true });
  guest(state, 640, 260, 'CURIOUS', 'walk', 10);
  guest(state, 470, 460, 'HUNGRY', 'walk', 15);
  state.coins = [{ x: 351, y: 182, t: 0.4, dur: 0.95, amount: 70 }];
  state.screen = 'title';
  state.frozen = true;
  return state;
}

export function stageStaff(state) {
  stageCover(state);
  state.day = 14;
  state.forecast[13] = 'STORM';
  state.forecast[14] = 'CALM';
  state.forecast[15] = 'TRADEWIND';
  const crane = state.plots[10].building;
  crane.damaged = true;
  crane.damagedDay = 14;
  crane.serving = [];
  const stormMoods = ['RUSHED', 'RUSHED', 'CURIOUS', 'RICH', 'RUSHED'];
  state.travelers.slice(0, 5).forEach((t, i) => { t.mood = stormMoods[i]; });
  state.today = { served: 6, revenue: 288, turnaways: 2, priceTurnaways: 0, queueTurnaways: 2, stockouts: 0, repairs: 0 };
  state.message = 'Storm damage! Your Mechanic is repairing it free.';
  state.screen = 'staff';
  state.frozen = true;
  return state;
}

export function stageProfit(state) {
  const result = runSeason(state.seed, { name: 'good', policy: 'adaptive' });
  const sim = result.state;
  state.plots = sim.plots;
  state.ledger = sim.ledger;
  state.cash = sim.cash;
  state.rating = sim.rating;
  state.stores = sim.stores;
  state.crew = sim.crew;
  state.totals = sim.totals;
  state.day = 30;
  state.stormCompare = stormRepairCompare(state.seed);
  state.screen = 'profit';
  state.frozen = true;
  return state;
}

export function stageShot(state, name) {
  const rand = seededRandom(state.seed);
  void rand;
  if (name === 'cover') return stageCover(state);
  if (name === 'title') return stageTitle(state);
  if (name === 'staff') return stageStaff(state);
  if (name === 'profit') return stageProfit(state);
  return state;
}
