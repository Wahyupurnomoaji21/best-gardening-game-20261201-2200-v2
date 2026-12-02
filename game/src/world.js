// Bloomroof — screen layout: where every panel, planter, object and button
// sits on the 1280x720 canvas, and what a click at (x, y) hits.

import { PLOT_COLS, PLOT_ROWS } from './config.js';

export const LAYOUT = {
  hud: { x: 0, y: 0, w: 1280, h: 64 },
  calendar: { x: 16, y: 72, w: 1248, h: 46 },
  sidebar: { x: 16, y: 126, w: 208, h: 470 },
  garden: { x: 240, y: 126, w: 1024, h: 470 },
  toolbar: { x: 16, y: 604, w: 1248, h: 56 },
  quests: { x: 16, y: 668, w: 1248, h: 44 },
};

// Planters: a 5 x 4 grid inside the garden panel, with a skyline strip above.
export const PLOT_W = 132;
export const PLOT_H = 84;
export const PLOT_GAP_X = 18;
export const PLOT_GAP_Y = 12;
export const PLOTS_ORIGIN = { x: 268, y: 216 };

export function plotRect(index) {
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  return {
    x: PLOTS_ORIGIN.x + col * (PLOT_W + PLOT_GAP_X),
    y: PLOTS_ORIGIN.y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

// Rooftop objects, drawn on the garden panel's top strip.
export const HIVE = { x: 1050, y: 132, w: 96, h: 72 };
export const BARREL = { x: 930, y: 132, w: 96, h: 72 };
export const COMPOST_BIN = { x: 810, y: 132, w: 96, h: 72 };

export function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/**
 * What a click at canvas coordinates (x, y) hits:
 * { kind: 'plot', index } | { kind: 'seed', key } | { kind: 'tool', key }
 * | { kind: 'compost' } | { kind: 'barrel' } | { kind: 'hive' }
 * | { kind: 'endday' } | { kind: 'sell' } | { kind: 'quest', index }
 * | { kind: 'mute' } | { kind: 'none' }
 */
export function hitTest(x, y, seedRows, toolSlots, questCards) {
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) {
    if (inRect(x, y, plotRect(i))) return { kind: 'plot', index: i };
  }
  if (inRect(x, y, COMPOST_BIN)) return { kind: 'compost' };
  if (inRect(x, y, BARREL)) return { kind: 'barrel' };
  if (inRect(x, y, HIVE)) return { kind: 'hive' };
  for (const row of seedRows) if (inRect(x, y, row.rect)) return { kind: 'seed', key: row.key };
  for (const slot of toolSlots) if (inRect(x, y, slot.rect)) return { kind: 'tool', key: slot.key };
  for (const card of questCards) if (inRect(x, y, card.rect)) return { kind: 'quest', index: card.index };
  if (inRect(x, y, { x: 1130, y: 608, w: 118, h: 48 })) return { kind: 'endday' };
  if (inRect(x, y, { x: 1000, y: 608, w: 118, h: 48 })) return { kind: 'sell' };
  if (inRect(x, y, { x: 1232, y: 12, w: 36, h: 36 })) return { kind: 'mute' };
  return { kind: 'none' };
}
