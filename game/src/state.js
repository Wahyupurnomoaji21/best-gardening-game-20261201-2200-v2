// Bloomroof — game state and rules: planting, watering, bees, compost,
// pigeons, the market, neighbour quests, and the day/season clock.

import {
  CROPS, CROP_MAP, NEIGHBOURS, PLOT_COUNT, START_BEES, START_COINS,
  START_SEEDS, DAYS_PER_SEASON, TOTAL_DAYS, PIGEON_CHANCE, RAIN_CHANCE,
  MAX_BEES, sellPrice,
} from './config.js';
import { mulberry32, randInt, randPick, shuffled } from './rng.js';

export function emptyPlot() {
  return { crop: null, growth: 0, water: 0, dryDays: 0, wilted: false, pigeon: false, fed: false };
}

export function makeState(seed = 1) {
  const rng = mulberry32(seed);
  const state = {
    seed,
    rng,
    phase: 'title', // title | play | over
    day: 1,
    weather: 'Sunny',
    coins: START_COINS,
    stars: 0,
    score: 0,
    seeds: { ...START_SEEDS },
    basket: Object.fromEntries(CROPS.map((c) => [c.key, 0])),
    compost: 1,
    barrel: 0, // rainwater charges; rain fills it, it never runs the game dry
    bees: START_BEES,
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    tool: 'can',
    selectedSeed: 'skyberry',
    selectedPlot: -1,
    hoverPlot: -1,
    quests: [],
    message: 'Welcome to Bloomroof! Plant seeds, water daily, keep the bees happy.',
    messageTimer: 0,
    night: false,
    muted: false,
    particles: [],
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, questsDone: 0, pigeonsShooed: 0 },
  };
  state.quests = freshQuests(state);
  return state;
}

export function seasonIndexOf(state) {
  return Math.min(3, Math.floor((state.day - 1) / DAYS_PER_SEASON));
}

export function seasonOf(state) {
  return ['spring', 'summer', 'autumn', 'winter'][seasonIndexOf(state)];
}

export function dayInSeason(state) {
  return ((state.day - 1) % DAYS_PER_SEASON) + 1;
}

export function isRipe(plot) {
  return plot.crop !== null && plot.growth >= CROP_MAP[plot.crop].days && !plot.wilted;
}

export function basketCount(state) {
  return Object.values(state.basket).reduce((a, b) => a + b, 0);
}

export function basketValue(state) {
  const season = seasonOf(state);
  return CROPS.reduce((sum, c) => sum + state.basket[c.key] * sellPrice(c.key, season), 0);
}

export function say(state, text) {
  state.message = text;
  state.messageTimer = 240;
}

function freshQuests(state) {
  const crops = shuffled(state.rng, CROPS);
  return NEIGHBOURS.map((n, i) => {
    const crop = crops[i];
    return {
      neighbour: n.key,
      crop: crop.key,
      qty: randInt(state.rng, 2, 3),
      reward: crop.sell * 2 + randInt(state.rng, 4, 10),
      stars: 1,
      done: false,
    };
  });
}

/** Use the current tool on a plot. Returns true when something happened. */
export function useToolOnPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return false;
  state.selectedPlot = index;
  if (state.tool === 'can') {
    if (plot.crop === null) { say(state, 'Nothing planted here yet — grab the trowel first.'); return false; }
    if (plot.water >= 2) { say(state, 'This bed is soaked already.'); return false; }
    plot.water = 2;
    plot.dryDays = 0;
    state.stats.watered++;
    burst(state, index, '💧');
    say(state, `Watered the ${CROP_MAP[plot.crop].name}. It will grow tonight.`);
    return true;
  }
  if (state.tool === 'trowel') {
    if (plot.crop !== null) { say(state, 'This bed is taken — clear it with shears first.'); return false; }
    const seed = state.selectedSeed;
    if (state.seeds[seed] <= 0) { say(state, `No ${CROP_MAP[seed].name} seeds left — buy more at the stall (B).`); return false; }
    state.seeds[seed]--;
    plot.crop = seed;
    plot.growth = 0;
    plot.water = 0;
    plot.dryDays = 0;
    plot.wilted = false;
    plot.fed = false;
    state.stats.planted++;
    burst(state, index, '🌱');
    say(state, `Planted ${CROP_MAP[seed].name}. Water it today or it will not grow.`);
    return true;
  }
  if (state.tool === 'basket') {
    if (!isRipe(plot)) {
      if (plot.crop === null) say(state, 'Empty bed — nothing to pick.');
      else if (plot.wilted) say(state, 'Wilted! Clear it with shears to make compost.');
      else say(state, `${CROP_MAP[plot.crop].name} is not ripe yet (${plot.growth}/${CROP_MAP[plot.crop].days} days).`);
      return false;
    }
    const crop = plot.crop;
    state.basket[crop]++;
    state.stats.harvested++;
    if (crop === 'nightlavender' && state.bees < MAX_BEES) {
      state.bees++;
      say(state, `Harvested Night Lavender! Its scent drew a new bee to the hive (${state.bees} bees).`);
    } else {
      say(state, `Picked a ripe ${CROP_MAP[crop].name} — into the basket it goes.`);
    }
    burst(state, index, '✨');
    state.plots[index] = emptyPlot();
    return true;
  }
  if (state.tool === 'shears') {
    if (plot.crop === null && !plot.pigeon) { say(state, 'Nothing to clear here.'); return false; }
    if (plot.crop !== null) {
      state.compost++;
      say(state, `Cleared the bed — +1 compost (now ${state.compost}). Compost feeds a bed instantly.`);
    }
    state.plots[index] = emptyPlot();
    return true;
  }
  if (state.tool === 'net') {
    if (!plot.pigeon) { say(state, 'No pigeon here — they only land on planted beds.'); return false; }
    plot.pigeon = false;
    state.stats.pigeonsShooed++;
    burst(state, index, '🕊️');
    say(state, 'Shooed the pigeon away! The bed can grow again.');
    return true;
  }
  return false;
}

/** Spread compost on a plot: instant +1 growth, once a day per bed. */
export function useCompostOnPlot(state, index) {
  const plot = state.plots[index];
  if (state.compost <= 0) { say(state, 'Compost bin is empty — clear wilted beds with shears.'); return false; }
  if (plot.crop === null) { say(state, 'Compost only feeds a planted bed.'); return false; }
  if (plot.fed) { say(state, 'This bed already had compost today.'); return false; }
  state.compost--;
  plot.fed = true;
  if (plot.wilted) {
    plot.wilted = false;
    plot.dryDays = 0;
    say(state, 'Compost revived the wilted plant!');
  } else {
    plot.growth = Math.min(CROP_MAP[plot.crop].days, plot.growth + 1);
    say(state, `Compost fed the ${CROP_MAP[plot.crop].name} — it jumped a growth stage.`);
  }
  burst(state, index, '🍂');
  return true;
}

/** Buy one seed of the selected kind at the seed stall. */
export function buySeed(state) {
  const crop = CROP_MAP[state.selectedSeed];
  if (state.coins < crop.seed) { say(state, `Not enough coins for ${crop.name} seeds (${crop.seed}c). Sell your basket (S).`); return false; }
  state.coins -= crop.seed;
  state.seeds[state.selectedSeed]++;
  say(state, `Bought 1 ${crop.name} seed for ${crop.seed}c.`);
  return true;
}

/** Sell the whole basket at the rooftop market. */
export function sellBasket(state) {
  const value = basketValue(state);
  const count = basketCount(state);
  if (count === 0) { say(state, 'Basket is empty — harvest something first.'); return false; }
  state.coins += value;
  state.stats.earned += value;
  state.score += value;
  for (const c of CROPS) state.basket[c.key] = 0;
  say(state, `Sold ${count} crops at the market for ${value}c!`);
  return true;
}

/** Deliver a neighbour quest when the basket holds enough. */
export function deliverQuest(state, qi) {
  const q = state.quests[qi];
  if (!q || q.done) return false;
  if (state.basket[q.crop] < q.qty) {
    say(state, `${neighbourName(q.neighbour)} wants ${q.qty}× ${CROP_MAP[q.crop].name} — you have ${state.basket[q.crop]}.`);
    return false;
  }
  state.basket[q.crop] -= q.qty;
  state.coins += q.reward;
  state.stars += q.stars;
  state.score += q.reward + 50;
  state.stats.earned += q.reward;
  state.stats.questsDone++;
  q.done = true;
  say(state, `${neighbourName(q.neighbour)} is delighted! +${q.reward}c and ★${q.stars}.`);
  if (state.quests.every((x) => x.done)) {
    state.quests = freshQuests(state);
    say(state, 'All neighbours happy! Fresh requests pinned to the board.');
  }
  return true;
}

export function neighbourName(key) {
  return NEIGHBOURS.find((n) => n.key === key).name;
}

/** Roll the weather for a new day. Rain waters everything and fills the barrel. */
function rollWeather(state) {
  const r = state.rng();
  state.weather = r < RAIN_CHANCE ? 'Rainy' : r < 0.55 ? 'Sunny' : r < 0.8 ? 'Cloudy' : 'Windy';
  if (state.weather === 'Rainy') {
    state.barrel = Math.min(4, state.barrel + 2);
    for (const p of state.plots) if (p.crop) { p.water = 2; p.dryDays = 0; }
  }
}

/** End the day: crops grow, bees pollinate, pigeons may land, clock advances. */
export function endDay(state) {
  if (state.phase !== 'play') return;
  // Growth: watered beds grow; dry beds stall and may wilt.
  for (const plot of state.plots) {
    if (plot.crop === null || plot.wilted) continue;
    if (plot.pigeon) {
      plot.growth = Math.max(0, plot.growth - 1);
      continue;
    }
    if (plot.water > 0) {
      plot.growth = Math.min(CROP_MAP[plot.crop].days, plot.growth + 1);
      plot.water--;
    } else {
      plot.dryDays++;
      if (plot.dryDays >= 2) plot.wilted = true;
    }
    plot.fed = false;
  }
  // Bees: each bee gives one random planted bed a free growth step.
  const planted = state.plots.map((p, i) => (p.crop && !p.wilted && !p.pigeon ? i : -1)).filter((i) => i >= 0);
  for (let b = 0; b < state.bees && planted.length > 0; b++) {
    const i = randPick(state.rng, planted);
    const plot = state.plots[i];
    plot.growth = Math.min(CROP_MAP[plot.crop].days, plot.growth + 1);
  }
  // Pigeon may land on a random planted bed.
  if (state.rng() < PIGEON_CHANCE && planted.length > 0) {
    const i = randPick(state.rng, planted);
    state.plots[i].pigeon = true;
    say(state, 'A pigeon landed on a bed and is pecking at it! Shoo it with the net (5).');
  }
  state.day++;
  state.night = false;
  if (state.day > TOTAL_DAYS) {
    state.phase = 'over';
    state.score += state.stars * 50 + state.coins;
    say(state, 'The season is over — the rooftop rests until spring.');
  } else {
    rollWeather(state);
    if (state.weather === 'Rainy') say(state, `Day ${state.day} — rain! Every bed is watered and the barrel filled.`);
    else say(state, `Day ${state.day} — ${state.weather}. Water the beds that need it.`);
  }
  if (state.messageTimer > 0) state.messageTimer--;
}

export function burst(state, plotIndex, glyph) {
  state.particles.push({ plot: plotIndex, glyph, t: 0 });
}

export function tickParticles(state) {
  for (const p of state.particles) p.t += 1;
  state.particles = state.particles.filter((p) => p.t < 40);
}
