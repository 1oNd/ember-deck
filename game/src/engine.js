// Ember Deck engine: run generation and turn-based card combat.
// Pure logic with no DOM access, so the same module drives the browser
// game and the headless sanity tests. The UI renders state and forwards
// clicks; every rule (energy, block, burn, intents) lives here.

import { makeRng } from './rng.js';
import {
  CARDS, CARD_BY_ID, STARTER_DECK, RELICS, RELIC_BY_ID,
  POTIONS, FOES, ENCOUNTERS, EVENTS,
} from './data.js';

let uidCounter = 1;
const nextUid = () => uidCounter++;

export const FLOORS = 12; // climbing floors, then the boss floor

export function cardDef(instance) {
  const base = CARD_BY_ID[instance.id];
  if (!instance.up) return { ...base, up: false };
  return {
    ...base,
    up: true,
    name: `${base.name}+`,
    cost: base.upCost ?? base.cost,
    text: base.upText ?? base.text,
    ops: base.upOps ?? base.ops,
  };
}

export function makeCard(id, up = false) {
  return { uid: nextUid(), id, up };
}

// ---------------------------------------------------------------- run setup

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed: String(seed),
    rng,
    hp: 72,
    maxHp: 72,
    gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    potions: ['fire-flask'],
    map: buildMap(rng),
    at: null, // { row, col } of the node just cleared / being visited
    floor: 0,
    featherUsed: false,
    removalPrice: 75,
    stats: {
      battles: 0, kills: 0, cardsPlayed: 0, turns: 0,
      damageDealt: 0, damageTaken: 0, goldEarned: 0, elites: 0,
    },
  };
  return run;
}

function nodeType(rng, row) {
  if (row === 0) return 'battle';
  if (row === FLOORS - 1) return 'rest';
  if (row === 5) return rng.weighted([['shop', 3], ['rest', 2], ['event', 2]]);
  const pairs = [['battle', 46], ['event', 16], ['rest', 12], ['shop', 10]];
  if (row >= 3) pairs.push(['elite', 14]);
  return rng.weighted(pairs);
}

// A branching lattice: each floor holds 3-4 rooms, edges run to nearby
// rooms one floor up, and a single boss room crowns the tower.
export function buildMap(rng) {
  const rows = [];
  for (let row = 0; row < FLOORS; row += 1) {
    const count = row === 0 ? 3 : rng.int(3, 4);
    const nodes = [];
    for (let col = 0; col < count; col += 1) {
      nodes.push({
        row, col, type: nodeType(rng, row),
        x: count === 1 ? 0.5 : 0.14 + (0.72 * col) / (count - 1) + rng.next() * 0.05,
        next: [], done: false,
      });
    }
    rows.push(nodes);
  }
  rows.push([{ row: FLOORS, col: 0, type: 'boss', x: 0.5, next: [], done: false }]);
  for (let row = 0; row < FLOORS; row += 1) {
    const here = rows[row];
    const above = rows[row + 1];
    for (const node of here) {
      const sorted = above
        .map((target, i) => ({ i, gap: Math.abs(target.x - node.x) }))
        .sort((a, b) => a.gap - b.gap);
      node.next.push(sorted[0].i);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].i);
      node.next = [...new Set(node.next)].sort((a, b) => a - b);
    }
    // No orphan rooms: every room above needs a path up to it.
    above.forEach((target, i) => {
      if (!here.some((node) => node.next.includes(i))) {
        const nearest = here
          .slice()
          .sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(i);
        nearest.next.sort((a, b) => a - b);
      }
    });
  }
  return rows;
}

export function reachableNodes(run) {
  if (!run.at) return run.map[0];
  const current = run.map[run.at.row][run.at.col];
  return current.next.map((col) => run.map[run.at.row + 1][col]);
}

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function gainRelic(run, forcedId = null) {
  const pool = RELICS.filter((r) => !run.relics.includes(r.id));
  if (pool.length === 0) return null;
  const relic = forcedId ? RELIC_BY_ID[forcedId] : run.rng.pick(pool);
  if (!relic || run.relics.includes(relic.id)) return null;
  run.relics.push(relic.id);
  if (relic.id === 'coal-heart') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
  return relic;
}

export function gainPotion(run, forcedId = null) {
  if (run.potions.length >= 2) return null;
  const potion = forcedId
    ? POTIONS.find((p) => p.id === forcedId)
    : run.rng.pick(POTIONS);
  run.potions.push(potion.id);
  return potion;
}

export function randomCardId(run, rarityWeights) {
  const rarity = run.rng.weighted(rarityWeights);
  const pool = CARDS.filter((c) => c.rarity === rarity);
  return run.rng.pick(pool).id;
}

export function addCard(run, id, up = false) {
  const card = makeCard(id, up);
  run.deck.push(card);
  return card;
}

export function heal(run, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return run.hp - before;
}

// ------------------------------------------------------------------- combat

function bandForRow(row) {
  if (row <= 2) return 'early';
  if (row <= 6) return 'mid';
  return 'late';
}

export function startCombat(run, kind, row) {
  const pool = kind === 'battle' ? ENCOUNTERS[bandForRow(row)] : ENCOUNTERS[kind];
  const foeIds = run.rng.pick(pool);
  const foes = foeIds.map((id, i) => {
    const def = FOES[id];
    const hp = run.rng.int(def.hp[0], def.hp[1]);
    return {
      key: `foe${i}`, id, name: def.name, shape: def.shape, hue: def.hue,
      hp, maxHp: hp, block: 0, strength: 0,
      status: { burn: 0, weak: 0, vuln: 0 },
      intent: null, lastKinds: [],
    };
  });
  const combat = {
    run, kind, row, foes,
    drawPile: run.rng.shuffled(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhausted: [],
    energy: 0, maxEnergy: 3 + (hasRelic(run, 'bellows-heart') ? 1 : 0),
    block: hasRelic(run, 'brass-lantern') ? 6 : 0,
    strength: hasRelic(run, 'iron-tongs') ? 1 : 0,
    status: { burn: 0, weak: 0, vuln: 0 },
    powers: { thorns: 0, turnBlock: 0, burnAmp: 0, drawBonus: 0, energyBonus: 0 },
    turn: 0, over: false, won: false, log: [],
  };
  if (hasRelic(run, 'ember-flask')) {
    for (const foe of foes) foe.status.burn += 3;
    combat.log.push('Ember Flask: every foe catches 3 Burn.');
  }
  for (const foe of foes) rollIntent(run, foe);
  run.stats.battles += 1;
  if (kind === 'elite') run.stats.elites += 1;
  beginPlayerTurn(combat, true);
  return combat;
}

function rollIntent(run, foe) {
  const def = FOES[foe.id];
  let pairs = def.moves.map((m) => [m, m[3]]);
  const recent = foe.lastKinds.slice(-2);
  if (recent.length === 2 && recent[0] === recent[1]
      && (recent[0] === 'stoke' || recent[0] === 'guard')) {
    pairs = pairs.filter(([m]) => m[0] !== recent[0]);
  }
  const move = run.rng.weighted(pairs);
  foe.intent = { kind: move[0], n: move[1], hits: move[2] };
  foe.lastKinds.push(move[0]);
}

export function intentText(foe) {
  const it = foe.intent;
  if (!it) return '';
  if (it.kind === 'hit') {
    const per = Math.max(0, it.n + foe.strength);
    return it.hits > 1 ? `⚔ ${per}×${it.hits}` : `⚔ ${per}`;
  }
  if (it.kind === 'guard') return `⛨ ${it.n}`;
  if (it.kind === 'stoke') return `↑ Strength ${it.n}`;
  if (it.kind === 'hex') return `☾ Hex ${it.n}`;
  if (it.kind === 'burnHex') return `♨ Burn ${it.n}`;
  return it.kind;
}

function drawCards(combat, count) {
  for (let i = 0; i < count; i += 1) {
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) return;
      combat.drawPile = combat.run.rng.shuffled(combat.discard);
      combat.discard = [];
      combat.log.push('The discard pile is shuffled back into the deck.');
    }
    if (combat.hand.length >= 10) return;
    combat.hand.push(combat.drawPile.pop());
  }
}

function beginPlayerTurn(combat, first = false) {
  const run = combat.run;
  combat.turn += 1;
  run.stats.turns += 1;
  if (!first) combat.block = 0;
  // Your own burn ticks before you act, and ignores block.
  if (combat.status.burn > 0) {
    damagePlayer(combat, combat.status.burn, { ignoreBlock: true, source: 'Burn' });
    combat.status.burn -= 1;
    if (combat.over) return;
  }
  combat.energy = combat.maxEnergy + combat.powers.energyBonus;
  if (combat.powers.turnBlock > 0) combat.block += combat.powers.turnBlock;
  const draw = 5 + combat.powers.drawBonus
    + (first && hasRelic(run, 'tinder-box') ? 2 : 0);
  drawCards(combat, draw);
}

function foeAlive(foe) {
  return foe.hp > 0;
}

function checkCombatEnd(combat) {
  if (combat.over) return;
  if (combat.run.hp <= 0) {
    combat.over = true;
    combat.won = false;
    combat.log.push('The lantern gutters out.');
  } else if (combat.foes.every((f) => !foeAlive(f))) {
    combat.over = true;
    combat.won = true;
    combat.log.push('The way upward is clear.');
    if (hasRelic(combat.run, 'kiln-brick')) {
      const healed = heal(combat.run, 4);
      if (healed > 0) combat.log.push(`Kiln Brick mends ${healed} HP.`);
    }
  }
}

// Damage from you to a foe: strength and weak shape it, vulnerable swells
// it, block soaks what it can. Returns the HP actually lost.
export function damageFoe(combat, foe, base, events) {
  let amount = base + combat.strength;
  if (combat.status.weak > 0) amount = Math.floor(amount * 0.75);
  if (foe.status.vuln > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(foe.block, amount);
  foe.block -= blocked;
  const lost = Math.min(foe.hp, amount - blocked);
  foe.hp -= lost;
  combat.run.stats.damageDealt += lost;
  events.push({ kind: 'hit', target: foe.key, amount: lost, blocked });
  combat.log.push(`${foe.name} takes ${lost}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (foe.hp <= 0) {
    combat.run.stats.kills += 1;
    combat.log.push(`${foe.name} crumbles to ash.`);
  }
  return lost;
}

// Raw damage to a foe (burn, potions, thorns): no strength, no weak.
function rawDamageFoe(combat, foe, amount, events, source) {
  const lost = Math.min(foe.hp, Math.max(0, amount));
  foe.hp -= lost;
  combat.run.stats.damageDealt += lost;
  events.push({ kind: 'hit', target: foe.key, amount: lost, blocked: 0 });
  combat.log.push(`${source}: ${foe.name} takes ${lost}.`);
  if (foe.hp <= 0) {
    combat.run.stats.kills += 1;
    combat.log.push(`${foe.name} crumbles to ash.`);
  }
  return lost;
}

export function damagePlayer(combat, amount, opts = {}) {
  const run = combat.run;
  let total = amount;
  if (opts.fromFoe && hasRelic(run, 'soot-cape')) total = Math.max(0, total - 1);
  if (combat.status.vuln > 0 && opts.fromFoe) total = Math.floor(total * 1.5);
  let blocked = 0;
  if (!opts.ignoreBlock) {
    blocked = Math.min(combat.block, total);
    combat.block -= blocked;
  }
  const lost = total - blocked;
  run.hp -= lost;
  run.stats.damageTaken += lost;
  if (opts.events) {
    opts.events.push({ kind: 'hit', target: 'player', amount: lost, blocked });
  }
  combat.log.push(
    `You take ${lost}${blocked ? ` (${blocked} blocked)` : ''}`
    + `${opts.source ? ` from ${opts.source}` : ''}.`,
  );
  if (run.hp <= 0 && hasRelic(run, 'phoenix-feather') && !run.featherUsed) {
    run.featherUsed = true;
    run.hp = 15;
    combat.log.push('The Phoenix Feather flares — you rise at 15 HP!');
  }
  checkCombatEnd(combat);
  return lost;
}

export function canPlay(combat, instance) {
  return !combat.over && cardDef(instance).cost <= combat.energy;
}

// Play hand[handIndex] at foes[targetIndex] (target ignored for cards
// that do not aim at one foe). Returns animation events for the UI.
export function playCard(combat, handIndex, targetIndex = 0) {
  const events = [];
  const instance = combat.hand[handIndex];
  if (!instance || combat.over) return events;
  const def = cardDef(instance);
  if (def.cost > combat.energy) return events;
  const living = combat.foes.filter(foeAlive);
  let target = combat.foes[targetIndex];
  if (def.target === 'enemy' && (!target || !foeAlive(target))) target = living[0];
  combat.hand.splice(handIndex, 1);
  combat.energy -= def.cost;
  combat.run.stats.cardsPlayed += 1;
  combat.log.push(`You play ${def.name}.`);
  for (const op of def.ops) applyOp(combat, op, target, events);
  if (def.exhaust || def.type === 'power') combat.exhausted.push(instance);
  else combat.discard.push(instance);
  checkCombatEnd(combat);
  return events;
}

function applyOp(combat, op, target, events) {
  const run = combat.run;
  const living = () => combat.foes.filter(foeAlive);
  switch (op.op) {
    case 'dmg':
      for (let h = 0; h < (op.hits || 1); h += 1) {
        if (target && foeAlive(target)) damageFoe(combat, target, op.n, events);
      }
      break;
    case 'dmgAll':
      for (const foe of living()) damageFoe(combat, foe, op.n, events);
      break;
    case 'block':
      combat.block += op.n;
      combat.log.push(`You gain ${op.n} Block.`);
      break;
    case 'draw':
      drawCards(combat, op.n);
      break;
    case 'energy':
      combat.energy += op.n;
      break;
    case 'burn':
      if (target && foeAlive(target)) {
        target.status.burn += op.n;
        combat.log.push(`${target.name} catches ${op.n} Burn.`);
      }
      break;
    case 'burnAll':
      for (const foe of living()) foe.status.burn += op.n;
      combat.log.push(`Every foe catches ${op.n} Burn.`);
      break;
    case 'weak':
      if (target && foeAlive(target)) target.status.weak += op.n;
      break;
    case 'vuln':
      if (target && foeAlive(target)) target.status.vuln += op.n;
      break;
    case 'weakAll':
      for (const foe of living()) foe.status.weak += op.n;
      break;
    case 'vulnAll':
      for (const foe of living()) foe.status.vuln += op.n;
      break;
    case 'strength':
      combat.strength += op.n;
      combat.log.push(`You gain ${op.n} Strength.`);
      break;
    case 'heal': {
      const healed = heal(run, op.n);
      combat.log.push(`You mend ${healed} HP.`);
      break;
    }
    case 'selfHurt':
      damagePlayer(combat, op.n, { ignoreBlock: true, source: 'the price', events });
      break;
    case 'power':
      combat.powers[op.kind] += op.n;
      combat.log.push('A lasting rule takes hold.');
      break;
    default:
      break;
  }
}

export function usePotion(combat, potionIndex, targetIndex = 0) {
  const events = [];
  const run = combat.run;
  const id = run.potions[potionIndex];
  if (!id || combat.over) return events;
  run.potions.splice(potionIndex, 1);
  const living = combat.foes.filter(foeAlive);
  let target = combat.foes[targetIndex];
  if (!target || !foeAlive(target)) target = living[0];
  if (id === 'fire-flask' && target) rawDamageFoe(combat, target, 14, events, 'Fire Flask');
  if (id === 'tonic') combat.log.push(`Ember Tonic mends ${heal(run, 14)} HP.`);
  if (id === 'surge') { combat.energy += 2; drawCards(combat, 1); }
  if (id === 'smoke-bomb') { combat.block += 14; combat.log.push('Smoke Bomb: +14 Block.'); }
  checkCombatEnd(combat);
  return events;
}

// End your turn: hand discards, foes burn, then each foe acts on its
// intent, statuses tick down, and a fresh hand is dealt.
export function endTurn(combat) {
  const events = [];
  if (combat.over) return events;
  const run = combat.run;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  if (combat.status.weak > 0) combat.status.weak -= 1;
  if (combat.status.vuln > 0) combat.status.vuln -= 1;

  for (const foe of combat.foes) {
    if (!foeAlive(foe) || combat.over) continue;
    foe.block = 0;
    if (foe.status.burn > 0) {
      const tick = foe.status.burn + combat.powers.burnAmp;
      rawDamageFoe(combat, foe, tick, events, 'Burn');
      foe.status.burn -= 1;
      checkCombatEnd(combat);
      if (!foeAlive(foe) || combat.over) continue;
    }
    foeAct(combat, foe, events);
    if (foe.status.weak > 0) foe.status.weak -= 1;
    if (foe.status.vuln > 0) foe.status.vuln -= 1;
    if (foeAlive(foe)) rollIntent(run, foe);
  }
  checkCombatEnd(combat);
  if (!combat.over) beginPlayerTurn(combat);
  return events;
}

function foeAct(combat, foe, events) {
  const it = foe.intent;
  if (!it) return;
  if (it.kind === 'hit') {
    for (let h = 0; h < it.hits; h += 1) {
      if (combat.over) return;
      let amount = it.n + foe.strength;
      if (foe.status.weak > 0) amount = Math.floor(amount * 0.75);
      damagePlayer(combat, Math.max(0, amount),
        { fromFoe: true, source: foe.name, events });
      if (combat.powers.thorns > 0 && foeAlive(foe) && !combat.over) {
        rawDamageFoe(combat, foe, combat.powers.thorns, events, 'Thorn Ash');
        checkCombatEnd(combat);
      }
    }
  } else if (it.kind === 'guard') {
    foe.block += it.n;
    combat.log.push(`${foe.name} braces for ${it.n} Block.`);
  } else if (it.kind === 'stoke') {
    foe.strength += it.n;
    combat.log.push(`${foe.name} stokes itself: +${it.n} Strength.`);
  } else if (it.kind === 'hex') {
    combat.status.weak += it.n;
    combat.status.vuln += it.n;
    combat.log.push(`${foe.name} hexes you: Weak and Vulnerable ${it.n}.`);
  } else if (it.kind === 'burnHex') {
    combat.status.burn += it.n;
    combat.log.push(`${foe.name} sets your cloak smouldering: ${it.n} Burn.`);
  }
}

// ------------------------------------------------------------------ rewards

export function battleRewards(run, kind) {
  const base = kind === 'boss' ? 0
    : kind === 'elite' ? run.rng.int(60, 85) : run.rng.int(18, 34);
  const gold = Math.round(base * (hasRelic(run, 'ashen-coin') ? 1.25 : 1));
  run.gold += gold;
  run.stats.goldEarned += gold;
  const choices = hasRelic(run, 'glass-prism') ? 4 : 3;
  const weights = kind === 'elite'
    ? [['common', 35], ['uncommon', 45], ['rare', 20]]
    : [['common', 60], ['uncommon', 32], ['rare', 8]];
  const cards = [];
  let guard = 0;
  while (cards.length < choices && guard < 60) {
    guard += 1;
    const id = randomCardId(run, weights);
    if (!cards.includes(id)) cards.push(id);
  }
  const relic = kind === 'elite' ? gainRelic(run) : null;
  const potion = run.rng.chance(0.35) ? gainPotion(run) : null;
  return { gold, cards, relic, potion };
}

// --------------------------------------------------------------------- shop

export function priceFor(run, base) {
  return Math.round(base * (hasRelic(run, 'wax-seal') ? 0.8 : 1));
}

export function shopStock(run) {
  const cards = [];
  const seen = new Set();
  const rarityPlan = ['common', 'common', 'uncommon', 'uncommon', 'rare'];
  for (const rarity of rarityPlan) {
    let id = randomCardId(run, [[rarity, 1]]);
    let guard = 0;
    while (seen.has(id) && guard < 20) {
      id = randomCardId(run, [[rarity, 1]]);
      guard += 1;
    }
    seen.add(id);
    const base = rarity === 'rare' ? run.rng.int(140, 170)
      : rarity === 'uncommon' ? run.rng.int(70, 95) : run.rng.int(45, 62);
    cards.push({ id, price: priceFor(run, base), sold: false });
  }
  const relicPool = RELICS.filter((r) => !run.relics.includes(r.id));
  const relic = relicPool.length
    ? { id: run.rng.pick(relicPool).id, price: priceFor(run, run.rng.int(150, 190)), sold: false }
    : null;
  const potions = [0, 1].map(() => ({
    id: run.rng.pick(POTIONS).id, price: priceFor(run, 50), sold: false,
  }));
  return { cards, relic, potions, removal: priceFor(run, run.removalPrice) };
}

// ------------------------------------------------------------------- events

export function rollEvent(run) {
  return run.rng.pick(EVENTS);
}

// Apply an event choice; returns a sentence describing what happened.
// Some effects need a card pick in the UI and are flagged instead.
export function applyEvent(run, effect) {
  switch (effect) {
    case 'heal14':
      return `The candles flare. You mend ${heal(run, 14)} HP.`;
    case 'gold60':
      run.gold += 60;
      run.stats.goldEarned += 60;
      return 'You scrape 60 gold worth of wax.';
    case 'buyPotion': {
      if (run.gold < 40) return 'Your purse is too light. The peddler shrugs.';
      run.gold -= 40;
      const potion = gainPotion(run);
      return potion
        ? `You buy a ${potion.name}.`
        : 'Your belt is full; the peddler keeps the coin anyway.';
    }
    case 'bloodRelic': {
      run.hp = Math.max(1, run.hp - 6);
      const relic = gainRelic(run);
      return relic
        ? `It costs 6 HP. You gain the ${relic.name}.`
        : 'It costs 6 HP, and the cart holds nothing new.';
    }
    case 'reachRare': {
      run.hp = Math.max(1, run.hp - 8);
      const id = randomCardId(run, [['rare', 1]]);
      addCard(run, id);
      return `Flames bite for 8 HP. You pull out ${CARD_BY_ID[id].name}.`;
    }
    case 'upgradeRandom': {
      const plain = run.deck.filter((c) => !c.up);
      if (plain.length === 0) return 'Every card already burns bright.';
      const card = run.rng.pick(plain);
      card.up = true;
      return `${CARD_BY_ID[card.id].name} is upgraded.`;
    }
    case 'gainUncommon': {
      const id = randomCardId(run, [['uncommon', 1]]);
      addCard(run, id);
      return `You memorise ${CARD_BY_ID[id].name}.`;
    }
    case 'removeRandom': {
      if (run.deck.length <= 5) return 'Your deck is too thin to spare a page.';
      const index = run.rng.int(0, run.deck.length - 1);
      const [gone] = run.deck.splice(index, 1);
      return `${CARD_BY_ID[gone.id].name} burns away for good.`;
    }
    case 'drinkWell': {
      run.hp = run.maxHp;
      addCard(run, 'jab');
      addCard(run, 'jab');
      return 'You heal to full. Two scarred Ember Jabs join your deck.';
    }
    case 'coinRelic': {
      if (run.gold < 25) return 'No coin to toss.';
      run.gold -= 25;
      const relic = gainRelic(run);
      return relic
        ? `The well gives up the ${relic.name}.`
        : 'The coin sinks. Nothing rises.';
    }
    default:
      return 'You walk on.';
  }
}
