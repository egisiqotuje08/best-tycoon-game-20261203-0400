// hud.js — one clear strip (title, cash, day, stores, rating,
// forecast) plus the build cards, the selected-building price panel
// with its demand bar, the ledger rail, and the goal bar.

import { BUILDINGS, BUILD_ORDER, DAY_SECONDS, GOAL, money, pricePremiumFor, signedMoney, upgradeCostFor } from './config.js';
import { netWorth, serviceCapacityFor } from './buildings.js';
import { crewSummaryLine } from './crew.js';
import { bannerForDay } from './events.js';
import { chip, roundRect } from './render.js';
import { acceptShareFor } from './travelers.js';
import { forecastPills, windKeyForDay } from './wind.js';
import { WINDS } from './config.js';

export function addButton(state, id, x, y, w, h, label) {
  state.uiButtons.push({ id, x, y, w, h, label });
}

export function button(ctx, state, id, x, y, w, h, label, fontPx = 16) {
  ctx.fillStyle = '#2f4d73';
  roundRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.strokeStyle = '#9db4d0';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 7);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${fontPx}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + fontPx * 0.36);
  addButton(state, id, x, y, w, h, label);
}

export function drawTopStrip(ctx, state) {
  ctx.fillStyle = '#141e2e';
  ctx.fillRect(0, 0, 1280, 70);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 23px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CIRRUS REACH', 20, 30);
  ctx.fillStyle = '#9db4d0';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('SKYPORT TYCOON', 20, 52);
  stripStat(ctx, 238, 'CASH', money(state.cash), '#ffd94d', 42);
  stripStat(ctx, 452, 'DAY', `${state.day}/30`, '#ffffff', 36);
  stripStat(ctx, 578, 'STORES', `${state.stores}/60`, '#ffffff', 36);
  stripStat(ctx, 728, 'RATING', `★${state.rating.toFixed(1)}`, '#ffffff', 36);
  drawForecast(ctx, state);
}

function stripStat(ctx, x, label, value, color, px) {
  ctx.fillStyle = '#9db4d0';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, 22);
  ctx.fillStyle = color;
  ctx.font = `800 ${px}px system-ui, sans-serif`;
  ctx.fillText(value, x, 60);
}

export function drawForecast(ctx, state) {
  ctx.fillStyle = '#9db4d0';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FORECAST', 858, 20);
  forecastPills(state).forEach((pill, i) => {
    const x = 850 + i * 134;
    ctx.fillStyle = pill.today ? pill.wind.ribbon : 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, 26, 128, 34, 6);
    ctx.fill();
    ctx.fillStyle = pill.today ? '#141e2e' : '#ffffff';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${pill.today ? 'TODAY' : `D${pill.day}`} ${pill.wind.label}`, x + 64, 48);
  });
}

export function drawEventBanner(ctx, state) {
  const wind = WINDS[windKeyForDay(state, state.day)];
  ctx.fillStyle = wind.key === 'STORM' ? '#5a3a4a' : wind.key === 'TRADEWIND' ? '#7a5c1d' : '#2f5a52';
  ctx.fillRect(0, 70, 1280, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(bannerForDay(state), 640, 91);
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.paused ? '❚❚ PAUSED' : `▶ x${state.speed}`, 1264, 91);
}

export function drawDayProgress(ctx, state) {
  const k = Math.min(1, state.dayClock / DAY_SECONDS);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 100, 1280, 5);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(0, 100, 1280 * k, 5);
}

export function drawBuildPanel(ctx, state) {
  const x0 = 820;
  ctx.fillStyle = 'rgba(16,24,38,0.94)';
  roundRect(ctx, x0, 108, 436, 258, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BUILD · CONSTRUCTION COSTS', x0 + 14, 134);
  BUILD_ORDER.forEach((key, i) => {
    const spec = BUILDINGS[key];
    const x = x0 + 12 + (i % 2) * 210;
    const y = 144 + Math.floor(i / 2) * 64;
    const selected = state.selectedCard === key;
    const afford = state.cash >= spec.cost;
    ctx.fillStyle = selected ? '#2f4d73' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, x, y, 200, 56, 8);
    ctx.fill();
    if (selected) { ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2.5; roundRect(ctx, x, y, 200, 56, 8); ctx.stroke(); }
    ctx.fillStyle = spec.color;
    ctx.beginPath(); ctx.arc(x + 20, y + 28, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(spec.name, x + 40, y + 22);
    ctx.fillStyle = afford ? '#ffd94d' : '#8a97a8';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillText(money(spec.cost), x + 40, y + 47);
    ctx.fillStyle = '#9db4d0';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(`upkeep ${money(spec.upkeep)} · cap ${spec.capacity}`, x + 104, y + 47);
    addButton(state, `card:${key}`, x, y, 200, 56, spec.name);
  });
  const sel = BUILDINGS[state.selectedCard];
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${sel.name}: ${sel.blurb} · base price ${money(sel.basePrice)}`, x0 + 14, 356);
}

export function drawSelectedPanel(ctx, state) {
  const x0 = 820;
  const y0 = 374;
  ctx.fillStyle = 'rgba(16,24,38,0.94)';
  roundRect(ctx, x0, y0, 436, 164, 10);
  ctx.fill();
  const plot = state.plots[state.selectedPlot];
  ctx.textAlign = 'left';
  if (!plot || !plot.building) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText('No building selected', x0 + 14, y0 + 32);
    ctx.fillStyle = '#9db4d0';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('Click a building to set its price,', x0 + 14, y0 + 62);
    ctx.fillText('upgrade it, or repair storm damage.', x0 + 14, y0 + 86);
    ctx.fillText('Keys: 1–6 card · arrows plot · Enter build', x0 + 14, y0 + 118);
    ctx.fillText('+/- price · Space pause · F speed · S staff', x0 + 14, y0 + 142);
    return;
  }
  const b = plot.building;
  const spec = BUILDINGS[b.type];
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`${spec.name} Lv${b.level}`, x0 + 14, y0 + 30);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(money(b.price), x0 + 14, y0 + 72);
  ctx.fillStyle = '#9db4d0';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('PRICE', x0 + 16, y0 + 88);
  button(ctx, state, 'price-minus', x0 + 168, y0 + 38, 66, 38, '−$5', 17);
  button(ctx, state, 'price-plus', x0 + 242, y0 + 38, 66, 38, '+$5', 17);
  const share = acceptShareFor(state, b);
  ctx.fillStyle = '#9db4d0';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillText('GUESTS WHO ACCEPT', x0 + 168, y0 + 90);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x0 + 168, y0 + 96, 140, 13, 6);
  ctx.fill();
  ctx.fillStyle = share > 0.55 ? '#5cab63' : share > 0.3 ? '#ffc94d' : '#ff7a6b';
  roundRect(ctx, x0 + 168, y0 + 96, 140 * share, 13, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(`${Math.round(share * 100)}%`, x0 + 316, y0 + 108);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`Queue ${b.queue.length} · serving ${b.serving.length} · served today ${b.servedToday} · ${signedMoney(b.earnedToday)} · turnaways ${b.turnawaysToday}`, x0 + 14, y0 + 128);
  ctx.fillStyle = '#9db4d0';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(`Cap ${serviceCapacityFor(b)} · payout x${pricePremiumFor(b.level).toFixed(2)} · upkeep ${money(spec.upkeep)}/day`, x0 + 14, y0 + 148);
  if (b.damaged) {
    button(ctx, state, 'repair', x0 + 240, y0 + 132, 182, 28, 'REPAIR $220', 14);
  } else if (b.level < 3) {
    button(ctx, state, 'upgrade', x0 + 240, y0 + 132, 182, 28, `UPGRADE ${money(upgradeCostFor(spec, b.level + 1))}`, 14);
  } else {
    chip(ctx, x0 + 330, y0 + 146, 'MAX LEVEL', '#7a5510', 14);
  }
}

export function drawLedgerRail(ctx, state) {
  const x0 = 820;
  const y0 = 546;
  ctx.fillStyle = 'rgba(16,24,38,0.94)';
  roundRect(ctx, x0, y0, 436, 112, 10);
  ctx.fill();
  ctx.fillStyle = '#9db4d0';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LEDGER', x0 + 14, y0 + 24);
  const last = state.ledger[state.ledger.length - 1];
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px system-ui, sans-serif';
  if (last) {
    ctx.fillText(`Yesterday ${signedMoney(last.profit)}`, x0 + 14, y0 + 58);
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`Day ${last.day} · served ${last.served} · turnaways ${last.turnaways}`, x0 + 14, y0 + 80);
  } else {
    ctx.fillText('First ledger tonight', x0 + 14, y0 + 58);
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('Revenue settles every night', x0 + 14, y0 + 80);
  }
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`Today: ${signedMoney(state.today.revenue)} · served ${state.today.served} · turnaways ${state.today.turnaways}`, x0 + 14, y0 + 100);
}

export function nextHintFor(state) {
  let best = null;
  for (const plot of state.plots) {
    if (!plot.building || plot.building.level >= 3) continue;
    const cost = upgradeCostFor(BUILDINGS[plot.building.type], plot.building.level + 1);
    if (state.cash >= cost && (!best || cost < best.cost)) {
      best = { cost, label: `NEXT: UPGRADE ${BUILDINGS[plot.building.type].name} ${money(cost)} → +2 capacity` };
    }
  }
  if (best) return best.label;
  const empty = state.plots.some((p) => !p.building);
  if (empty) {
    const affordable = BUILD_ORDER.map((k) => BUILDINGS[k]).filter((s) => state.cash >= s.cost);
    if (affordable.length) return `NEXT: BUILD ${affordable[0].name} ${money(affordable[0].cost)}`;
    return `NEXT: SAVE FOR MARKET KIOSK ${money(BUILDINGS.market.cost)}`;
  }
  return 'NEXT: FILL EVERY PLOT, THEN UPGRADE';
}

export function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#141e2e';
  ctx.fillRect(0, 736, 1280, 64);
  const nw = netWorth(state);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`GOAL by Day 30: net worth ${money(nw)} / ${money(GOAL.netWorth)}`, 24, 764);
  const k = Math.max(0, Math.min(1, nw / GOAL.netWorth));
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, 24, 774, 520, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#5cab63';
  roundRect(ctx, 24, 774, 520 * k, 14, 7);
  ctx.fill();
  const ratingOk = state.rating >= GOAL.rating;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`Rating ★${state.rating.toFixed(1)} / ★${GOAL.rating.toFixed(1)} ${ratingOk ? '✓' : ''}`, 566, 764);
  chip(ctx, 980, 764, nextHintFor(state), '#1e6f5c', 15);
  ctx.fillStyle = '#9db4d0';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('S staff & customers · Space pause · F speed · Enter builds on the cursor plot', 566, 788);
  if (state.message) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(state.message, 1256, 788);
  }
}
