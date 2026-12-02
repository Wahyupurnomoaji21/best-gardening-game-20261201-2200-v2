// Bloomroof — deterministic screenshot scenes:
//   ?shot=roof|watering|harvest|night&seed=N — one frame, then stop.
// Every scene is built from the same state + render code the live game uses,
// so the shipped screenshots are real renders of the game's own code.

import { makeState } from './state.js';

/** Plant a crop in a bed at a given growth, for a staged screenshot. */
function stageBed(state, index, crop, growth, water, wilted = false, pigeon = false) {
  const bed = state.plots[index];
  bed.crop = crop;
  bed.growth = growth;
  bed.water = water;
  bed.wilted = wilted;
  bed.pigeon = pigeon;
}

/** Fill beds with a spread of crops at every growth stage. */
function fillGarden(state, seasonCrops) {
  const stages = [0, 1, 2, 3];
  for (let i = 0; i < 20; i++) {
    const crop = seasonCrops[i % seasonCrops.length];
    stageBed(state, i, crop, stages[i % stages.length], i % 3 === 0 ? 1 : 2);
  }
}

/** Build the world for a screenshot kind. Returns the ready-to-draw state. */
export function buildShotScene(kind, seed) {
  const state = makeState(seed);
  state.phase = 'play';
  state.messageTimer = 999;
  state.tool = 'can';
  state.selectedSeed = 'skyberry';
  state.selectedPlot = 7;

  if (kind === 'roof') {
    // Cover: Summer day 3, beds at every stage, can in hand, bees out, full HUD.
    state.day = 8; // summer, day 3 of the season
    state.weather = 'Sunny';
    state.coins = 186;
    state.score = 512;
    state.stars = 3;
    state.bees = 4;
    state.compost = 3;
    state.barrel = 2;
    state.message = 'Summer Day 3 — Moon Basil loves the sun (+50% sell price)!';
    fillGarden(state, ['skyberry', 'moonbasil', 'suntomato', 'emberchili', 'nightlavender']);
    stageBed(state, 11, 'moonbasil', 2, 1, false, true); // one pigeon for drama
    state.basket.skyberry = 4;
    state.basket.moonbasil = 2;
    state.basket.suntomato = 1;
    state.stats.harvested = 7;
    state.stats.earned = 96;
  } else if (kind === 'watering') {
    // Spring morning: can in hand, fresh sprouts, rain barrel full, rain coming.
    state.day = 2;
    state.weather = 'Rainy';
    state.coins = 64;
    state.score = 120;
    state.stars = 1;
    state.bees = 2;
    state.compost = 1;
    state.barrel = 4;
    state.message = 'Spring Day 2 — rain is coming! Water the sprouts before it pours.';
    fillGarden(state, ['skyberry', 'cloudkale', 'moonbasil']);
    state.basket.cloudkale = 2;
    state.stats.harvested = 2;
  } else if (kind === 'harvest') {
    // Autumn: many ripe beds glowing, basket full, a quest ready to deliver.
    state.day = 13; // autumn, day 3
    state.weather = 'Sunny';
    state.coins = 248;
    state.score = 864;
    state.stars = 5;
    state.bees = 5;
    state.compost = 2;
    state.barrel = 1;
    state.tool = 'basket';
    state.message = 'Autumn Day 3 — Sun Tomatoes pay +50% today. Harvest them all!';
    for (let i = 0; i < 20; i++) {
      const crop = ['suntomato', 'nightlavender', 'emberchili'][i % 3];
      stageBed(state, i, crop, i % 4 === 0 ? 2 : 4, 1);
    }
    state.basket.suntomato = 6;
    state.basket.nightlavender = 3;
    state.basket.emberchili = 2;
    state.quests[0].qty = 2;
    state.stats.harvested = 19;
    state.stats.earned = 310;
  } else if (kind === 'night') {
    // Winter night: fireflies, Night Lavender blooming, bees home, calendar on Winter.
    state.day = 17; // winter, day 2
    state.weather = 'Cloudy';
    state.night = true;
    state.coins = 142;
    state.score = 640;
    state.stars = 4;
    state.bees = 3;
    state.compost = 2;
    state.barrel = 0;
    state.message = 'Winter Night — fireflies over the lavender. The bees are asleep.';
    for (let i = 0; i < 20; i++) {
      const crop = ['nightlavender', 'cloudkale', 'skyberry'][i % 3];
      stageBed(state, i, crop, i % 3 === 0 ? 4 : i % 3, 0);
    }
    state.basket.nightlavender = 5;
    state.basket.cloudkale = 2;
    state.stats.harvested = 12;
  } else {
    // Unknown kind: a plain mid-game garden.
    state.day = 6;
    state.weather = 'Sunny';
    fillGarden(state, ['skyberry', 'moonbasil', 'cloudkale']);
  }
  return state;
}
