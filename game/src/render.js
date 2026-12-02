// Bloomroof — all canvas drawing: sky, skyline, rooftop, planters, crops,
// HUD, season calendar, seed + harvest inventory, toolbar and screens.

import {
  CROPS, CROP_MAP, NEIGHBOURS, SEASONS, TOOLS, TOOL_MAP, W, H,
  DAYS_PER_SEASON, TOTAL_DAYS, sellPrice,
} from './config.js';
import { BARREL, COMPOST_BIN, HIVE, LAYOUT, PLOT_H, PLOT_W, plotRect } from './world.js';
import { basketCount, basketValue, dayInSeason, isRipe, seasonIndexOf, seasonOf } from './state.js';

// Rects the input layer hit-tests against; refreshed on every draw.
export const ui = { seedRows: [], toolSlots: [], questCards: [] };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function skyColor(state) {
  if (state.night) return '#1b2340';
  return SEASONS[seasonIndexOf(state)].sky;
}

/** One plant, drawn at growth stage 0..3 inside a planter rect. */
export function drawPlant(ctx, cropKey, growth, cx, baseY, size) {
  const crop = CROP_MAP[cropKey];
  const stage = growth <= 0 ? 0 : growth >= crop.days ? 3 : growth === 1 ? 1 : 2;
  const s = size / 40;
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  if (stage === 0) {
    // Sprout: two small leaves.
    ctx.fillStyle = '#66bb6a';
    ctx.beginPath(); ctx.ellipse(cx - 6 * s, baseY - 8 * s, 7 * s, 4 * s, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 6 * s, baseY - 8 * s, 7 * s, 4 * s, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx, baseY - 10 * s); ctx.stroke();
  } else {
    const h = stage === 1 ? 22 : stage === 2 ? 30 : 34;
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx, baseY - h * s); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-12, -12, 9], [12, -14, 9], [0, -22, 10], [-8, -26, 7], [9, -24, 7]]) {
      ctx.beginPath(); ctx.arc(cx + dx * s, baseY + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
    if (stage === 2) {
      ctx.fillStyle = '#fff';
      for (const [dx, dy] of [[-10, -26], [8, -30], [0, -18]]) {
        ctx.beginPath(); ctx.arc(cx + dx * s, baseY + dy * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-11, -14], [10, -18], [0, -28], [-4, -8], [12, -8]]) {
        ctx.beginPath(); ctx.arc(cx + dx * s, baseY + dy * s, 5 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath(); ctx.arc(cx + (dx - 1.5) * s, baseY + (dy - 1.5) * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = crop.fruit;
      }
    }
  }
}

/** A watering can, drawn at (x, y) — used in the toolbar and in the gardener's hand. */
function drawCan(ctx, x, y, s, color = '#3f8cff') {
  ctx.fillStyle = color;
  rr(ctx, x, y, 34 * s, 24 * s, 6 * s); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 34 * s, y + 4 * s); ctx.lineTo(x + 48 * s, y - 6 * s); ctx.lineTo(x + 50 * s, y - 2 * s); ctx.lineTo(x + 36 * s, y + 10 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b6fd6';
  ctx.beginPath(); ctx.arc(x + 50 * s, y - 4 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.arc(x + 2 * s, y + 12 * s, 9 * s, Math.PI * 0.6, Math.PI * 1.5); ctx.stroke();
  ctx.fillStyle = '#7ec8ff';
  ctx.fillRect(x + 8 * s, y + 4 * s, 18 * s, 5 * s);
}

function drawSkyline(ctx, state) {
  const sky = skyColor(state);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 240);
  // Sun or moon.
  if (state.night) {
    ctx.fillStyle = '#fdf6d8';
    ctx.beginPath(); ctx.arc(1120, 46, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.arc(1112, 40, 5, 0, Math.PI * 2); ctx.arc(1128, 52, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(1120, 46, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,77,0.7)'; ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(1120 + Math.cos(a) * 34, 46 + Math.sin(a) * 34);
      ctx.lineTo(1120 + Math.cos(a) * 44, 46 + Math.sin(a) * 44);
      ctx.stroke();
    }
  }
  // City towers.
  ctx.fillStyle = state.night ? '#232c4d' : '#8fa8c8';
  const towers = [[40, 150, 70, 90], [130, 120, 56, 120], [210, 160, 80, 80], [640, 140, 64, 100], [730, 165, 90, 75], [850, 130, 60, 110], [990, 155, 76, 85]];
  for (const [x, y, w, h] of towers) {
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = state.night ? '#ffd94d' : '#5b7ba6';
    for (let wy = y + 12; wy < y + h - 8; wy += 18) {
      for (let wx = x + 10; wx < x + w - 10; wx += 20) {
        if (state.night && ((wx + wy) % 40 === 0)) ctx.fillRect(wx, wy, 7, 9);
        else if (!state.night) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(wx, wy, 7, 9); ctx.fillStyle = '#5b7ba6'; }
      }
    }
    ctx.fillStyle = state.night ? '#232c4d' : '#8fa8c8';
  }
  // Rooftop floor.
  ctx.fillStyle = state.night ? '#3a3348' : '#b08968';
  ctx.fillRect(0, 240, W, 480);
  ctx.fillStyle = state.night ? '#453e58' : '#c49a76';
  for (let x = 0; x < W; x += 64) ctx.fillRect(x, 240, 2, 480);
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(20,28,20,0.82)';
  rr(ctx, 0, 0, W, 64, 0); ctx.fill();
  text(ctx, '🌱 BLOOMROOF', 16, 22, 24, '#aee9a0');
  text(ctx, 'a rooftop garden', 16, 46, 12, '#cfe8c9', 'normal');
  text(ctx, `🪙 ${state.coins}c`, 300, 32, 20, '#ffd94d');
  const season = SEASONS[seasonIndexOf(state)];
  text(ctx, `${season.name} · Day ${state.day}/${TOTAL_DAYS} (day ${dayInSeason(state)}/5)`, 460, 22, 17, '#fff');
  text(ctx, `${state.weather}${state.night ? ' · Night' : ''}   ★ ${state.stars}   Score ${state.score}`, 460, 46, 14, '#d7e8d2', 'normal');
  text(ctx, `🐝 ${state.bees} bees`, 900, 22, 16, '#ffe08a');
  text(ctx, `🧺 ${basketCount(state)} crops · ${basketValue(state)}c`, 900, 46, 14, '#ffe08a', 'normal');
  text(ctx, state.muted ? '🔇' : '🔊', 1250, 30, 20, '#fff', 'bold', 'center');
}

function drawCalendar(ctx, state) {
  const { x, y, w, h } = LAYOUT.calendar;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  text(ctx, 'SEASON CALENDAR', x + 12, y + h / 2, 13, '#4a6b3a');
  let cx = x + 140;
  const cw = 42;
  for (let s = 0; s < 4; s++) {
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dayNo = s * DAYS_PER_SEASON + d + 1;
      const isNow = dayNo === state.day;
      const isPast = dayNo < state.day;
      ctx.fillStyle = isNow ? SEASONS[s].color : isPast ? '#dfe8d8' : SEASONS[s].light;
      rr(ctx, cx, y + 7, cw - 4, h - 14, 6); ctx.fill();
      ctx.strokeStyle = isNow ? '#2e5d23' : '#b9cbb2'; ctx.lineWidth = isNow ? 2.5 : 1;
      rr(ctx, cx, y + 7, cw - 4, h - 14, 6); ctx.stroke();
      text(ctx, String(d + 1), cx + (cw - 4) / 2, y + h / 2, 13, isNow ? '#fff' : '#3c5a34', 'bold', 'center');
      cx += cw;
    }
    text(ctx, SEASONS[s].name, cx + 4, y + h / 2, 11, '#6b7f63', 'normal');
    cx += 58;
  }
}

function drawSidebar(ctx, state) {
  const { x, y, w, h } = LAYOUT.sidebar;
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  text(ctx, '🌾 SEEDS  (click to pick)', x + 12, y + 18, 13, '#4a6b3a');
  text(ctx, 'B = buy 1 seed', x + 12, y + 38, 11, '#7a8a72', 'normal');
  ui.seedRows = [];
  let sy = y + 52;
  for (const crop of CROPS) {
    const row = { x: x + 8, y: sy, w: w - 16, h: 34 };
    const sel = state.selectedSeed === crop.key;
    ctx.fillStyle = sel ? '#dcefd2' : '#f4f8f1';
    rr(ctx, row.x, row.y, row.w, row.h, 8); ctx.fill();
    if (sel) { ctx.strokeStyle = '#4a8b3a'; ctx.lineWidth = 2; rr(ctx, row.x, row.y, row.w, row.h, 8); ctx.stroke(); }
    text(ctx, crop.emoji, row.x + 8, row.y + 18, 18, '#000');
    text(ctx, crop.name, row.x + 34, row.y + 12, 12, '#2c4a26');
    text(ctx, `♥ ${crop.loves}`, row.x + 34, row.y + 27, 10, '#8a6d3b', 'normal');
    text(ctx, `×${state.seeds[crop.key]}`, row.x + row.w - 58, row.y + 18, 13, '#2c4a26', 'bold', 'right');
    text(ctx, `${crop.seed}c`, row.x + row.w - 8, row.y + 18, 12, '#b8860b', 'bold', 'right');
    ui.seedRows.push({ key: crop.key, rect: row });
    sy += 38;
  }
  const by = y + 52 + CROPS.length * 38 + 6;
  text(ctx, '🧺 HARVEST BASKET  (S = sell)', x + 12, by, 13, '#4a6b3a');
  let hy = by + 20;
  let any = false;
  for (const crop of CROPS) {
    if (state.basket[crop.key] > 0) {
      any = true;
      text(ctx, `${crop.emoji} ${crop.name} ×${state.basket[crop.key]}`, x + 14, hy, 13, '#2c4a26', 'normal');
      text(ctx, `${state.basket[crop.key] * sellPrice(crop.key, seasonOf(state))}c`, x + w - 14, hy, 13, '#b8860b', 'bold', 'right');
      hy += 20;
    }
  }
  if (!any) text(ctx, 'empty — harvest ripe crops', x + 14, hy, 12, '#8a9a82', 'normal');
  const fy = y + h - 44;
  ctx.fillStyle = '#eef3ea';
  rr(ctx, x + 8, fy, w - 16, 36, 8); ctx.fill();
  text(ctx, `🍂 Compost ${state.compost}   🛢️ Rain ${state.barrel}   🐝 ${state.bees}`, x + 14, fy + 18, 12, '#3c5a34');
}

function drawGarden(ctx, state) {
  const g = LAYOUT.garden;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  rr(ctx, g.x, g.y, g.w, g.h, 12); ctx.fill();
  // Rooftop objects: compost bin, rain barrel, beehive.
  drawObject(ctx, COMPOST_BIN, '🍂', 'COMPOST', `${state.compost}`, '#8d6e63');
  drawObject(ctx, BARREL, '🛢️', 'RAIN BARREL', `${state.barrel}`, '#5d8aa8');
  drawObject(ctx, HIVE, '🐝', 'BEEHIVE', `${state.bees} bees`, '#d9a441');
  // Gardener holding the watering can, standing on the garden's top strip.
  const gx = 640, gy = 204;
  ctx.fillStyle = '#e8b04b';
  ctx.beginPath(); ctx.arc(gx + 14, gy - 34, 11, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#4a8b3a';
  ctx.fillRect(gx + 4, gy - 24, 20, 24); // body
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(gx + 2, gy, 9, 12); ctx.fillRect(gx + 17, gy, 9, 12); // legs
  if (state.tool === 'can') drawCan(ctx, gx + 24, gy - 22, 0.8);
  text(ctx, state.tool === 'can' ? 'you, can in hand' : 'you', gx + 62, gy - 12, 10, '#fff', 'normal', 'left');
  // Planters.
  for (let i = 0; i < 20; i++) {
    const r = plotRect(i);
    const plot = state.plots[i];
    const ripe = isRipe(plot);
    ctx.fillStyle = ripe ? '#fff3c4' : '#6b4a2f';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.fillStyle = plot.wilted ? '#8a7a5a' : plot.water > 0 ? '#4a3520' : '#7a5a3a';
    rr(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 6); ctx.fill();
    if (plot.crop) {
      drawPlant(ctx, plot.crop, plot.growth, r.x + r.w / 2, r.y + r.h - 12, 40);
      if (ripe) {
        ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2.5;
        rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8); ctx.stroke();
        text(ctx, 'RIPE!', r.x + r.w - 8, r.y + 14, 11, '#7a5a00', 'bold', 'right');
      }
      if (plot.wilted) text(ctx, '🥀 wilted', r.x + r.w / 2, r.y + 16, 11, '#fff', 'bold', 'center');
      if (plot.water > 0 && !ripe) {
        ctx.fillStyle = '#7ec8ff';
        for (const [dx, dy] of [[-40, 8], [40, 10]]) {
          ctx.beginPath(); ctx.arc(r.x + r.w / 2 + dx, r.y + dy, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
      text(ctx, `${CROP_MAP[plot.crop].name} ${plot.growth}/${CROP_MAP[plot.crop].days}`, r.x + 8, r.y + r.h - 8, 10, '#e8dcc8', 'normal');
    } else {
      text(ctx, 'empty bed', r.x + r.w / 2, r.y + r.h / 2, 12, 'rgba(255,255,255,0.45)', 'normal', 'center');
    }
    if (plot.pigeon) {
      text(ctx, '🐦', r.x + r.w - 22, r.y + 26, 24, '#000', 'bold', 'center');
      text(ctx, 'pigeon!', r.x + r.w / 2, r.y + 16, 11, '#fff', 'bold', 'center');
    }
    if (state.selectedPlot === i) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 9); ctx.stroke();
    }
    if (state.hoverPlot === i) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 9); ctx.stroke();
    }
  }
  // Bees in flight.
  for (let b = 0; b < state.bees; b++) {
    const bx = 900 + ((b * 97 + state.day * 13) % 300);
    const by = 160 + ((b * 53) % 60) + Math.sin((state.day + b) * 1.7) * 6;
    text(ctx, '🐝', bx, by, 14, '#000', 'bold', 'center');
  }
  // Fireflies at night.
  if (state.night) {
    ctx.fillStyle = '#ffe66d';
    for (let f = 0; f < 14; f++) {
      const fx = 260 + ((f * 173 + state.day * 29) % 980);
      const fy = 150 + ((f * 89) % 400);
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(f * 2.3 + state.day);
      ctx.beginPath(); ctx.arc(fx, fy, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Rain streaks.
  if (state.weather === 'Rainy' && !state.night) {
    ctx.strokeStyle = 'rgba(174,216,255,0.8)'; ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = 250 + ((i * 137) % 1000);
      const ry = 130 + ((i * 61 + state.day * 7) % 440);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 16); ctx.stroke();
    }
  }
  // Particles (water drops, sparkles).
  for (const p of state.particles) {
    const r = plotRect(p.plot);
    ctx.globalAlpha = Math.max(0, 1 - p.t / 40);
    text(ctx, p.glyph, r.x + r.w / 2, r.y + r.h / 2 - p.t, 22, '#000', 'bold', 'center');
  }
  ctx.globalAlpha = 1;
}

function drawObject(ctx, rect, glyph, label, value, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10); ctx.fill();
  ctx.fillStyle = color;
  rr(ctx, rect.x, rect.y, rect.w, 20, 10); ctx.fill();
  text(ctx, label, rect.x + rect.w / 2, rect.y + 10, 10, '#fff', 'bold', 'center');
  text(ctx, glyph, rect.x + rect.w / 2, rect.y + 38, 22, '#000', 'bold', 'center');
  text(ctx, String(value), rect.x + rect.w / 2, rect.y + 60, 12, '#3c5a34', 'bold', 'center');
}

function drawToolbar(ctx, state) {
  const { x, y, w, h } = LAYOUT.toolbar;
  ctx.fillStyle = 'rgba(20,28,20,0.82)';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ui.toolSlots = [];
  let tx = x + 12;
  for (const tool of TOOLS) {
    const slot = { x: tx, y: y + 5, w: 118, h: 36 };
    const sel = state.tool === tool.key;
    ctx.fillStyle = sel ? '#aee9a0' : 'rgba(255,255,255,0.14)';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 8); ctx.fill();
    if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; rr(ctx, slot.x, slot.y, slot.w, slot.h, 8); ctx.stroke(); }
    if (tool.key === 'can') drawCan(ctx, slot.x + 8, slot.y + 8, 0.55);
    else text(ctx, { trowel: '🌱', basket: '🧺', shears: '✂️', net: '🕸️' }[tool.key], slot.x + 20, slot.y + 19, 18, '#000', 'bold', 'center');
    text(ctx, tool.name, slot.x + (tool.key === 'can' ? 40 : 34), slot.y + 11, 11, sel ? '#1d3a17' : '#fff');
    text(ctx, `[${tool.hotkey}] ${tool.hint}`, slot.x + (tool.key === 'can' ? 40 : 34), slot.y + 26, 9, sel ? '#3c5a34' : '#cfe8c9', 'normal');
    ui.toolSlots.push({ key: tool.key, rect: slot });
    tx += 126;
  }
  // Sell + End Day buttons.
  ctx.fillStyle = '#e8b04b';
  rr(ctx, 1000, y + 5, 118, 36, 8); ctx.fill();
  text(ctx, `Sell 🧺 ${basketValue(state)}c`, 1059, y + 23, 13, '#4a3200', 'bold', 'center');
  ctx.fillStyle = '#4a8b3a';
  rr(ctx, 1130, y + 5, 118, 36, 8); ctx.fill();
  text(ctx, 'End Day ⏭ [Space]', 1189, y + 23, 13, '#fff', 'bold', 'center');
  // Message line.
  text(ctx, state.message, x + 12, y + h - 7, 12, '#ffe08a', 'normal');
}

function drawQuests(ctx, state) {
  const { x, y, w, h } = LAYOUT.quests;
  ui.questCards = [];
  text(ctx, '🏠 NEIGHBOURS:', x + 4, y + h / 2, 13, '#fff');
  let qx = x + 130;
  state.quests.forEach((q, i) => {
    const n = NEIGHBOURS.find((nn) => nn.key === q.neighbour);
    const card = { x: qx, y: y + 2, w: 340, h: h - 4 };
    ctx.fillStyle = q.done ? 'rgba(174,233,160,0.85)' : 'rgba(255,255,255,0.92)';
    rr(ctx, card.x, card.y, card.w, card.h, 8); ctx.fill();
    const have = state.basket[q.crop];
    text(ctx, `${n.face} ${n.name} (${n.flat}) wants ${q.qty}× ${CROP_MAP[q.crop].name} ${CROP_MAP[q.crop].emoji}`, card.x + 10, card.y + 13, 12, '#2c4a26');
    text(ctx, q.done ? '✅ done!' : `have ${have}/${q.qty} · +${q.reward}c ★ — click to deliver`, card.x + 10, card.y + 30, 11, q.done ? '#2e7d32' : '#7a5a00', 'normal');
    ui.questCards.push({ index: i, rect: card });
    qx += 352;
  });
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,18,10,0.72)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '🌱 BLOOMROOF', W / 2, 170, 64, '#aee9a0', 'bold', 'center');
  text(ctx, 'A rooftop garden above the city', W / 2, 220, 22, '#fff', 'normal', 'center');
  text(ctx, 'Plant seeds in the 20 rooftop beds, water them every day, and let the', W / 2, 280, 17, '#d7e8d2', 'normal', 'center');
  text(ctx, 'bees do their work. Sell the harvest, feed your neighbours, and', W / 2, 306, 17, '#d7e8d2', 'normal', 'center');
  text(ctx, 'keep the pigeons off your crops — for 20 days, through all 4 seasons.', W / 2, 332, 17, '#d7e8d2', 'normal', 'center');
  text(ctx, '🖱️ Click a tool, then a bed   ·   1–5 tools   ·   B buy seed   ·   S sell   ·   Space end day', W / 2, 400, 15, '#ffe08a', 'normal', 'center');
  text(ctx, '▶  Press Enter or click to start', W / 2, 470, 20, '#fff', 'bold', 'center');
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10,18,10,0.78)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '🌇 The rooftop rests', W / 2, 180, 48, '#aee9a0', 'bold', 'center');
  text(ctx, `20 days, ${state.stats.harvested} crops harvested, ${state.stats.questsDone} neighbours fed, ${state.stats.pigeonsShooed} pigeons shooed.`, W / 2, 250, 18, '#fff', 'normal', 'center');
  text(ctx, `Coins earned ${state.stats.earned}c  ·  Stars ★${state.stars}  ·  Final score ${state.score}`, W / 2, 300, 20, '#ffd94d', 'bold', 'center');
  const verdict = state.stars >= 6 ? 'Master Rooftop Gardener! 🏆' : state.stars >= 3 ? 'A fine harvest — the neighbours approve. 🌻' : 'A quiet season. Plant bolder next spring! 🌱';
  text(ctx, verdict, W / 2, 360, 20, '#fff', 'normal', 'center');
  text(ctx, 'Press Enter to garden again', W / 2, 430, 17, '#ffe08a', 'normal', 'center');
}

/** Draw the whole game for the current state. */
export function draw(ctx, state) {
  drawSkyline(ctx, state);
  drawHud(ctx, state);
  drawCalendar(ctx, state);
  drawSidebar(ctx, state);
  drawGarden(ctx, state);
  drawToolbar(ctx, state);
  drawQuests(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'over') drawGameOver(ctx, state);
}
