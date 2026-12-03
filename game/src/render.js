// render.js — the world: dusk sky with wind ribbons, the floating
// island, 24 plots, six building silhouettes with price chips,
// airships, travelers with motion streaks, and coins flying to CASH.

import { BUILDINGS, MOODS, WINDS, money } from './config.js';
import { GRID_X, GRID_Y, PLOT_GAP, PLOT_H, PLOT_W, plotCenter, plotXY } from './buildings.js';
import { queueSpot } from './travelers.js';
import { windKeyForDay } from './wind.js';

export const CASH_TARGET = { x: 338, y: 42 };

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function chip(ctx, x, y, text, bg, fontPx = 15) {
  ctx.font = `800 ${fontPx}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 18;
  const h = fontPx + 12;
  ctx.fillStyle = bg;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + fontPx * 0.36);
  return w;
}

export function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#1d2a47');
  grad.addColorStop(0.45, '#5d4a7a');
  grad.addColorStop(0.72, '#c97a5e');
  grad.addColorStop(1, '#e8a06a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 36; i++) ctx.fillRect((i * 173) % 1280, (i * 67) % 170, 2, 2);
  drawClouds(ctx, state);
  drawWindRibbons(ctx, state);
}

function drawClouds(ctx, state) {
  ctx.fillStyle = 'rgba(255,240,225,0.18)';
  for (let i = 0; i < 6; i++) {
    const drift = state.frozen ? 120 + i * 170 : (state.time * (6 + i * 2) + i * 210) % 1400 - 60;
    const y = 118 + (i % 3) * 40;
    ellipse(ctx, drift, y, 66, 13);
    ellipse(ctx, drift + 40, y - 6, 42, 10);
  }
}

export function drawWindRibbons(ctx, state) {
  const wind = WINDS[windKeyForDay(state, state.day)];
  const speed = wind.key === 'STORM' ? 2.4 : wind.key === 'TRADEWIND' ? 1.5 : 0.6;
  ctx.strokeStyle = wind.ribbon;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.85;
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    const baseY = 106 + band * 15;
    for (let x = 0; x <= 820; x += 16) {
      const phase = state.frozen ? 1.2 : state.time * speed;
      const y = baseY + Math.sin(x * 0.012 + phase + band) * 5;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  chip(ctx, 724, 122, `WIND: ${wind.label} →`, '#16202e', 15);
}

export function drawIsland(ctx, state) {
  ctx.fillStyle = 'rgba(20,16,30,0.35)';
  ellipse(ctx, 420, 714, 400, 24);
  ctx.fillStyle = '#6b5138';
  ctx.beginPath();
  ctx.moveTo(60, 596); ctx.lineTo(792, 596); ctx.lineTo(520, 726); ctx.lineTo(420, 750); ctx.lineTo(300, 718);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7d6244';
  ctx.beginPath();
  ctx.moveTo(60, 596); ctx.lineTo(792, 596); ctx.lineTo(640, 662); ctx.lineTo(200, 662);
  ctx.closePath(); ctx.fill();
  const grass = ctx.createLinearGradient(0, 146, 0, 604);
  grass.addColorStop(0, '#5cab63');
  grass.addColorStop(1, '#3f8347');
  ctx.fillStyle = grass;
  roundRect(ctx, 22, 146, 788, 458, 26);
  ctx.fill();
  drawSatelliteIslets(ctx, state);
  ctx.strokeStyle = 'rgba(230,205,160,0.5)';
  ctx.lineWidth = 7;
  for (let row = 0; row < 4; row++) {
    const y = GRID_Y + row * (PLOT_H + PLOT_GAP) + PLOT_H + 5;
    ctx.beginPath(); ctx.moveTo(GRID_X, y); ctx.lineTo(GRID_X + 6 * (PLOT_W + PLOT_GAP), y); ctx.stroke();
  }
  drawDockSign(ctx);
}

function drawSatelliteIslets(ctx, state) {
  const bob = state.frozen ? 0 : Math.sin(state.time * 0.7) * 3;
  for (const [x, y, w] of [[120, 676, 90], [700, 688, 110], [430, 706, 70]]) {
    ctx.fillStyle = '#5cab63';
    ellipse(ctx, x, y + bob, w / 2, 10);
    ctx.fillStyle = '#6b5138';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + bob);
    ctx.lineTo(x + w / 2, y + bob);
    ctx.lineTo(x, y + 26 + bob);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,233,184,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath(); ctx.moveTo(160, 640); ctx.lineTo(430, 700); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(640, 650); ctx.lineTo(700, 682); ctx.stroke();
  ctx.setLineDash([]);
}

function drawDockSign(ctx) {
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(52, 130, 8, 32);
  ctx.fillStyle = '#7a552e';
  roundRect(ctx, 28, 102, 156, 30, 5);
  ctx.fill();
  ctx.strokeStyle = '#4a3117';
  ctx.lineWidth = 2;
  roundRect(ctx, 28, 102, 156, 30, 5);
  ctx.stroke();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CIRRUS REACH', 106, 123);
}

export function drawPlots(ctx, state) {
  for (const plot of state.plots) {
    const p = plotXY(plot.index);
    if (!plot.building) {
      ctx.fillStyle = '#8a6b4a';
      roundRect(ctx, p.x, p.y, PLOT_W, PLOT_H, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,210,0.55)';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      roundRect(ctx, p.x + 3, p.y + 3, PLOT_W - 6, PLOT_H - 6, 6);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffe9b8';
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+ BUILD', p.x + PLOT_W / 2, p.y + PLOT_H / 2 + 7);
    } else {
      drawBuilding(ctx, state, plot);
    }
    if (plot.index === state.cursorPlot && state.screen === 'game') {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      roundRect(ctx, p.x - 2, p.y - 2, PLOT_W + 4, PLOT_H + 4, 9);
      ctx.stroke();
    }
    if (plot.index === state.selectedPlot) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      roundRect(ctx, p.x - 5, p.y - 5, PLOT_W + 10, PLOT_H + 10, 10);
      ctx.stroke();
    }
  }
}

export function drawBuilding(ctx, state, plot) {
  const b = plot.building;
  const spec = BUILDINGS[b.type];
  const p = plotXY(plot.index);
  const cx = p.x + PLOT_W / 2;
  const baseY = p.y + PLOT_H - 16;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, cx, baseY + 6, 52, 9);
  ctx.save();
  if (b.damaged) ctx.globalAlpha = 0.72;
  ctx.translate(cx, baseY);
  ctx.scale(1.3, 1.3);
  if (b.type === 'dock') drawDockTower(ctx, spec);
  else if (b.type === 'crane') drawCrane(ctx, spec);
  else if (b.type === 'inn') drawInn(ctx, spec);
  else if (b.type === 'balloon') drawBalloonDepot(ctx, spec);
  else if (b.type === 'observatory') drawObservatory(ctx, spec);
  else drawMarket(ctx, spec);
  ctx.restore();
  const nameLabel = b.level > 1 ? `${spec.short} Lv${b.level}` : spec.short;
  ctx.font = '800 12px system-ui, sans-serif';
  const nameW = ctx.measureText(nameLabel).width + 12;
  ctx.fillStyle = 'rgba(16,24,38,0.82)';
  roundRect(ctx, cx - nameW / 2, p.y + 3, nameW, 17, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(nameLabel, cx, p.y + 15);
  if (b.damaged) chip(ctx, cx, p.y + 32, 'DAMAGED', '#8a2f2f', 13);
  const waiting = b.queue.length;
  if (waiting > 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(p.x + PLOT_W - 13, p.y + 13, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16202e';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Q${waiting}`, p.x + PLOT_W - 13, p.y + 18);
  }
}

function drawDockTower(ctx, spec) {
  ctx.fillStyle = spec.color;
  ctx.fillRect(-11, -62, 22, 62);
  ctx.fillStyle = spec.roof;
  ctx.beginPath(); ctx.moveTo(-17, -62); ctx.lineTo(0, -79); ctx.lineTo(17, -62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(0, -68, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.fillRect(-6, -48, 12, 10);
  ctx.fillRect(-6, -30, 12, 10);
  ctx.strokeStyle = spec.roof;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(11, -56); ctx.lineTo(40, -56); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(40, -56); ctx.lineTo(40, -43); ctx.stroke();
}

function drawCrane(ctx, spec) {
  ctx.strokeStyle = spec.color;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-6, -56); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-6, -56); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-34, -56); ctx.lineTo(38, -56); ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(30, -56); ctx.lineTo(30, -34); ctx.stroke();
  ctx.fillStyle = '#a8641d';
  ctx.fillRect(20, -34, 20, 14);
  ctx.fillStyle = '#c98d4b';
  ctx.fillRect(-30, -12, 16, 12);
  ctx.fillRect(-12, -12, 16, 12);
}

function drawInn(ctx, spec) {
  ctx.fillStyle = spec.color;
  ctx.fillRect(-34, -34, 68, 34);
  ctx.fillStyle = spec.roof;
  ctx.beginPath(); ctx.moveTo(-40, -34); ctx.lineTo(0, -57); ctx.lineTo(40, -34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-26, -26, 10, 10);
  ctx.fillRect(-5, -26, 10, 10);
  ctx.fillRect(16, -26, 10, 10);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(-6, -14, 12, 14);
  ctx.fillStyle = '#ffe9b8';
  ctx.fillRect(-15, -47, 30, 9);
}

function drawBalloonDepot(ctx, spec) {
  ctx.fillStyle = spec.color;
  ctx.beginPath(); ctx.arc(0, -49, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.arc(-6, -55, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-12, -33); ctx.lineTo(-7, -18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -33); ctx.lineTo(7, -18); ctx.stroke();
  ctx.fillStyle = '#7a552e';
  ctx.fillRect(-9, -18, 18, 11);
  ctx.fillStyle = spec.roof;
  ctx.fillRect(-30, -6, 60, 6);
}

function drawObservatory(ctx, spec) {
  ctx.fillStyle = spec.color;
  ctx.fillRect(-26, -24, 52, 24);
  ctx.fillStyle = spec.roof;
  ctx.beginPath(); ctx.arc(0, -24, 26, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#16202e';
  ctx.fillRect(-3, -51, 7, 19);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-18, -16, 9, 9);
  ctx.fillRect(10, -16, 9, 9);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(-5, -12, 10, 12);
}

function drawMarket(ctx, spec) {
  ctx.fillStyle = '#7a552e';
  ctx.fillRect(-30, -22, 60, 22);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#f2e3c8' : spec.roof;
    ctx.beginPath();
    ctx.moveTo(-34 + i * 14, -22);
    ctx.lineTo(-27 + i * 14, -35);
    ctx.lineTo(-20 + i * 14, -22);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-24, -16, 10, 8);
  ctx.fillStyle = '#c24b4b';
  ctx.fillRect(-8, -16, 10, 8);
  ctx.fillStyle = '#3f8f7a';
  ctx.fillRect(8, -16, 10, 8);
}

export function drawPriceChips(ctx, state) {
  for (const plot of state.plots) {
    if (!plot.building) continue;
    const p = plotXY(plot.index);
    chip(ctx, p.x + PLOT_W / 2, p.y + PLOT_H - 2, money(plot.building.price), '#16202e', 20);
  }
}

export function drawAirships(ctx, state) {
  for (const ship of state.ships) {
    drawAirship(ctx, ship.x, ship.y, ship.waiting);
    if (ship.waiting) chip(ctx, ship.x, ship.y - 36, 'WAITING FOR BERTH', '#8a2f2f', 14);
  }
}

function drawAirship(ctx, x, y, waiting) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = waiting ? '#b8a88f' : '#e8d9b0';
  ellipse(ctx, 0, 0, 46, 16);
  ctx.fillStyle = '#c24b4b';
  ctx.beginPath(); ctx.moveTo(35, -4); ctx.lineTo(52, -17); ctx.lineTo(52, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3d22';
  roundRect(ctx, -17, 10, 34, 12, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-11, 13, 5, 5);
  ctx.fillRect(-1, 13, 5, 5);
  ctx.fillRect(9, 13, 5, 5);
  ctx.restore();
}

export function drawPerson(ctx, x, y, color, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, 0, 16, 9, 3.5);
  ctx.fillStyle = color;
  roundRect(ctx, -8, -6, 16, 21, 6);
  ctx.fill();
  ctx.fillStyle = '#f2d8b0';
  ctx.beginPath(); ctx.arc(0, -13, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawTravelers(ctx, state) {
  for (const t of state.travelers) {
    if (t.status === 'walk' && t.plotIndex >= 0 && (t.route || t.plotIndex === state.selectedPlot)) {
      const target = queueSpot(t.plotIndex, 0);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.setLineDash([4, 7]);
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(t.x, t.y + 8); ctx.lineTo(target.x, target.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const t of state.travelers) {
    if (t.status === 'walk' || t.status === 'leave') {
      ctx.globalAlpha = 0.3;
      drawPerson(ctx, t.px, t.py, MOODS[t.mood].color);
      ctx.globalAlpha = 1;
    }
    const bob = Math.sin(t.bob) * 1.6;
    drawPerson(ctx, t.x, t.y + bob, MOODS[t.mood].color);
  }
}

export function stepCoins(state, dt) {
  for (const coin of state.coins) coin.t += dt;
  state.coins = state.coins.filter((c) => c.t < c.dur);
}

export function coinFlightToHud(coin, kOverride) {
  const k = kOverride !== undefined ? kOverride : Math.min(1, coin.t / coin.dur);
  const x = coin.x + (CASH_TARGET.x - coin.x) * k;
  const y = coin.y + (CASH_TARGET.y - coin.y) * k - Math.sin(k * Math.PI) * 110;
  return { x, y, k };
}

export function drawCoins(ctx, state) {
  for (const coin of state.coins) {
    const k = Math.min(1, coin.t / coin.dur);
    for (let g = 3; g >= 1; g--) {
      const ghost = coinFlightToHud(coin, Math.max(0, k - g * 0.07));
      ctx.globalAlpha = 0.16 + (3 - g) * 0.1;
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(ghost.x, ghost.y, 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const pos = coinFlightToHud(coin);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(pos.x, pos.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#7a5510';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', pos.x, pos.y + 5);
  }
}

export function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 2.6);
    chip(ctx, f.x, f.y - f.t * 12, f.text, f.kind === 'price' ? '#7a5510' : f.kind === 'gain' ? '#1e6f5c' : '#8a2f2f', 16);
    ctx.globalAlpha = 1;
  }
}
