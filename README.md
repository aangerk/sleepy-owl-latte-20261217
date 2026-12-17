# Brewed to Perfection: A Sleepy Owl Barista's First Latte Art

[![make.fun · u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db](https://make.fun/badge/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db.svg)](https://make.fun/bounty/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db)
[![rank](https://make.fun/badge/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db/aangerk/sleepy-owl-latte-20261217/rank.svg)](https://make.fun/bounty/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db)
[![reward](https://make.fun/badge/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db/aangerk/sleepy-owl-latte-20261217/reward.svg)](https://make.fun/bounty/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db)

One picture of a tiny, sleepy owl barista — one eye half-shut under a heavy
lid, Zzz still drifting off, feathers ruffled — pouring steamed milk into an
oversized ceramic mug and producing a hilariously crooked heart: one huge
lobe, one tiny lobe, leaning hard, with a stray swirl tail. See the bounty:
https://make.fun/bounty/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db

## How it works

`main.ts` draws the whole scene procedurally — a small supersampled shape
rasterizer (ellipses, polygons, thick strokes, Bezier curves) over a
1024×1024 canvas, plus a hand-rolled PNG encoder. Node standard library
only (`node:fs`, `node:path`, `node:zlib`), no assets, no network, no
randomness, no clock: every run writes byte-identical output, well under
the 1 MiB gate.

## Run

```sh
node main.ts   # writes /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png)
```
