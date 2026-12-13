# ember-deck

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/1oNd/ember-deck/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/1oNd/ember-deck/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Owner: 1oNd
Repo: ember-deck

**Ember Deck** — an original roguelike deckbuilder for the desktop browser.
A lantern-keeper climbs a cold kiln-tower of thirteen floors to relight its
crown, armed with a deck of living embers. The tower is a branching map of
battles, elites, hearths, shops and strange rooms, crowned by the Pyre
Sovereign. Combat is turn-based card play with real teeth: 3 energy a turn,
a hand drawn from a shuffled deck, discard and exhaust piles, Block that
soaks a hit and fades, Burn that ticks through armour, Weak and Vulnerable,
Strength, powers that rewrite the rules, and foes whose intents are shown
before they act. Thirty-two cards across three rarities (every one
upgradeable), twelve relics, potions, gold, card drafting after every
battle, deck-thinning at shops and tempering at hearths. Runs are seeded —
`?seed=7` always builds the same tower — and end in a full run report,
win or lose. Original art drawn in code as SVG; no asset pack, no library,
no network.

## Run it

Play locally (Node 22):

```sh
node serve.ts
# open http://localhost:8080  (add ?seed=7 for a chosen tower)
```

Hand in / verify the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`
via `buildDossier` from the vendored `vendor/makefun-game.ts`, unchanged.

## Controls

Mouse: click a lit room to climb, click a card to play it (then click a foe
if it needs a target), click potions to drink or throw them. Keyboard:
`1`–`9` play cards, `←`/`→` choose a target, `Enter` confirm, `E` end turn,
`D` view deck, `Esc` cancel. Screenshot states: `?shot=start|map|battle|reward`.

---

Built for [make.fun](https://make.fun/?ref=nw0cdpft) — referral code `nw0cdpft`.
