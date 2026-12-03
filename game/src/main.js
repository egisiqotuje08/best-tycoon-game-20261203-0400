// main.js — boot, the fixed-step day loop, mouse and keyboard
// input, screen dispatch, and screenshot staging via ?shot=.

import { BUILD_ORDER, DAY_SECONDS, SEASON_DAYS } from './config.js';
import { buildOnPlot, plotAtPoint, repairBuilding, upgradeBuilding } from './buildings.js';
import { fireCrew, hireCrew } from './crew.js';
import { createSeason, settleDayLedger, stormRepairCompare } from './economy.js';
import { applyStormDamage, eventForDay } from './events.js';
import { drainSounds, ensureAudio, playSound } from './audio.js';
import { drawAirships, drawCoins, drawFloaters, drawIsland, drawBuildablePlotGrid, drawPriceChips, drawRisingBalloon, drawSky, drawStormOverlay, drawTravelers, stepCoins } from './render.js';
import { drawBottomBar, drawBuildCostPanel, drawDayProgress, drawEventBanner, drawLedgerRail, drawSelectedPanel, drawMoneyDayStoresStrip } from './hud.js';
import { drawProfitScreen, drawStaffCustomerView, drawTitleScreen } from './screens.js';
import { spawnTravelers, stepTravelers } from './travelers.js';
import { arrivalsForDay, seededRandom, windKeyForDay } from './wind.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot');
let state = createSeason(seed);
let rand = seededRandom(seed * 104729 + 7);
let shotFrames = 0;

export function startDay(s) {
  s.arrivals = arrivalsForDay(s, s.day, rand);
  s.debris = false;
  if (windKeyForDay(s, s.day) === 'STORM') {
    const hit = applyStormDamage(s, rand);
    if (hit.damagedPlot >= 0) {
      s.message = 'Storm damage! Repair it tomorrow — or hire a Mechanic.';
      s.soundQueue.push('storm');
    } else if (hit.prevented) {
      s.message = 'Storm passed: your Mechanic prevented all damage.';
    }
  }
  const ev = eventForDay(s.day);
  if (ev) s.message = ev.text;
  s.ships = s.arrivals.manifest.map((m, i) => ({
    x: i % 2 ? 492 : 222, y: i % 2 ? 140 : 146,
    waiting: m.waiting, arriving: !m.waiting, guests: m.guests, launched: false, launchAt: i * 4,
  }));
  s.shipsLaunched = 0;
  s.dayClock = 0;
  s.soundQueue.push('bell');
}

export function newSeason(s) {
  const fresh = createSeason(s.seed + 1);
  fresh.screen = 'game';
  state = fresh;
  rand = seededRandom(state.seed * 104729 + 7);
  startDay(state);
  window.__gameState = state;
}

export function stepGame(s, dt) {
  s.time += dt;
  const step = dt * s.speed;
  s.dayClock += step;
  for (const ship of s.ships) {
    if (!ship.launched && s.dayClock >= ship.launchAt) {
      ship.launched = true;
      spawnTravelers(s, ship.guests, rand, ship);
    }
    if (ship.launched && s.dayClock > ship.launchAt + 3.5) ship.arriving = false;
  }
  s.balloonT = ((s.balloonT ?? 0) + step / 9) % 1;
  stepTravelers(s, step);
  stepCoins(s, step);
  drainSounds(s);
  if (s.dayClock >= DAY_SECONDS) {
    settleDayLedger(s);
    s.day += 1;
    if (s.day > SEASON_DAYS) {
      s.day = SEASON_DAYS;
      s.stormCompare = stormRepairCompare(s.seed);
      s.screen = 'profit';
    } else {
      startDay(s);
    }
  }
}

export function render(s) {
  s.uiButtons = [];
  if (s.screen === 'title') { drawTitleScreen(ctx, s); return; }
  if (s.screen === 'staff') { drawStaffCustomerView(ctx, s); return; }
  if (s.screen === 'profit') { drawProfitScreen(ctx, s); return; }
  drawSky(ctx, s);
  drawIsland(ctx, s);
  drawBuildablePlotGrid(ctx, s);
  drawRisingBalloon(ctx, s);
  drawTravelers(ctx, s);
  drawPriceChips(ctx, s);
  drawCoins(ctx, s);
  drawFloaters(ctx, s);
  drawStormOverlay(ctx, s);
  drawMoneyDayStoresStrip(ctx, s);
  drawEventBanner(ctx, s);
  drawDayProgress(ctx, s);
  drawAirships(ctx, s);
  drawBuildCostPanel(ctx, s);
  drawSelectedPanel(ctx, s);
  drawLedgerRail(ctx, s);
  drawBottomBar(ctx, s);
}

function handleButton(id) {
  ensureAudio();
  playSound('click');
  if (id.startsWith('card:')) { state.selectedCard = id.slice(5); return; }
  if (id.startsWith('hire:')) { hireCrew(state, id.slice(5)); return; }
  if (id.startsWith('fire:')) { fireCrew(state, id.slice(5)); return; }
  if (id === 'price-minus' || id === 'price-plus') {
    const plot = state.plots[state.selectedPlot];
    if (plot && plot.building) plot.building.price = Math.max(5, plot.building.price + (id === 'price-plus' ? 5 : -5));
    return;
  }
  if (id === 'upgrade') {
    if (upgradeBuilding(state, state.selectedPlot)) { playSound('build'); state.message = 'Upgraded: +2 capacity, higher payouts.'; }
    else state.message = 'Upgrade needs more cash.';
    return;
  }
  if (id === 'repair') {
    const result = repairBuilding(state, state.selectedPlot);
    state.message = result === 'repaired-free' ? 'Mechanic repaired it free.' : result === 'repaired' ? 'Repaired for $220.' : result === 'delayed' ? 'No Mechanic: repair waits until tomorrow.' : 'Repair needs $220 cash.';
    return;
  }
  if (id === 'new-season' || id === 'play-again') { newSeason(state); return; }
  if (id === 'how-to-play') { state.showHelp = true; return; }
  if (id === 'close-help') { state.showHelp = false; return; }
  if (id === 'back-to-game') { state.screen = 'game'; }
}

function handlePlotClick(x, y) {
  const index = plotAtPoint(x, y);
  if (index < 0) return;
  state.cursorPlot = index;
  const plot = state.plots[index];
  if (plot.building) {
    state.selectedPlot = index;
    playSound('click');
    return;
  }
  if (buildOnPlot(state, index, state.selectedCard)) {
    state.selectedPlot = index;
    playSound('build');
    state.message = 'Built! Click it to set the price.';
  } else {
    state.message = 'Not enough cash for that card.';
  }
}

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (1280 / rect.width);
  const y = (event.clientY - rect.top) * (800 / rect.height);
  for (let i = state.uiButtons.length - 1; i >= 0; i--) {
    const b = state.uiButtons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { handleButton(b.id); return; }
  }
  if (state.screen === 'game') handlePlotClick(x, y);
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key >= '1' && key <= '6') state.selectedCard = BUILD_ORDER[Number(key) - 1];
  else if (key === 'ArrowLeft') state.cursorPlot = Math.max(0, state.cursorPlot - 1);
  else if (key === 'ArrowRight') state.cursorPlot = Math.min(23, state.cursorPlot + 1);
  else if (key === 'ArrowUp') state.cursorPlot = Math.max(0, state.cursorPlot - 6);
  else if (key === 'ArrowDown') state.cursorPlot = Math.min(23, state.cursorPlot + 6);
  else if (key === 'Enter' && state.screen === 'game') {
    const rect = canvas.getBoundingClientRect();
    void rect;
    const plot = state.plots[state.cursorPlot];
    if (plot.building) state.selectedPlot = state.cursorPlot;
    else if (buildOnPlot(state, state.cursorPlot, state.selectedCard)) { state.selectedPlot = state.cursorPlot; playSound('build'); }
  } else if ((key === '+' || key === '=') && state.selectedPlot >= 0) {
    const b = state.plots[state.selectedPlot].building;
    if (b) b.price += 5;
  } else if (key === '-' && state.selectedPlot >= 0) {
    const b = state.plots[state.selectedPlot].building;
    if (b) b.price = Math.max(5, b.price - 5);
  } else if (key === ' ') { state.paused = !state.paused; event.preventDefault(); }
  else if (key === 'f' || key === 'F') state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 4 : 1;
  else if (key === 's' || key === 'S') state.screen = state.screen === 'staff' ? 'game' : 'staff';
  else if (key === 'Escape') { state.showHelp = false; if (state.screen === 'staff') state.screen = 'game'; }
});

if (shot) {
  stageShot(state, shot);
} else {
  startDay(state);
}
window.__gameState = state;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.screen === 'game' && !state.paused && !state.frozen) stepGame(state, dt);
  else if (!state.frozen) { state.time += dt; drainSounds(state); }
  render(state);
  if (shot) {
    shotFrames += 1;
    if (shotFrames >= 2) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
