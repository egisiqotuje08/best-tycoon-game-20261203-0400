// buildings.js — the 24-plot island: build, upgrade, repair,
// upkeep, stores production, and net worth.

import { BUILDINGS, REPAIR_COST, SALVAGE_RATE, capacityFor, upgradeCostFor } from './config.js';

export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const PLOT_W = 118;
export const PLOT_H = 96;
export const PLOT_GAP = 10;
export const GRID_X = 36;
export const GRID_Y = 160;

export function emptyPlots() {
  const plots = [];
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) plots.push({ index: i, building: null });
  return plots;
}

export function plotXY(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return { x: GRID_X + col * (PLOT_W + PLOT_GAP), y: GRID_Y + row * (PLOT_H + PLOT_GAP), col, row };
}

export function plotCenter(index) {
  const p = plotXY(index);
  return { x: p.x + PLOT_W / 2, y: p.y + PLOT_H / 2 };
}

export function plotAtPoint(x, y) {
  const col = Math.floor((x - GRID_X) / (PLOT_W + PLOT_GAP));
  const row = Math.floor((y - GRID_Y) / (PLOT_H + PLOT_GAP));
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return -1;
  const p = plotXY(row * GRID_COLS + col);
  if (x > p.x + PLOT_W || y > p.y + PLOT_H) return -1;
  return row * GRID_COLS + col;
}

export function makeBuilding(type) {
  const spec = BUILDINGS[type];
  return {
    type, level: 1, price: spec.basePrice, invested: spec.cost,
    damaged: false, damagedDay: -1, queue: [], serving: [],
    servedToday: 0, earnedToday: 0, turnawaysToday: 0,
    servedTotal: 0, earnedTotal: 0,
  };
}

export function buildOnPlot(state, plotIndex, type) {
  const plot = state.plots[plotIndex];
  const spec = BUILDINGS[type];
  if (!plot || plot.building || state.cash < spec.cost) return false;
  state.cash -= spec.cost;
  plot.building = makeBuilding(type);
  return true;
}

export function upgradeBuilding(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.building || plot.building.level >= 3) return false;
  const cost = upgradeCostFor(BUILDINGS[plot.building.type], plot.building.level + 1);
  if (state.cash < cost) return false;
  state.cash -= cost;
  plot.building.level += 1;
  plot.building.invested += cost;
  return true;
}

export function repairBuilding(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.building || !plot.building.damaged) return 'none';
  if (state.crew.mechanic > 0) {
    plot.building.damaged = false;
    plot.building.damagedDay = -1;
    return 'repaired-free';
  }
  if (state.day <= plot.building.damagedDay) return 'delayed';
  if (state.cash < REPAIR_COST) return 'no-cash';
  state.cash -= REPAIR_COST;
  state.today.repairs += REPAIR_COST;
  state.totals.repairCost += REPAIR_COST;
  plot.building.damaged = false;
  plot.building.damagedDay = -1;
  return 'repaired';
}

export function builtPlots(state) {
  return state.plots.filter((p) => p.building);
}

export function serviceCapacityFor(building) {
  return capacityFor(BUILDINGS[building.type], building.level);
}

export function dailyUpkeep(state) {
  return builtPlots(state).reduce((sum, p) => sum + BUILDINGS[p.building.type].upkeep, 0);
}

export function storesMadeToday(state, day) {
  const cranes = builtPlots(state).filter((p) => p.building.type === 'crane' && !p.building.damaged).length;
  const towers = builtPlots(state).filter((p) => p.building.type === 'dock' && !p.building.damaged).length;
  // Cranes are the stores engine; dock towers also unload a little
  // cargo, so a dock-heavy port can limp along without a crane.
  let made = cranes * BUILDINGS.crane.storesMake + towers * 4;
  if (day === 18 || day === 19) made = Math.floor(made / 2);
  return made;
}

export function netWorth(state) {
  const salvage = builtPlots(state).reduce((sum, p) => sum + p.building.invested * SALVAGE_RATE, 0);
  return Math.round(state.cash + salvage);
}

export function firstEmptyPlot(state) {
  const plot = state.plots.find((p) => !p.building);
  return plot ? plot.index : -1;
}
