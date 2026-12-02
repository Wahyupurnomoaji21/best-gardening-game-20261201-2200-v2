// Bloomroof — rooftop garden game: data tables.
// Everything the game balances on lives here: the six rooftop crops, the five
// tools, the four seasons, the three neighbours and their quests.

export const W = 1280;
export const H = 720;
export const DAYS_PER_SEASON = 5;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT; // 20 days, then the season ends
export const PLOT_COLS = 5;
export const PLOT_ROWS = 4;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS; // 20 planters

export const SEASONS = [
  { key: 'spring', name: 'Spring', color: '#7ec850', light: '#bfe8a8', sky: '#aee3f5' },
  { key: 'summer', name: 'Summer', color: '#f2b705', light: '#ffe08a', sky: '#8fd4f7' },
  { key: 'autumn', name: 'Autumn', color: '#e07b39', light: '#f7c39a', sky: '#f2c184' },
  { key: 'winter', name: 'Winter', color: '#7fa8d9', light: '#c3d9f2', sky: '#c9d9ea' },
];

export const WEATHERS = ['Sunny', 'Cloudy', 'Rainy', 'Windy'];

// Crops: days to ripen, seed price, base sell price, favourite season (+50%),
// and the colour the plant is drawn in. All names are original.
export const CROPS = [
  { key: 'skyberry', name: 'Skyberry', days: 2, seed: 4, sell: 12, loves: 'spring', leaf: '#3f9e4d', fruit: '#ff4d6d', emoji: '🍓' },
  { key: 'cloudkale', name: 'Cloud Kale', days: 2, seed: 5, sell: 16, loves: 'winter', leaf: '#5da864', fruit: '#7ed491', emoji: '🥬' },
  { key: 'moonbasil', name: 'Moon Basil', days: 3, seed: 7, sell: 24, loves: 'summer', leaf: '#2e8b57', fruit: '#b8f26d', emoji: '🌿' },
  { key: 'suntomato', name: 'Sun Tomato', days: 3, seed: 8, sell: 28, loves: 'autumn', leaf: '#4c9a2a', fruit: '#ff6b35', emoji: '🍅' },
  { key: 'emberchili', name: 'Ember Chili', days: 4, seed: 10, sell: 40, loves: 'summer', leaf: '#357a38', fruit: '#e63946', emoji: '🌶️' },
  { key: 'nightlavender', name: 'Night Lavender', days: 4, seed: 11, sell: 46, loves: 'autumn', leaf: '#6a5acd', fruit: '#b388ff', emoji: '💜' },
];
export const CROP_MAP = Object.fromEntries(CROPS.map((c) => [c.key, c]));

/** Sell price of one crop in a season (favourite season pays +50%). */
export function sellPrice(crop, seasonKey) {
  const base = CROP_MAP[crop].sell;
  return crop && CROP_MAP[crop].loves === seasonKey ? Math.round(base * 1.5) : base;
}

export const TOOLS = [
  { key: 'can', name: 'Watering Can', hotkey: '1', hint: 'Water a bed' },
  { key: 'trowel', name: 'Trowel', hotkey: '2', hint: 'Plant selected seed' },
  { key: 'basket', name: 'Basket', hotkey: '3', hint: 'Harvest ripe crops' },
  { key: 'shears', name: 'Shears', hotkey: '4', hint: 'Clear bed → compost' },
  { key: 'net', name: 'Net', hotkey: '5', hint: 'Shoo pigeons away' },
];
export const TOOL_MAP = Object.fromEntries(TOOLS.map((t) => [t.key, t]));

export const NEIGHBOURS = [
  { key: 'mira', name: 'Mira', flat: '4B', color: '#ff8fab', face: '👩' },
  { key: 'budi', name: 'Budi', flat: '7A', color: '#74a9ff', face: '👨' },
  { key: 'sari', name: 'Sari', flat: '2C', color: '#ffb703', face: '👵' },
];

export const START_COINS = 40;
export const START_SEEDS = { skyberry: 2, cloudkale: 1, moonbasil: 1, suntomato: 0, emberchili: 0, nightlavender: 1 };
export const START_BEES = 2;
export const MAX_BEES = 5;
export const PIGEON_CHANCE = 0.3;
export const RAIN_CHANCE = 0.25;
