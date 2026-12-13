// Ember Deck content tables: cards, relics, foes and events.
// Everything here is original to this game — a lantern-keeper climbs a
// cold kiln-tower, feeding a deck of living embers to relight its crown.
//
// Card effect vocabulary (interpreted by engine.js):
//   dmg / dmgAll      damage to the chosen foe / every foe (hits = repeats)
//   block             gain block (absorbs damage, fades at your next turn)
//   draw, energy      draw cards / gain energy this turn
//   burn, burnAll     burning: takes that much damage at its turn start,
//                     then the stack drops by 1
//   weak, vuln        weak: deals 25% less · vulnerable: takes 50% more
//   strength          permanent +damage on your attacks this combat
//   heal, selfHurt    mend / pay hit points
//   power             a lasting combat rule (see POWERS in engine.js)

const C = (id, name, cost, type, rarity, target, text, ops, extra = {}) =>
  ({ id, name, cost, type, rarity, target, text, ops, ...extra });

export const CARDS = [
  // ---- starting deck ----
  C('jab', 'Ember Jab', 1, 'attack', 'starter', 'enemy',
    'Deal 6 damage.', [{ op: 'dmg', n: 6 }],
    { upText: 'Deal 9 damage.', upOps: [{ op: 'dmg', n: 9 }] }),
  C('cinder-guard', 'Cinder Guard', 1, 'skill', 'starter', 'none',
    'Gain 5 Block.', [{ op: 'block', n: 5 }],
    { upText: 'Gain 8 Block.', upOps: [{ op: 'block', n: 8 }] }),
  C('kindle', 'Kindle', 1, 'skill', 'starter', 'enemy',
    'Apply 3 Burn.', [{ op: 'burn', n: 3 }],
    { upText: 'Apply 5 Burn.', upOps: [{ op: 'burn', n: 5 }] }),

  // ---- common ----
  C('spark-lash', 'Spark Lash', 0, 'attack', 'common', 'enemy',
    'Deal 4 damage.', [{ op: 'dmg', n: 4 }],
    { upText: 'Deal 6 damage.', upOps: [{ op: 'dmg', n: 6 }] }),
  C('ash-veil', 'Ash Veil', 1, 'skill', 'common', 'none',
    'Gain 7 Block. Draw 1 card.', [{ op: 'block', n: 7 }, { op: 'draw', n: 1 }],
    { upText: 'Gain 10 Block. Draw 1 card.', upOps: [{ op: 'block', n: 10 }, { op: 'draw', n: 1 }] }),
  C('coal-toss', 'Coal Toss', 1, 'attack', 'common', 'enemy',
    'Deal 5 damage. Apply 2 Burn.', [{ op: 'dmg', n: 5 }, { op: 'burn', n: 2 }],
    { upText: 'Deal 7 damage. Apply 3 Burn.', upOps: [{ op: 'dmg', n: 7 }, { op: 'burn', n: 3 }] }),
  C('bellows', 'Bellows Breath', 1, 'skill', 'common', 'none',
    'Gain 2 Energy. Exhaust.', [{ op: 'energy', n: 2 }], { exhaust: true,
    upText: 'Gain 2 Energy. Draw 1 card. Exhaust.', upOps: [{ op: 'energy', n: 2 }, { op: 'draw', n: 1 }] }),
  C('soot-step', 'Soot Step', 1, 'skill', 'common', 'none',
    'Gain 4 Block. Draw 2 cards.', [{ op: 'block', n: 4 }, { op: 'draw', n: 2 }],
    { upText: 'Gain 6 Block. Draw 2 cards.', upOps: [{ op: 'block', n: 6 }, { op: 'draw', n: 2 }] }),
  C('twin-flare', 'Twin Flare', 1, 'attack', 'common', 'enemy',
    'Deal 4 damage twice.', [{ op: 'dmg', n: 4, hits: 2 }],
    { upText: 'Deal 5 damage twice.', upOps: [{ op: 'dmg', n: 5, hits: 2 }] }),
  C('dampen', 'Dampen', 1, 'skill', 'common', 'enemy',
    'Apply 2 Weak and 2 Vulnerable.', [{ op: 'weak', n: 2 }, { op: 'vuln', n: 2 }],
    { upText: 'Apply 3 Weak and 3 Vulnerable.', upOps: [{ op: 'weak', n: 3 }, { op: 'vuln', n: 3 }] }),
  C('iron-rim', 'Iron Rim', 2, 'skill', 'common', 'none',
    'Gain 12 Block.', [{ op: 'block', n: 12 }],
    { upText: 'Gain 16 Block.', upOps: [{ op: 'block', n: 16 }] }),
  C('flare-up', 'Flare Up', 1, 'attack', 'common', 'all',
    'Deal 5 damage to ALL foes.', [{ op: 'dmgAll', n: 5 }],
    { upText: 'Deal 8 damage to ALL foes.', upOps: [{ op: 'dmgAll', n: 8 }] }),
  C('warm-hands', 'Warm Hands', 1, 'skill', 'common', 'none',
    'Heal 4 HP. Exhaust.', [{ op: 'heal', n: 4 }], { exhaust: true,
    upText: 'Heal 7 HP. Exhaust.', upOps: [{ op: 'heal', n: 7 }] }),

  // ---- uncommon ----
  C('pyre-brand', 'Pyre Brand', 2, 'attack', 'uncommon', 'enemy',
    'Deal 11 damage. Apply 3 Burn.', [{ op: 'dmg', n: 11 }, { op: 'burn', n: 3 }],
    { upText: 'Deal 14 damage. Apply 4 Burn.', upOps: [{ op: 'dmg', n: 14 }, { op: 'burn', n: 4 }] }),
  C('cinder-rain', 'Cinder Rain', 2, 'attack', 'uncommon', 'all',
    'Deal 7 damage to ALL foes. Apply 2 Burn to ALL foes.',
    [{ op: 'dmgAll', n: 7 }, { op: 'burnAll', n: 2 }],
    { upText: 'Deal 9 damage to ALL foes. Apply 3 Burn to ALL foes.',
      upOps: [{ op: 'dmgAll', n: 9 }, { op: 'burnAll', n: 3 }] }),
  C('stoke', 'Stoke the Core', 1, 'power', 'uncommon', 'none',
    'Gain 2 Strength.', [{ op: 'strength', n: 2 }],
    { upText: 'Gain 3 Strength.', upOps: [{ op: 'strength', n: 3 }] }),
  C('thorn-ash', 'Thorn Ash', 1, 'power', 'uncommon', 'none',
    'Whenever a foe hits you, it takes 3 damage back.',
    [{ op: 'power', kind: 'thorns', n: 3 }],
    { upText: 'Whenever a foe hits you, it takes 5 damage back.',
      upOps: [{ op: 'power', kind: 'thorns', n: 5 }] }),
  C('banked-coals', 'Banked Coals', 1, 'power', 'uncommon', 'none',
    'At the start of your turn, gain 4 Block.',
    [{ op: 'power', kind: 'turnBlock', n: 4 }],
    { upText: 'At the start of your turn, gain 6 Block.',
      upOps: [{ op: 'power', kind: 'turnBlock', n: 6 }] }),
  C('quick-match', 'Quick Match', 0, 'skill', 'uncommon', 'none',
    'Draw 2 cards. Exhaust.', [{ op: 'draw', n: 2 }], { exhaust: true,
    upText: 'Draw 3 cards. Exhaust.', upOps: [{ op: 'draw', n: 3 }] }),
  C('backdraft', 'Backdraft', 2, 'attack', 'uncommon', 'enemy',
    'Deal 8 damage. Gain 8 Block.', [{ op: 'dmg', n: 8 }, { op: 'block', n: 8 }],
    { upText: 'Deal 11 damage. Gain 11 Block.', upOps: [{ op: 'dmg', n: 11 }, { op: 'block', n: 11 }] }),
  C('glass-edge', 'Glass Edge', 1, 'attack', 'uncommon', 'enemy',
    'Deal 13 damage. Lose 3 HP.', [{ op: 'dmg', n: 13 }, { op: 'selfHurt', n: 3 }],
    { upText: 'Deal 17 damage. Lose 3 HP.', upOps: [{ op: 'dmg', n: 17 }, { op: 'selfHurt', n: 3 }] }),
  C('smoke-screen', 'Smoke Screen', 1, 'skill', 'uncommon', 'all',
    'Apply 2 Weak to ALL foes. Gain 5 Block.',
    [{ op: 'weakAll', n: 2 }, { op: 'block', n: 5 }],
    { upText: 'Apply 3 Weak to ALL foes. Gain 7 Block.',
      upOps: [{ op: 'weakAll', n: 3 }, { op: 'block', n: 7 }] }),
  C('lantern-oil', 'Lantern Oil', 1, 'skill', 'uncommon', 'none',
    'Gain 1 Energy. Draw 2 cards.', [{ op: 'energy', n: 1 }, { op: 'draw', n: 2 }],
    { upText: 'Gain 1 Energy. Draw 3 cards.', upOps: [{ op: 'energy', n: 1 }, { op: 'draw', n: 3 }] }),
  C('ember-heart', 'Ember Heart', 2, 'power', 'uncommon', 'none',
    'Your Burn ticks deal +2 damage.', [{ op: 'power', kind: 'burnAmp', n: 2 }],
    { upText: 'Your Burn ticks deal +3 damage.', upOps: [{ op: 'power', kind: 'burnAmp', n: 3 }] }),

  // ---- rare ----
  C('white-flame', 'White Flame', 3, 'attack', 'rare', 'enemy',
    'Deal 26 damage. Apply 5 Burn.', [{ op: 'dmg', n: 26 }, { op: 'burn', n: 5 }],
    { upText: 'Deal 32 damage. Apply 6 Burn.', upOps: [{ op: 'dmg', n: 32 }, { op: 'burn', n: 6 }] }),
  C('furnace-roar', 'Furnace Roar', 2, 'attack', 'rare', 'all',
    'Deal 12 damage to ALL foes. Apply 2 Vulnerable to ALL foes.',
    [{ op: 'dmgAll', n: 12 }, { op: 'vulnAll', n: 2 }],
    { upText: 'Deal 15 damage to ALL foes. Apply 3 Vulnerable to ALL foes.',
      upOps: [{ op: 'dmgAll', n: 15 }, { op: 'vulnAll', n: 3 }] }),
  C('second-dawn', 'Second Dawn', 2, 'power', 'rare', 'none',
    'Draw 1 extra card each turn. Gain 1 Energy each turn.',
    [{ op: 'power', kind: 'drawBonus', n: 1 }, { op: 'power', kind: 'energyBonus', n: 1 }],
    { upCost: 1 }),
  C('phoenix-ash', 'Phoenix Ash', 2, 'skill', 'rare', 'none',
    'Heal 12 HP. Gain 8 Block. Exhaust.',
    [{ op: 'heal', n: 12 }, { op: 'block', n: 8 }], { exhaust: true,
    upText: 'Heal 16 HP. Gain 10 Block. Exhaust.',
    upOps: [{ op: 'heal', n: 16 }, { op: 'block', n: 10 }] }),
  C('wildfire', 'Wildfire', 2, 'skill', 'rare', 'all',
    'Apply 6 Burn to ALL foes.', [{ op: 'burnAll', n: 6 }],
    { upText: 'Apply 8 Burn to ALL foes.', upOps: [{ op: 'burnAll', n: 8 }] }),
  C('obsidian-wall', 'Obsidian Wall', 3, 'skill', 'rare', 'none',
    'Gain 24 Block. Draw 1 card.', [{ op: 'block', n: 24 }, { op: 'draw', n: 1 }],
    { upText: 'Gain 30 Block. Draw 1 card.', upOps: [{ op: 'block', n: 30 }, { op: 'draw', n: 1 }] }),
  C('triple-tongue', 'Triple Tongue', 2, 'attack', 'rare', 'enemy',
    'Deal 6 damage 3 times.', [{ op: 'dmg', n: 6, hits: 3 }],
    { upText: 'Deal 8 damage 3 times.', upOps: [{ op: 'dmg', n: 8, hits: 3 }] }),
  C('soul-tithe', 'Soul Tithe', 0, 'skill', 'rare', 'none',
    'Lose 4 HP. Gain 2 Energy. Draw 2 cards. Exhaust.',
    [{ op: 'selfHurt', n: 4 }, { op: 'energy', n: 2 }, { op: 'draw', n: 2 }],
    { exhaust: true, upText: 'Lose 4 HP. Gain 2 Energy. Draw 3 cards. Exhaust.',
      upOps: [{ op: 'selfHurt', n: 4 }, { op: 'energy', n: 2 }, { op: 'draw', n: 3 }] }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((card) => [card.id, card]));

export const STARTER_DECK = [
  'jab', 'jab', 'jab', 'jab',
  'cinder-guard', 'cinder-guard', 'cinder-guard', 'cinder-guard',
  'kindle', 'kindle',
];

// Relics: passive rules collected from elites, shops and events.
export const RELICS = [
  { id: 'brass-lantern', name: 'Brass Lantern', glyph: '✦',
    text: 'Start each combat with 6 Block.' },
  { id: 'coal-heart', name: 'Coal Heart', glyph: '♥',
    text: '+12 Max HP. Heal 12 when found.' },
  { id: 'iron-tongs', name: 'Iron Tongs', glyph: '⚒',
    text: 'Start each combat with 1 Strength.' },
  { id: 'ashen-coin', name: 'Ashen Coin', glyph: '◉',
    text: 'Gain 25% more gold from battles.' },
  { id: 'wax-seal', name: 'Wax Seal', glyph: '⬟',
    text: 'Shop prices are 20% lower.' },
  { id: 'ember-flask', name: 'Ember Flask', glyph: '♨',
    text: 'At combat start, apply 3 Burn to ALL foes.' },
  { id: 'tinder-box', name: 'Tinder Box', glyph: '▣',
    text: 'Draw 2 extra cards on turn 1 of each combat.' },
  { id: 'kiln-brick', name: 'Kiln Brick', glyph: '▦',
    text: 'Heal 4 HP after each battle won.' },
  { id: 'phoenix-feather', name: 'Phoenix Feather', glyph: '❧',
    text: 'Once per run, survive death at 15 HP.' },
  { id: 'bellows-heart', name: 'Bellows Heart', glyph: '≋',
    text: 'Gain 1 extra Energy every turn.' },
  { id: 'glass-prism', name: 'Glass Prism', glyph: '◆',
    text: 'Card rewards offer 4 choices instead of 3.' },
  { id: 'soot-cape', name: 'Soot Cape', glyph: '☁',
    text: 'Take 1 less damage from every foe hit.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// Potions: one-shot flasks, two belt slots.
export const POTIONS = [
  { id: 'fire-flask', name: 'Fire Flask', glyph: '♨', target: 'enemy',
    text: 'Deal 14 damage to a foe.' },
  { id: 'tonic', name: 'Ember Tonic', glyph: '✚', target: 'none',
    text: 'Heal 14 HP.' },
  { id: 'surge', name: 'Surge Draught', glyph: '↯', target: 'none',
    text: 'Gain 2 Energy and draw 1 card.' },
  { id: 'smoke-bomb', name: 'Smoke Bomb', glyph: '☁', target: 'none',
    text: 'Gain 14 Block.' },
];
export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));

// Foes of the kiln-tower. `moves` is a weighted intent table; the engine
// rolls the next intent from it and never repeats a buff three times.
// move kinds: hit (damage x hits), guard (block), stoke (+strength),
// hex (weak/vulnerable on you), burnHex (burn on you), mend (heal ally/self)
export const FOES = {
  'ash-hound': { name: 'Ash Hound', hp: [24, 30], hue: 24, shape: 'hound',
    moves: [['hit', 7, 1, 6], ['hit', 4, 2, 3], ['stoke', 2, 1, 2]] },
  'cinder-imp': { name: 'Cinder Imp', hp: [18, 24], hue: 8, shape: 'imp',
    moves: [['hit', 6, 1, 5], ['burnHex', 2, 1, 3], ['guard', 6, 1, 2]] },
  'coal-spider': { name: 'Coal Spider', hp: [26, 34], hue: 270, shape: 'spider',
    moves: [['hit', 5, 2, 5], ['hex', 1, 1, 3], ['hit', 9, 1, 3]] },
  'bellows-bat': { name: 'Bellows Bat', hp: [16, 22], hue: 200, shape: 'bat',
    moves: [['hit', 5, 1, 6], ['hit', 3, 3, 3], ['guard', 5, 1, 2]] },
  'smoke-wraith': { name: 'Smoke Wraith', hp: [30, 38], hue: 220, shape: 'wraith',
    moves: [['hit', 8, 1, 5], ['hex', 2, 1, 3], ['guard', 9, 1, 3]] },
  'kiln-golem': { name: 'Kiln Golem', hp: [44, 54], hue: 32, shape: 'golem',
    moves: [['hit', 11, 1, 5], ['guard', 12, 1, 3], ['stoke', 3, 1, 2]] },
  'magma-serpent': { name: 'Magma Serpent', hp: [38, 48], hue: 0, shape: 'serpent',
    moves: [['hit', 9, 1, 5], ['burnHex', 3, 1, 3], ['hit', 5, 2, 3]] },
  'furnace-knight': { name: 'Furnace Knight', hp: [52, 64], hue: 45, shape: 'knight',
    moves: [['hit', 12, 1, 5], ['guard', 14, 1, 3], ['stoke', 2, 1, 2], ['hex', 1, 1, 2]] },
  'obsidian-sentinel': { name: 'Obsidian Sentinel', hp: [62, 74], hue: 260, shape: 'sentinel',
    moves: [['hit', 14, 1, 5], ['guard', 16, 1, 3], ['hit', 7, 2, 3], ['stoke', 3, 1, 2]] },
  'pyre-sovereign': { name: 'The Pyre Sovereign', hp: [132, 132], hue: 16, shape: 'sovereign',
    moves: [['hit', 15, 1, 4], ['hit', 8, 2, 3], ['burnHex', 3, 1, 2],
      ['guard', 18, 1, 2], ['stoke', 2, 1, 2], ['hex', 2, 1, 2]] },
};

// Encounter pools by depth band. Each entry is a list of foe ids.
export const ENCOUNTERS = {
  early: [
    ['ash-hound'], ['cinder-imp', 'cinder-imp'], ['bellows-bat', 'bellows-bat'],
    ['coal-spider'], ['ash-hound', 'bellows-bat'],
  ],
  mid: [
    ['smoke-wraith'], ['kiln-golem'], ['coal-spider', 'cinder-imp'],
    ['magma-serpent'], ['ash-hound', 'ash-hound'], ['smoke-wraith', 'bellows-bat'],
  ],
  late: [
    ['furnace-knight'], ['magma-serpent', 'cinder-imp'], ['kiln-golem', 'smoke-wraith'],
    ['coal-spider', 'coal-spider'], ['furnace-knight', 'bellows-bat'],
  ],
  elite: [
    ['obsidian-sentinel'], ['furnace-knight', 'cinder-imp', 'cinder-imp'],
    ['kiln-golem', 'magma-serpent'],
  ],
  boss: [['pyre-sovereign']],
};

// Map events: short choices with real trade-offs, resolved in engine.js.
export const EVENTS = [
  { id: 'cold-shrine', title: 'The Cold Shrine',
    body: 'A shrine of unlit candles. Your lantern could wake it — or you could scrape the wax for coin.',
    choices: [
      { label: 'Light the candles', detail: 'Heal 14 HP', effect: 'heal14' },
      { label: 'Scrape the wax', detail: 'Gain 60 gold', effect: 'gold60' },
    ] },
  { id: 'ember-peddler', title: 'The Ember Peddler',
    body: 'A hooded figure sells bottled fire from a cart that never cools.',
    choices: [
      { label: 'Buy a bottled flame', detail: 'Pay 40 gold, gain a random potion', effect: 'buyPotion' },
      { label: 'Trade a memory', detail: 'Lose 6 HP, gain a random relic', effect: 'bloodRelic' },
      { label: 'Walk on', detail: 'Nothing happens', effect: 'nothing' },
    ] },
  { id: 'cracked-kiln', title: 'The Cracked Kiln',
    body: 'Heat sighs from a fissure in the wall. Something glints inside the glow.',
    choices: [
      { label: 'Reach inside', detail: 'Take 8 damage, gain a random rare card', effect: 'reachRare' },
      { label: 'Warm your hands', detail: 'Upgrade a random card', effect: 'upgradeRandom' },
    ] },
  { id: 'ash-library', title: 'The Ash Library',
    body: 'Shelves of books burned to readable ghosts. One page still turns itself.',
    choices: [
      { label: 'Read the turning page', detail: 'Add a random uncommon card to your deck', effect: 'gainUncommon' },
      { label: 'Burn a page of your own', detail: 'Remove a random card from your deck', effect: 'removeRandom' },
    ] },
  { id: 'soot-well', title: 'The Soot Well',
    body: 'Black water, perfectly still. Your reflection holds a different deck.',
    choices: [
      { label: 'Drink deep', detail: 'Heal to full, gain 2 Burn-scarred cards (Ember Jab)', effect: 'drinkWell' },
      { label: 'Toss a coin', detail: 'Pay 25 gold, gain a random relic', effect: 'coinRelic' },
    ] },
];
