// Bloomroof — boot: one canvas, one loop. With ?shot=<kind>&seed=N it draws
// a single deterministic frame for a screenshot and stops; without it, it
// runs the playable game with title screen, play, and game-over.

import { W, H } from './config.js';
import { makeState, tickParticles } from './state.js';
import { draw } from './render.js';
import { makeAudio } from './audio.js';
import { attachInput } from './input.js';
import { buildShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(window.location.search);
const shotKind = params.get('shot');
const seed = Number(params.get('seed') || '1');

if (shotKind) {
  // Screenshot mode: build the staged scene, draw once, stop. Hide the page
  // help line so the 1280x720 frame is only the game itself.
  const help = document.querySelector('.help');
  if (help) help.style.display = 'none';
  const state = buildShotScene(shotKind, Number.isFinite(seed) ? seed : 1);
  tickParticles(state);
  draw(ctx, state);
  document.title = `shot-ready:${shotKind}`;
} else {
  const state = makeState(seed);
  const sfx = makeAudio();
  attachInput(canvas, state, sfx);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(100, now - last);
    last = now;
    if (state.messageTimer > 0) state.messageTimer--;
    tickParticles(state);
    // Bees drift: redraw keeps them moving.
    draw(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
