// config.js — Cirrus Reach balance in one place: the three winds,
// six building specs, crew roles, the season goal, and upgrade math.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const SEASON_DAYS = 30;
export const DAY_SECONDS = 24;
export const START_CASH = 2200;
export const START_RATING = 3.2;
export const START_STORES = 24;
export const STORES_CAP = 60;
export const QUEUE_MAX = 4;
export const REPAIR_COST = 220;
export const STORM_STORES_LOSS = 8;
export const SALVAGE_RATE = 0.65;

export const GOAL = { netWorth: 11500, rating: 4.0, silver: 13500, gold: 15500 };

export const WINDS = {
  CALM: { key: 'CALM', ships: 3, guestsMin: 2, guestsMax: 3, ribbon: '#7fd4c1', label: 'CALM' },
  TRADEWIND: { key: 'TRADEWIND', ships: 5, guestsMin: 3, guestsMax: 5, ribbon: '#ffc94d', label: 'TRADEWIND' },
  STORM: { key: 'STORM', ships: 2, guestsMin: 1, guestsMax: 2, ribbon: '#ff7a6b', label: 'STORM' },
};

// Each building carries its own silhouette trim + icon glyph so the
// six services read apart at contact-sheet size: beacon tower, hook
// crane, moon-sign inn, striped balloon, star dome, awning kiosk.
export const BUILDINGS = {
  dock: { key: 'dock', name: 'DOCK TOWER', short: 'DOCK', cost: 420, upkeep: 18, basePrice: 25, capacity: 3, serviceTime: 2.2, storesUse: 0, storesMake: 0, color: '#ffd166', roof: '#b5541e', trim: '#fff3b0', glyph: 'beacon', blurb: '+1 berth for airships' },
  crane: { key: 'crane', name: 'CARGO CRANE', short: 'CRANE', cost: 300, upkeep: 12, basePrice: 18, capacity: 2, serviceTime: 3.0, storesUse: 0, storesMake: 20, color: '#8ecae6', roof: '#2a6f97', trim: '#e8f6ff', glyph: 'hook', blurb: '+20 stores every day' },
  inn: { key: 'inn', name: 'SKY INN', short: 'SKY INN', cost: 650, upkeep: 30, basePrice: 70, capacity: 3, serviceTime: 7.5, storesUse: 2, storesMake: 0, color: '#c39bd3', roof: '#6c3483', trim: '#ffe9b8', glyph: 'moon', blurb: 'Beds for tired, rich guests' },
  balloon: { key: 'balloon', name: 'BALLOON DEPOT', short: 'BALLOON', cost: 380, upkeep: 15, basePrice: 35, capacity: 4, serviceTime: 2.6, storesUse: 0, storesMake: 0, color: '#ff8fa3', roof: '#c9184a', trim: '#ffffff', glyph: 'balloon', blurb: 'Fast tours for rushed guests' },
  observatory: { key: 'observatory', name: 'OBSERVATORY', short: 'OBSERV.', cost: 520, upkeep: 22, basePrice: 55, capacity: 2, serviceTime: 6.0, storesUse: 0, storesMake: 0, color: '#a3d9b1', roof: '#1e6f5c', trim: '#d8ffe9', glyph: 'star', blurb: 'Star tours for the curious' },
  market: { key: 'market', name: 'MARKET KIOSK', short: 'MARKET', cost: 180, upkeep: 8, basePrice: 22, capacity: 5, serviceTime: 3.2, storesUse: 1, storesMake: 0, color: '#ffb703', roof: '#e36414', trim: '#f2e3c8', glyph: 'awning', blurb: 'Snacks for hungry guests' },
};

export const BUILD_ORDER = ['dock', 'crane', 'inn', 'balloon', 'observatory', 'market'];

export const CREW_ROLES = {
  dockhand: { key: 'dockhand', name: 'DOCKHAND', wage: 22, blurb: '+1 berth each (max +2)' },
  host: { key: 'host', name: 'HOST', wage: 26, blurb: '+25% service speed, kinder rating' },
  mechanic: { key: 'mechanic', name: 'MECHANIC', wage: 30, blurb: 'Prevents storm damage' },
};

export const MOODS = {
  RICH: { key: 'RICH', favorite: 'inn', color: '#ffc94d', pip: '$' },
  CURIOUS: { key: 'CURIOUS', favorite: 'observatory', color: '#7fd4c1', pip: '★' },
  RUSHED: { key: 'RUSHED', favorite: 'balloon', color: '#ff7a6b', pip: '»' },
  HUNGRY: { key: 'HUNGRY', favorite: 'market', color: '#ffb703', pip: '●' },
  TIRED: { key: 'TIRED', favorite: 'inn', color: '#a8c5e8', pip: '☾' },
};

export function upgradeCostFor(spec, targetLevel) {
  if (targetLevel === 2) return Math.round(spec.cost * 0.7);
  if (targetLevel === 3) return Math.round(spec.cost * 1.1);
  return 0;
}

export function capacityFor(spec, level) {
  return spec.capacity + (level - 1) * 2;
}

export function pricePremiumFor(level) {
  return 1 + (level - 1) * 0.25;
}

export function payoutFor(building) {
  return Math.round(building.price * pricePremiumFor(building.level));
}

export function money(n) {
  const v = Math.round(n);
  return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US');
}

export function signedMoney(n) {
  const v = Math.round(n);
  return (v >= 0 ? '+$' : '-$') + Math.abs(v).toLocaleString('en-US');
}
