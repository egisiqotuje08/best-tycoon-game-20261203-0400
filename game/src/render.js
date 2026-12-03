// render.js — the skyport world: dusk sky with wind particles, the
// floating island with chevron walkways, six icon-silhouette
// buildings with service progress rings, airships arriving on a
// cloud wake, guests mid-step with mood pips, a rising tour
// balloon, storm rain and lightning, and coins arcing to CASH.

import { BUILDINGS, MOODS, WINDS, money } from './config.js';
import { GRID_X, GRID_Y, PLOT_GAP, PLOT_H, PLOT_W, plotCenter, plotXY } from './buildings.js';
import { queueSpot } from './travelers.js';
import { windKeyForDay } from './wind.js';

export const CASH_TARGET = { x: 338, y: 42 };

function hash01(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}




function star4(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.28, y - r * 0.28);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x + r * 0.28, y + r * 0.28);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.28, y + r * 0.28);
  ctx.lineTo(x - r, y);
  ctx.lineTo(x - r * 0.28, y - r * 0.28);
  ctx.closePath();
  ctx.fill();
}

export function drawSky(ctx, state) {
  const wind = WINDS[windKeyForDay(state, state.day)];
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  if (wind.key === 'STORM') {
    grad.addColorStop(0, '#141c30');
    grad.addColorStop(0.45, '#3c3a5c');
    grad.addColorStop(0.75, '#6b5570');
    grad.addColorStop(1, '#8a6a72');
  } else {
    grad.addColorStop(0, '#16223e');
    grad.addColorStop(0.42, '#4a3f74');
    grad.addColorStop(0.7, '#b8645e');
    grad.addColorStop(1, '#eda468');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  const sun = ctx.createRadialGradient(1080, 96, 8, 1080, 96, 240);
  sun.addColorStop(0, wind.key === 'STORM' ? 'rgba(200,210,240,0.18)' : 'rgba(255,214,140,0.5)');
  sun.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(820, 0, 460, 340);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 42; i++) ctx.fillRect((i * 173) % 1280, (i * 67) % 150, 2, 2);
  drawDistantIslets(ctx, state);
  drawClouds(ctx, state);
  drawWindRibbons(ctx, state);
  drawWindParticles(ctx, state);
}

function drawDistantIslets(ctx, state) {
  ctx.fillStyle = 'rgba(38,30,58,0.55)';
  for (const [x, y, w] of [[90, 128, 150], [1090, 150, 190], [640, 112, 110]]) {
    ellipse(ctx, x, y, w / 2, 9);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x, y + 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,233,184,0.7)';
  ctx.beginPath(); ctx.arc(90, 120, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1090, 142, 2.5, 0, Math.PI * 2); ctx.fill();
}

function drawClouds(ctx, state) {
  const wind = WINDS[windKeyForDay(state, state.day)];
  ctx.fillStyle = wind.key === 'STORM' ? 'rgba(30,32,52,0.5)' : 'rgba(255,240,225,0.18)';
  for (let i = 0; i < 6; i++) {
    const drift = state.frozen ? 120 + i * 170 : (state.time * (6 + i * 2) + i * 210) % 1400 - 60;
    const y = 118 + (i % 3) * 40;
    ellipse(ctx, drift, y, 66, 13);
    ellipse(ctx, drift + 40, y - 6, 42, 10);
  }
}

function drawWindRibbons(ctx, state) {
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

export function drawWindParticles(ctx, state) {
  const wind = WINDS[windKeyForDay(state, state.day)];
  const phase = state.frozen ? 7.3 : state.time;
  if (wind.key === 'STORM') {
    ctx.strokeStyle = 'rgba(188,216,255,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 110; i++) {
      const x = (hash01(i * 3 + 1) * 1280 + phase * 260) % 1280;
      const y = (hash01(i * 5 + 2) * 640 + phase * 420) % 700 + 90;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 17);
    }
    ctx.stroke();
    return;
  }
  const count = wind.key === 'TRADEWIND' ? 30 : 12;
  const speed = wind.key === 'TRADEWIND' ? 150 : 45;
  ctx.strokeStyle = wind.ribbon;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const x = (hash01(i * 7 + 3) * 860 + phase * speed * (0.6 + hash01(i))) % 860;
    const y = 130 + hash01(i * 11 + 4) * 460 + Math.sin(x * 0.02 + i) * 6;
    const len = wind.key === 'TRADEWIND' ? 26 : 13;
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y - 2);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawStormOverlay(ctx, state) {
  const wind = WINDS[windKeyForDay(state, state.day)];
  if (wind.key !== 'STORM') return;
  ctx.fillStyle = 'rgba(24,26,48,0.22)';
  ctx.fillRect(0, 100, 1280, 640);
  const flash = state.frozen || (state.time % 3.1) < 0.14;
  ctx.strokeStyle = flash ? 'rgba(255,244,170,0.95)' : 'rgba(255,244,170,0.3)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(648, 104);
  ctx.lineTo(622, 158);
  ctx.lineTo(640, 158);
  ctx.lineTo(610, 214);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(648, 104);
  ctx.lineTo(622, 158);
  ctx.lineTo(640, 158);
  ctx.lineTo(610, 214);
  ctx.stroke();
  chip(ctx, 640, 122, 'STORM — RUSHED GUESTS PAY PREMIUMS', '#5a3a4a', 14);
}

export function drawIsland(ctx, state) {
  ctx.fillStyle = 'rgba(20,16,30,0.35)';
  ellipse(ctx, 420, 714, 400, 24);
  ctx.fillStyle = '#57402c';
  ctx.beginPath();
  ctx.moveTo(60, 596); ctx.lineTo(792, 596); ctx.lineTo(520, 726); ctx.lineTo(420, 750); ctx.lineTo(300, 718);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b5138';
  ctx.beginPath();
  ctx.moveTo(60, 596); ctx.lineTo(792, 596); ctx.lineTo(640, 662); ctx.lineTo(200, 662);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7d6244';
  ctx.beginPath();
  ctx.moveTo(140, 620); ctx.lineTo(700, 620); ctx.lineTo(590, 668); ctx.lineTo(250, 668);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,42,24,0.7)';
  ctx.lineWidth = 2;
  for (const [x1, y1, x2, y2] of [[300, 640, 330, 700], [520, 630, 500, 706], [420, 660, 420, 730]]) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  for (const [x, y] of [[250, 676], [420, 700], [590, 676]]) {
    ctx.fillStyle = 'rgba(255,217,77,0.25)';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  const grass = ctx.createLinearGradient(0, 146, 0, 604);
  grass.addColorStop(0, '#63b56a');
  grass.addColorStop(0.55, '#4f9a56');
  grass.addColorStop(1, '#3a7d44');
  ctx.fillStyle = grass;
  roundRect(ctx, 22, 146, 788, 458, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.35)';
  ctx.lineWidth = 2.5;
  roundRect(ctx, 25, 149, 782, 452, 24);
  ctx.stroke();
  for (let i = 0; i < 130; i++) {
    const x = 40 + hash01(i * 13 + 1) * 750;
    const y = 158 + hash01(i * 17 + 2) * 430;
    ctx.fillStyle = i % 3 ? 'rgba(20,60,28,0.14)' : 'rgba(255,246,200,0.13)';
    ellipse(ctx, x, y, 5 + hash01(i) * 7, 2.4);
  }
  drawSatelliteIslets(ctx, state);
  drawWalkways(ctx, state);
  drawDockSign(ctx);
}

function drawWalkways(ctx, state) {
  for (let row = 0; row < 4; row++) {
    const y = GRID_Y + row * (PLOT_H + PLOT_GAP) + PLOT_H + 5;
    ctx.strokeStyle = 'rgba(232,205,160,0.55)';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(GRID_X, y); ctx.lineTo(GRID_X + 6 * (PLOT_W + PLOT_GAP), y); ctx.stroke();
    ctx.fillStyle = 'rgba(255,233,184,0.85)';
    for (let i = 0; i < 9; i++) {
      const x = GRID_X + 40 + i * 84 + (state.frozen ? 0 : (state.time * 22 + i * 9) % 14);
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x + 8, y);
      ctx.lineTo(x, y + 4);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(232,205,160,0.5)';
  for (let i = 0; i < 7; i++) ellipse(ctx, 120 + i * 24, 196 + (i % 2) * 7, 8, 3.4);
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
  ctx.fillRect(152, 130, 8, 32);
  ctx.fillStyle = '#7a552e';
  roundRect(ctx, 28, 100, 156, 32, 5);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  roundRect(ctx, 28, 100, 156, 32, 5);
  ctx.stroke();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '900 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CIRRUS REACH', 106, 122);
  ctx.fillStyle = '#ff8fa3';
  ctx.beginPath(); ctx.arc(38, 116, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a552e';
  ctx.fillRect(36, 122, 4, 3);
}

export function drawBuildablePlotGrid(ctx, state) {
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
      ctx.fillStyle = 'rgba(90,61,34,0.5)';
      ellipse(ctx, p.x + 26, p.y + 66, 14, 4);
      ellipse(ctx, p.x + 88, p.y + 30, 11, 3.4);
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

export function serviceProgressFor(building) {
  if (!building.serving.length) return 0;
  let best = 0;
  for (const job of building.serving) {
    const total = job.tTotal || job.tLeft || 1;
    best = Math.max(best, 1 - Math.max(0, job.tLeft) / total);
  }
  return Math.min(1, best);
}

export function drawBuilding(ctx, state, plot) {
  const b = plot.building;
  const spec = BUILDINGS[b.type];
  const p = plotXY(plot.index);
  const cx = p.x + PLOT_W / 2;
  const baseY = p.y + PLOT_H - 16;
  if (b.serving.length && !b.damaged) {
    ctx.strokeStyle = 'rgba(255,217,77,0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 6, 56, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, cx, baseY + 6, 52, 9);
  ctx.save();
  if (b.damaged) ctx.globalAlpha = 0.72;
  ctx.translate(cx, baseY);
  ctx.scale(1.34, 1.34);
  if (b.type === 'dock') drawDockTower(ctx, spec, state);
  else if (b.type === 'crane') drawCrane(ctx, spec, state);
  else if (b.type === 'inn') drawInn(ctx, spec, state);
  else if (b.type === 'balloon') drawBalloonDepot(ctx, spec, state);
  else if (b.type === 'observatory') drawObservatory(ctx, spec, state);
  else drawMarket(ctx, spec, state);
  ctx.restore();
  if (b.damaged) drawDamageMarks(ctx, cx, baseY, state);
  if (b.level > 1) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★'.repeat(b.level - 1), cx, baseY + 15);
  }
  const nameLabel = b.level > 1 ? `${spec.short} Lv${b.level}` : spec.short;
  ctx.font = '800 12px system-ui, sans-serif';
  const nameW = ctx.measureText(nameLabel).width + 12;
  ctx.fillStyle = 'rgba(16,24,38,0.82)';
  roundRect(ctx, cx - nameW / 2, p.y + 3, nameW, 17, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(nameLabel, cx, p.y + 15);
  if (b.damaged) chip(ctx, cx, p.y + 34, 'DAMAGED', '#8a2f2f', 13);
  const waiting = b.queue.length;
  if (waiting > 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(p.x + PLOT_W - 13, p.y + 13, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a5510';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(p.x + PLOT_W - 13, p.y + 13, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#16202e';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Q${waiting}`, p.x + PLOT_W - 13, p.y + 18);
  }
  if (b.serving.length && !b.damaged) drawServiceRing(ctx, p.x + 15, p.y + 15, b);
}

export function drawServiceRing(ctx, x, y, building) {
  const k = serviceProgressFor(building);
  ctx.fillStyle = '#16202e';
  ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, 10.5, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#7dd87d';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(x, y, 10.5, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(building.serving.length), x, y + 4);
}

function drawDamageMarks(ctx, cx, baseY, state) {
  ctx.fillStyle = 'rgba(90,90,100,0.55)';
  const rise = state.frozen ? 0 : (state.time * 9) % 16;
  ellipse(ctx, cx + 8, baseY - 52 - rise, 9, 6);
  ellipse(ctx, cx + 16, baseY - 64 - rise, 12, 7);
  ellipse(ctx, cx + 26, baseY - 76 - rise, 15, 8);
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 14, baseY - 40);
  ctx.lineTo(cx - 6, baseY - 28);
  ctx.lineTo(cx - 13, baseY - 16);
  ctx.stroke();
  ctx.fillStyle = '#5a3d22';
  ctx.beginPath();
  ctx.moveTo(cx - 34, baseY + 4); ctx.lineTo(cx - 22, baseY - 4); ctx.lineTo(cx - 16, baseY + 4);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 20, baseY + 4); ctx.lineTo(cx + 30, baseY - 3); ctx.lineTo(cx + 36, baseY + 4);
  ctx.closePath(); ctx.fill();
}

function drawDockTower(ctx, spec, state) {
  const beamA = state.frozen ? -0.5 : Math.sin(state.time * 0.9) * 0.7 - 0.2;
  ctx.fillStyle = 'rgba(255,243,176,0.28)';
  ctx.beginPath();
  ctx.moveTo(0, -68);
  ctx.lineTo(Math.cos(beamA) * 62, -68 + Math.sin(beamA) * 62 - 9);
  ctx.lineTo(Math.cos(beamA) * 62, -68 + Math.sin(beamA) * 62 + 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = spec.color;
  ctx.fillRect(-11, -62, 22, 62);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-11, -62, 6, 62);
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
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(40, -41, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c24b4b';
  ctx.beginPath();
  ctx.moveTo(0, -79); ctx.lineTo(15, -75); ctx.lineTo(0, -71);
  ctx.closePath(); ctx.fill();
}

function drawCrane(ctx, spec, state) {
  const sway = state.frozen ? 3 : Math.sin(state.time * 1.4) * 3;
  ctx.strokeStyle = spec.color;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-6, -56); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-6, -56); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-34, -56); ctx.lineTo(38, -56); ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = spec.roof;
  ctx.beginPath(); ctx.moveTo(-18, -24); ctx.lineTo(8, -24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-24, -40); ctx.lineTo(2, -40); ctx.stroke();
  ctx.fillStyle = spec.roof;
  ctx.beginPath(); ctx.arc(-6, -56, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8f6ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(30, -56); ctx.lineTo(30 + sway, -32); ctx.stroke();
  ctx.fillStyle = '#a8641d';
  ctx.fillRect(20 + sway, -32, 20, 14);
  ctx.strokeStyle = '#7a4a12';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(20 + sway, -32, 20, 14);
  ctx.fillStyle = '#c98d4b';
  ctx.fillRect(-30, -12, 16, 12);
  ctx.fillRect(-12, -12, 16, 12);
  ctx.fillStyle = '#e8b06a';
  ctx.fillRect(-21, -22, 14, 10);
}

function drawInn(ctx, spec, state) {
  const rise = state.frozen ? 0 : (state.time * 7) % 12;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ellipse(ctx, 24, -58 - rise, 6, 4);
  ellipse(ctx, 28, -66 - rise, 8, 5);
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(20, -56, 8, 14);
  ctx.fillStyle = spec.color;
  ctx.fillRect(-34, -34, 68, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(-34, -34, 10, 34);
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
  ctx.fillStyle = '#6c3483';
  ctx.beginPath(); ctx.arc(-2, -42.5, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath(); ctx.arc(-0.4, -43.4, 2.7, 0, Math.PI * 2); ctx.fill();
}


function drawBalloonDepot(ctx, spec, state) {
  stripedBalloon(ctx, 0, -49, 21, spec.color, '#ffffff');
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-12, -33); ctx.lineTo(-7, -18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -33); ctx.lineTo(7, -18); ctx.stroke();
  ctx.fillStyle = '#7a552e';
  ctx.fillRect(-9, -18, 18, 11);
  ctx.fillStyle = spec.roof;
  ctx.fillRect(-30, -6, 60, 6);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(0, -72); ctx.lineTo(11, -69); ctx.lineTo(0, -66);
  ctx.closePath(); ctx.fill();
}

function drawObservatory(ctx, spec, state) {
  ctx.fillStyle = spec.color;
  ctx.fillRect(-26, -24, 52, 24);
  ctx.fillStyle = spec.roof;
  ctx.beginPath(); ctx.arc(0, -24, 26, Math.PI, 0); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath(); ctx.arc(-8, -34, 9, Math.PI * 0.9, Math.PI * 1.6); ctx.fill();
  ctx.save();
  ctx.translate(4, -40);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#16202e';
  ctx.fillRect(-3, -16, 7, 19);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-3, -16, 7, 3);
  ctx.restore();
  star4(ctx, -30, -52, 5, '#fff3b0');
  star4(ctx, 28, -46, 4, '#ffffff');
  star4(ctx, 18, -60, 3.4, '#d8ffe9');
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-18, -16, 9, 9);
  ctx.fillRect(10, -16, 9, 9);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(-5, -12, 10, 12);
}

function drawMarket(ctx, spec, state) {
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
  ctx.strokeStyle = 'rgba(255,233,184,0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-30, -20);
  ctx.quadraticCurveTo(0, -13, 30, -20);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#ffd94d' : '#ff8fa3';
    ctx.beginPath(); ctx.arc(-24 + i * 12, -17 + Math.sin(i * 1.2) * 1.6, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-24, -13, 10, 8);
  ctx.fillStyle = '#c24b4b';
  ctx.fillRect(-8, -13, 10, 8);
  ctx.fillStyle = '#3f8f7a';
  ctx.fillRect(8, -13, 10, 8);
}

export function drawAirships(ctx, state) {
  for (const ship of state.ships) {
    drawAirship(ctx, state, ship);
    if (ship.waiting) chip(ctx, ship.x, ship.y - 40, 'WAITING FOR BERTH', '#8a2f2f', 14);
    if (ship.arriving) chip(ctx, ship.x + 8, ship.y - 42, `ARRIVING · ${ship.guests} GUESTS`, '#1e6f5c', 13);
  }
}
export function drawRisingBalloon(ctx, state) {
  const balloons = state.plots.filter((p) => p.building && p.building.type === 'balloon' && !p.building.damaged);
  const plot = balloons.find((p) => p.index >= 12) || balloons[0];
  if (!plot) return;
  const c = plotCenter(plot.index);
  const t = state.balloonT ?? 0.2;
  const rise = Math.min(1, t / 0.7);
  const x = c.x + 26 + Math.sin(t * 9) * 7;
  const y = c.y - 40 - rise * 54;
  if (t < 0.55) {
    ctx.strokeStyle = 'rgba(255,233,184,0.7)';
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(c.x + 10, c.y - 30);
    ctx.lineTo(x, y + 16);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  stripedBalloon(ctx, x, y, 15, '#ff8fa3', '#ffffff');
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x - 7, y + 12); ctx.lineTo(x - 4, y + 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 7, y + 12); ctx.lineTo(x + 4, y + 20); ctx.stroke();
  ctx.fillStyle = '#7a552e';
  ctx.fillRect(x - 5, y + 20, 10, 7);
  ctx.fillStyle = '#ff7a6b';
  ctx.beginPath(); ctx.arc(x, y + 17, 3, 0, Math.PI * 2); ctx.fill();
  chip(ctx, x + 44, y - 6, 'TOUR ↑', '#c9184a', 12);
}
export function drawCoins(ctx, state) {
  for (const coin of state.coins) {
    ctx.strokeStyle = 'rgba(255,217,77,0.4)';
    ctx.setLineDash([3, 6]);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const pos = coinFlightToHud(coin, i / 10);
      if (i === 0) ctx.moveTo(pos.x, pos.y); else ctx.lineTo(pos.x, pos.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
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
    ctx.beginPath(); ctx.arc(pos.x, pos.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#7a5510';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', pos.x, pos.y + 5.5);
    star4(ctx, pos.x + 13, pos.y - 11, 5, '#fff3b0');
    if (k > 0.72) star4(ctx, CASH_TARGET.x + 26, CASH_TARGET.y - 6, 7, '#ffd94d');
  }
}
export function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 2.6);
    const y = f.y - f.t * 12;
    chip(ctx, f.x, y, f.text, f.kind === 'price' ? '#7a5510' : f.kind === 'gain' ? '#1e6f5c' : '#8a2f2f', 17);
    ctx.fillStyle = f.kind === 'price' ? '#7a5510' : f.kind === 'gain' ? '#1e6f5c' : '#8a2f2f';
    ctx.beginPath();
    ctx.moveTo(f.x - 5, y + 13);
    ctx.lineTo(f.x + 5, y + 13);
    ctx.lineTo(f.x, y + 20);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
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
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(target.x, target.y - 7);
      ctx.lineTo(target.x + 6, target.y + 3);
      ctx.lineTo(target.x - 6, target.y + 3);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (const t of state.travelers) {
    const walking = t.status === 'walk' || t.status === 'leave';
    if (walking) {
      const dx = t.x - t.px;
      const dy = t.y - t.py;
      ctx.fillStyle = 'rgba(255,233,184,0.5)';
      for (let i = 1; i <= 3; i++) {
        ctx.globalAlpha = 0.5 - i * 0.12;
        ellipse(ctx, t.x - dx * i * 0.9, t.y + 16 - dy * i * 0.4, 4.4, 1.8);
      }
      ctx.globalAlpha = 0.16;
      drawPerson(ctx, t.px - dx * 0.7, t.py - dy * 0.7, MOODS[t.mood].color, 1.16);
      ctx.globalAlpha = 0.3;
      drawPerson(ctx, t.px, t.py, MOODS[t.mood].color, 1.16);
      ctx.globalAlpha = 1;
    }
    const bob = Math.sin(t.bob) * 1.6;
    const queueShuffle = t.status === 'queue' ? Math.sin(t.bob * 0.5) * 1.6 : 0;
    drawPerson(ctx, t.x + queueShuffle, t.y + bob, MOODS[t.mood].color, 1.16, {
      legPhase: walking ? t.bob : 0.6,
      lean: walking ? 0.1 : 0,
      pip: MOODS[t.mood].pip,
    });
  }
}
export function drawPerson(ctx, x, y, color, scale = 1, opts = {}) {
  const leg = opts.legPhase ?? 0;
  const lean = opts.lean ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, 0, 17, 9, 3.5);
  ctx.rotate(lean);
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const swing = Math.sin(leg) * 5;
  ctx.beginPath(); ctx.moveTo(-3, 12); ctx.lineTo(-3 + swing, 19); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(3, 12); ctx.lineTo(3 - swing, 19); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, -2); ctx.lineTo(-10 - swing * 0.5, 5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -2); ctx.lineTo(10 + swing * 0.5, 5); ctx.stroke();
  ctx.fillStyle = color;
  roundRect(ctx, -8, -6, 16, 19, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(ctx, -8, -6, 6, 19, 3);
  ctx.fill();
  ctx.fillStyle = '#f2d8b0';
  ctx.beginPath(); ctx.arc(0, -13, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (opts.pip) {
    ctx.fillStyle = '#16202e';
    ctx.beginPath(); ctx.arc(x + 9 * scale, y - 22 * scale, 7.5 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x + 9 * scale, y - 22 * scale, 7.5 * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(10 * scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(opts.pip, x + 9 * scale, y - 22 * scale + 3.4 * scale);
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
function drawAirship(ctx, state, ship) {
  const bob = state.frozen ? 0 : Math.sin(state.time * 1.3 + ship.x * 0.02) * 2.5;
  const y = ship.y + bob;
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = 0.34 - i * 0.055;
    ctx.fillStyle = '#ffe9d2';
    ellipse(ctx, ship.x - 52 - i * 17, y + 4 + i * 2.4, 15 - i * 1.6, 6.4 - i * 0.7);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,233,184,0.65)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(ship.x - 58 - i * 8, y - 8 + i * 9);
    ctx.lineTo(ship.x - 92 - i * 8, y - 8 + i * 9);
    ctx.stroke();
  }
  if (ship.waiting) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.setLineDash([5, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ship.x, y + 4, 74, 24, 0, 0.3, Math.PI * 1.55);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.save();
  ctx.translate(ship.x, y);
  ctx.rotate(ship.arriving ? -0.07 : 0.02);
  ctx.fillStyle = ship.waiting ? '#c9b995' : '#f2e3ba';
  ellipse(ctx, 0, 0, 54, 19);
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, 0, 54, 19, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c24b4b';
  ctx.fillRect(-34, -18, 14, 36);
  ctx.beginPath(); ctx.moveTo(40, -4); ctx.lineTo(60, -20); ctx.lineTo(60, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ellipse(ctx, -14, -6, 20, 6);
  ctx.fillStyle = '#5a3d22';
  roundRect(ctx, -18, 11, 36, 13, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-12, 14, 5, 5);
  ctx.fillRect(-1, 14, 5, 5);
  ctx.fillRect(10, 14, 5, 5);
  ctx.restore();
  if (ship.arriving) {
    ctx.strokeStyle = '#ffe9b8';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(ship.x - 6, y + 22);
    ctx.lineTo(ship.x - 26, y + 58);
    ctx.stroke();
    ctx.setLineDash([]);
    drawPerson(ctx, ship.x - 12, y + 34, '#ffc94d', 0.72);
    drawPerson(ctx, ship.x - 20, y + 48, '#7fd4c1', 0.72);
  }
}
function stripedBalloon(ctx, x, y, r, main, stripe) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = main;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = stripe;
  for (let i = -2; i <= 2; i += 2) ctx.fillRect(x + i * r * 0.34 - r * 0.11, y - r, r * 0.22, r * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,20,40,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}
export function drawBuildingIcon(ctx, type, cx, cy, s = 1) {
  const spec = BUILDINGS[type];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (type === 'dock') {
    ctx.fillStyle = spec.color;
    ctx.fillRect(-5, -12, 10, 24);
    ctx.fillStyle = spec.roof;
    ctx.beginPath(); ctx.moveTo(-8, -12); ctx.lineTo(0, -19); ctx.lineTo(8, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(0, -14, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'crane') {
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-10, 12); ctx.lineTo(-2, -12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, 12); ctx.lineTo(-2, -12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-13, -12); ctx.lineTo(13, -12); ctx.stroke();
    ctx.strokeStyle = '#e8f6ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(9, -12); ctx.lineTo(9, -3); ctx.stroke();
    ctx.fillStyle = '#a8641d';
    ctx.fillRect(4, -3, 10, 7);
  } else if (type === 'inn') {
    ctx.fillStyle = spec.color;
    ctx.fillRect(-12, -3, 24, 15);
    ctx.fillStyle = spec.roof;
    ctx.beginPath(); ctx.moveTo(-14, -3); ctx.lineTo(0, -14); ctx.lineTo(14, -3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(-8, 2, 5, 5);
    ctx.fillRect(3, 2, 5, 5);
  } else if (type === 'balloon') {
    stripedBalloon(ctx, 0, -6, 10, spec.color, '#ffffff');
    ctx.strokeStyle = '#5a3d22';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(-3, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, 2); ctx.lineTo(3, 8); ctx.stroke();
    ctx.fillStyle = '#7a552e';
    ctx.fillRect(-4, 8, 8, 5);
  } else if (type === 'observatory') {
    ctx.fillStyle = spec.color;
    ctx.fillRect(-11, 1, 22, 11);
    ctx.fillStyle = spec.roof;
    ctx.beginPath(); ctx.arc(0, 1, 11, Math.PI, 0); ctx.fill();
    star4(ctx, 9, -11, 3.4, '#fff3b0');
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(-7, 5, 4, 4);
    ctx.fillRect(3, 5, 4, 4);
  } else {
    ctx.fillStyle = '#7a552e';
    ctx.fillRect(-12, -1, 24, 13);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i % 2 ? '#f2e3c8' : spec.roof;
      ctx.beginPath();
      ctx.moveTo(-13 + i * 9, -1);
      ctx.lineTo(-9 + i * 9, -9);
      ctx.lineTo(-4 + i * 9, -1);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(-9, 4, 5, 4);
    ctx.fillStyle = '#c24b4b';
    ctx.fillRect(-1, 4, 5, 4);
  }
  ctx.restore();
}

export function drawPriceChips(ctx, state) {
  for (const plot of state.plots) {
    if (!plot.building) continue;
    const p = plotXY(plot.index);
    chip(ctx, p.x + PLOT_W / 2, p.y + PLOT_H - 2, money(plot.building.price), '#16202e', 20);
  }
}










export function drawSkyportEmblem(ctx, cx, cy, s = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = '#5cab63';
  ellipse(ctx, 0, 6, 52, 10);
  ctx.fillStyle = '#6b5138';
  ctx.beginPath();
  ctx.moveTo(-52, 6); ctx.lineTo(52, 6); ctx.lineTo(0, 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-34, -18, 9, 24);
  ctx.fillStyle = '#b5541e';
  ctx.beginPath(); ctx.moveTo(-38, -18); ctx.lineTo(-29.5, -26); ctx.lineTo(-21, -18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c39bd3';
  ctx.fillRect(-12, -8, 24, 14);
  ctx.fillStyle = '#6c3483';
  ctx.beginPath(); ctx.moveTo(-15, -8); ctx.lineTo(0, -18); ctx.lineTo(15, -8); ctx.closePath(); ctx.fill();
  stripedBalloon(ctx, 34, -22, 11, '#ff8fa3', '#ffffff');
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(29, -13); ctx.lineTo(31, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(39, -13); ctx.lineTo(37, -6); ctx.stroke();
  ctx.fillStyle = '#7a552e';
  ctx.fillRect(30, -6, 8, 5);
  ctx.fillStyle = '#e8d9b0';
  ellipse(ctx, -58, -24, 20, 7);
  ctx.fillStyle = '#c24b4b';
  ctx.beginPath(); ctx.moveTo(-42, -25); ctx.lineTo(-34, -31); ctx.lineTo(-34, -20); ctx.closePath(); ctx.fill();
  ctx.restore();
}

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
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 6);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + fontPx * 0.36);
  return w;
}
