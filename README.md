# 🌱 BLOOMROOF — best-gardening-game-20261201-2200

[![make.fun competition](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![make.fun rank](https://make.fun/badge/best-gardening-game-20261201-2200/Wahyupurnomoaji21/best-gardening-game-20261201-2200-v2/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![make.fun reward](https://make.fun/badge/best-gardening-game-20261201-2200/Wahyupurnomoaji21/best-gardening-game-20261201-2200-v2/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

An original rooftop gardening game. Above the city skyline, tend **20 planter
beds** through four seasons: plant **Skyberry**, **Cloud Kale**, **Moon Basil**,
**Sun Tomato**, **Ember Chili** and **Night Lavender**, water every day, let the
**bees** pollinate your beds, and keep the **pigeons** off your crops. Wilted
plants become **compost** that feeds a bed instantly; rain fills the **rain
barrel** and waters everything for free. Sell the harvest at the rooftop
market, and feed your neighbours **Mira**, **Budi** and **Sari** to earn stars.
Crops pay **+50% in their favourite season** — check the calendar before you
plant. Twenty days, four seasons, then the rooftop rests.

All art is drawn on canvas, all sounds are synthesized with WebAudio, all names
are original — no network request, no external files.

## Controls

| Input | Action |
|---|---|
| Mouse click | Use the selected tool on a bed / button |
| Keys 1–5 | Watering Can · Trowel · Basket · Shears · Net |
| Click a seed row | Select that seed (switches to Trowel) |
| Click compost bin | Feed the selected bed (+1 growth, revives wilted) |
| B | Buy one selected seed at the Seed Stall |
| S | Sell the whole harvest basket |
| C | Compost the selected bed |
| Space | End the day (crops grow, bees pollinate, pigeons may land) |
| Arrow keys + Enter | Move the bed cursor and use the tool |
| M | Mute |
| Enter | Start |

## Crops

| Crop | Grows in | Sells for | Loves |
|---|---|---|---|
| Skyberry | 2 days | 12c | Spring |
| Cloud Kale | 2 days | 16c | Winter |
| Moon Basil | 3 days | 24c | Summer |
| Sun Tomato | 3 days | 28c | Autumn |
| Ember Chili | 4 days | 40c | Summer |
| Night Lavender | 4 days | 46c | Autumn |

## Play locally

```sh
node serve.ts   # then open http://localhost:8080
```

Screenshots are deterministic renders of the game's own code:
`?shot=roof|watering|harvest|night&seed=1`.
