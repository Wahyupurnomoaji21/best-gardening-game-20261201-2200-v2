// Bloomroof — mouse + keyboard input: tools, seeds, beds, quests, buttons.

import { CROPS, TOOLS } from './config.js';
import { hitTest, plotRect } from './world.js';
import { ui } from './render.js';
import {
  buySeed, deliverQuest, endDay, makeState, say, sellBasket,
  useCompostOnPlot, useToolOnPlot,
} from './state.js';

/** Wire canvas + keyboard to the state. `sfx` is the audio api. */
export function attachInput(canvas, state, sfx) {
  function canvasPos(event) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - r.left) / r.width) * canvas.width,
      y: ((event.clientY - r.top) / r.height) * canvas.height,
    };
  }

  function startGame() {
    if (state.phase === 'title') {
      state.phase = 'play';
      sfx.day();
      say(state, 'Day 1 — plant something, then water it!');
    } else if (state.phase === 'over') {
      const fresh = makeState(state.seed + 1);
      Object.assign(state, fresh);
      state.phase = 'play';
      sfx.day();
    }
  }

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = canvasPos(event);
    const hit = hitTest(x, y, ui.seedRows, ui.toolSlots, ui.questCards);
    state.hoverPlot = hit.kind === 'plot' ? hit.index : -1;
  });

  canvas.addEventListener('click', (event) => {
    sfx.ensure();
    if (state.phase !== 'play') { startGame(); return; }
    const { x, y } = canvasPos(event);
    const hit = hitTest(x, y, ui.seedRows, ui.toolSlots, ui.questCards);
    if (hit.kind === 'plot') {
      const done = useToolOnPlot(state, hit.index);
      if (done) {
        if (state.tool === 'can') sfx.water();
        else if (state.tool === 'trowel') sfx.plant();
        else if (state.tool === 'basket') { sfx.harvest(); sfx.coin(); }
        else if (state.tool === 'net') sfx.pigeon();
      } else sfx.error();
      return;
    }
    if (hit.kind === 'seed') {
      state.selectedSeed = hit.key;
      state.tool = 'trowel';
      say(state, `Selected ${CROPS.find((c) => c.key === hit.key).name} — click a bed to plant.`);
      return;
    }
    if (hit.kind === 'tool') {
      state.tool = hit.key;
      say(state, `${TOOLS.find((t) => t.key === hit.key).name} ready.`);
      return;
    }
    if (hit.kind === 'compost') {
      if (state.selectedPlot >= 0) {
        const done = useCompostOnPlot(state, state.selectedPlot);
        if (done) sfx.plant(); else sfx.error();
      } else say(state, 'Click a bed first, then the compost bin to feed it.');
      return;
    }
    if (hit.kind === 'barrel') {
      say(state, state.barrel > 0 ? `Rain barrel holds ${state.barrel} charges — rain fills it for free.` : 'Rain barrel is empty — it fills when it rains.');
      return;
    }
    if (hit.kind === 'hive') {
      say(state, `${state.bees} bees live here — each pollinates a bed every night. Plant Night Lavender to attract more.`);
      return;
    }
    if (hit.kind === 'quest') {
      const done = deliverQuest(state, hit.index);
      if (done) { sfx.coin(); sfx.harvest(); } else sfx.error();
      return;
    }
    if (hit.kind === 'sell') {
      const done = sellBasket(state);
      if (done) sfx.coin(); else sfx.error();
      return;
    }
    if (hit.kind === 'endday') {
      endDay(state);
      sfx.day();
      return;
    }
    if (hit.kind === 'mute') {
      state.muted = !state.muted;
      sfx.muted = state.muted;
      return;
    }
  });

  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    if (state.phase !== 'play') {
      if (k === 'enter' || k === ' ') { event.preventDefault(); startGame(); }
      return;
    }
    if (k >= '1' && k <= '5') {
      state.tool = TOOLS[Number(k) - 1].key;
      return;
    }
    if (k === 'b') { if (buySeed(state)) sfx.coin(); else sfx.error(); return; }
    if (k === 's') { if (sellBasket(state)) sfx.coin(); else sfx.error(); return; }
    if (k === ' ') { event.preventDefault(); endDay(state); sfx.day(); return; }
    if (k === 'm') { state.muted = !state.muted; sfx.muted = state.muted; return; }
    if (k === 'c' && state.selectedPlot >= 0) { if (useCompostOnPlot(state, state.selectedPlot)) sfx.plant(); else sfx.error(); return; }
    if (k.startsWith('arrow')) {
      event.preventDefault();
      let idx = state.selectedPlot < 0 ? 0 : state.selectedPlot;
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      if (k === 'arrowleft') idx = row * 5 + (col + 4) % 5;
      if (k === 'arrowright') idx = row * 5 + (col + 1) % 5;
      if (k === 'arrowup') idx = ((row + 3) % 4) * 5 + col;
      if (k === 'arrowdown') idx = ((row + 1) % 4) * 5 + col;
      state.selectedPlot = idx;
      state.hoverPlot = idx;
      return;
    }
    if (k === 'enter' && state.selectedPlot >= 0) {
      const done = useToolOnPlot(state, state.selectedPlot);
      if (done) sfx.plant(); else sfx.error();
    }
  });

  // Keep hoverPlot accurate for keyboard users.
  canvas.addEventListener('mouseleave', () => { state.hoverPlot = -1; });
}

export { plotRect };
