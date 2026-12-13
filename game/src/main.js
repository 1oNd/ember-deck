// Ember Deck UI: renders engine state and forwards clicks and keys.
// Screens: title -> map -> (combat -> reward | shop | rest | event) ->
// map ... -> victory or death. ?seed= fixes the run; ?shot= stages a
// deterministic scene for screenshots (start | map | battle | reward).

import {
  newRun, reachableNodes, startCombat, playCard, endTurn, usePotion,
  battleRewards, shopStock, rollEvent, applyEvent, cardDef, makeCard,
  addCard, gainRelic, heal, intentText, canPlay, FLOORS,
} from './engine.js';
import { CARD_BY_ID, RELIC_BY_ID, POTION_BY_ID } from './data.js';
import { foeSvg, keeperSvg, cardArtSvg } from './art.js';

const params = new URLSearchParams(location.search);
const appEl = document.getElementById('app');

const state = {
  screen: 'title',
  run: null,
  combat: null,
  reward: null,
  shop: null,
  event: null,
  eventResult: null,
  selectedCard: -1,
  selectedPotion: -1,
  targetCursor: 0,
  modal: null, // { kind: 'deck' } | { kind: 'pick', title, filter, onPick }
  seedInput: params.get('seed') || String(Math.floor(Math.random() * 90000) + 10000),
  lastNodeKind: null,
};

const NODE_ICON = {
  battle: '⚔', elite: '♜', rest: '✚', shop: '◉', event: '?', boss: '♚',
};
const NODE_NAME = {
  battle: 'Battle', elite: 'Elite', rest: 'Hearth (rest)',
  shop: 'Shop', event: 'Unknown', boss: 'The Pyre Sovereign',
};

function esc(text) {
  return String(text).replace(/[&<>"]/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
  }[ch]));
}

function toast(message) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

// ------------------------------------------------------------- top bar

function topBar() {
  const run = state.run;
  if (!run) return '';
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) => {
    const relic = RELIC_BY_ID[id];
    return `<div class="relic-chip" title="${esc(relic.name)} — ${esc(relic.text)}">${relic.glyph}</div>`;
  }).join('');
  const potions = run.potions.map((id) => {
    const potion = POTION_BY_ID[id];
    return `<div class="relic-chip" title="${esc(potion.name)} — ${esc(potion.text)}">${potion.glyph}</div>`;
  }).join('');
  return `<header class="topbar">
    <div class="brand">Ember Deck<small>seed ${esc(run.seed)} · floor ${Math.min(run.floor + 1, FLOORS + 1)}</small></div>
    <div class="stat"><span class="ico">♥</span>
      <div class="hpbar"><i style="width:${hpPct}%"></i><span>${run.hp} / ${run.maxHp}</span></div>
    </div>
    <div class="stat"><span class="ico" style="color:var(--gold)">◉</span> ${run.gold}</div>
    <div class="relic-row">${relics}${potions}</div>
    <div class="spacer"></div>
    <button class="ghost-btn" data-action="view-deck">Deck (${run.deck.length}) <kbd>D</kbd></button>
    <button class="ghost-btn" data-action="abandon">Abandon run</button>
  </header>`;
}

// ---------------------------------------------------------------- cards

function cardHtml(instance, opts = {}) {
  const def = cardDef(instance);
  const classes = ['card', `rarity-${def.rarity}`];
  if (opts.static) classes.push('static');
  if (opts.selected) classes.push('selected');
  if (opts.unaffordable) classes.push('unaffordable');
  if (opts.pickable) classes.push('pickable');
  const attrs = opts.action
    ? `data-action="${opts.action}" data-index="${opts.index}" tabindex="0" role="button"`
    : '';
  const price = opts.price !== undefined
    ? `<div class="price-tag">◉ ${opts.price}</div>` : '';
  const key = opts.keyHint ? `<div class="key-hint">${opts.keyHint}</div>` : '';
  const exhaust = def.exhaust ? ' · Exhaust' : '';
  return `<div class="${classes.join(' ')}" ${attrs}
      title="${esc(def.name)} — ${esc(def.text)}">
    <div class="cost">${def.cost}</div>
    <div class="cname">${esc(def.name)}</div>
    <div class="art">${cardArtSvg(def)}</div>
    <div class="ctype">${def.type} · ${def.rarity}${exhaust}</div>
    <div class="ctext">${esc(def.text)}</div>
    ${key}${price}
  </div>`;
}

function statusChips(entity, isPlayer = false) {
  const chips = [];
  if (entity.block > 0) chips.push(`<span class="chip block">⛨ ${entity.block} Block</span>`);
  if (entity.strength > 0) chips.push(`<span class="chip strength">↑ ${entity.strength} Strength</span>`);
  const s = entity.status;
  if (s.burn > 0) chips.push(`<span class="chip burn">♨ ${s.burn} Burn</span>`);
  if (s.weak > 0) chips.push(`<span class="chip weak">☾ ${s.weak} Weak</span>`);
  if (s.vuln > 0) chips.push(`<span class="chip vuln">✧ ${s.vuln} Vulnerable</span>`);
  if (isPlayer) {
    const p = state.combat.powers;
    if (p.thorns) chips.push(`<span class="chip burn">✿ ${p.thorns} Thorns</span>`);
    if (p.turnBlock) chips.push(`<span class="chip block">▦ +${p.turnBlock} Block/turn</span>`);
    if (p.burnAmp) chips.push(`<span class="chip burn">♨ Burn +${p.burnAmp}</span>`);
    if (p.drawBonus) chips.push(`<span class="chip strength">▣ +${p.drawBonus} Draw/turn</span>`);
    if (p.energyBonus) chips.push(`<span class="chip strength">↯ +${p.energyBonus} Energy/turn</span>`);
  }
  return `<div class="chips">${chips.join('')}</div>`;
}

// --------------------------------------------------------------- screens

function titleScreen() {
  return `<div class="screen"><div class="center-col">
    <div>${keeperSvg(150)}</div>
    <h1 class="title">Ember Deck</h1>
    <p class="tagline">The kiln-tower has gone cold, and something crowned in ash
      guards its crown. Climb thirteen floors with a deck of living embers:
      draft cards, hoard relics, and relight the top — or gutter out trying.</p>
    <div class="seed-row">
      <label for="seed-input">Run seed</label>
      <input id="seed-input" value="${esc(state.seedInput)}" maxlength="24">
      <button class="ghost-btn" data-action="random-seed">Random</button>
    </div>
    <button class="big-btn" data-action="new-run">Begin the ascent</button>
    <div class="howto">
      <div><b>⚔ Card combat</b>Spend 3 energy a turn. Read each foe's intent,
        stack Burn, hide behind Block, and break them before they break you.
        Keys <kbd>1</kbd>–<kbd>9</kbd> play cards, <kbd>E</kbd> ends the turn.</div>
      <div><b>♜ The branching tower</b>Choose your path floor by floor: battles,
        elites with relics, hearths, shops and strange rooms. The Pyre
        Sovereign waits at the crown.</div>
      <div><b>✦ Build the deck</b>Draft a card after every battle, upgrade at
        hearths, thin the deck at shops. A lean deck of embers outburns a
        fat one of ash.</div>
    </div>
    <p class="footer-note">An original roguelike deckbuilder · mouse + keyboard · same seed, same tower</p>
  </div></div>`;
}

function mapScreen() {
  const run = state.run;
  const open = new Set(reachableNodes(run).map((n) => `${n.row}:${n.col}`));
  const yFrac = (row) => 0.97 - (row / FLOORS) * 0.93;
  let edges = '';
  for (const row of run.map) {
    for (const node of row) {
      for (const col of node.next) {
        const target = run.map[node.row + 1][col];
        const lit = run.at && run.at.row === node.row && run.at.col === node.col;
        edges += `<line x1="${node.x * 1000}" y1="${yFrac(node.row) * 640}"
          x2="${target.x * 1000}" y2="${yFrac(target.row) * 640}"
          stroke="${lit ? 'rgba(255,170,90,0.95)' : 'rgba(255,178,102,0.30)'}"
          stroke-width="${lit ? 3.4 : 2}" stroke-dasharray="${lit ? '' : '5 6'}"/>`;
      }
    }
  }
  let nodes = '';
  for (const row of run.map) {
    for (const node of row) {
      const isOpen = open.has(`${node.row}:${node.col}`);
      const isHere = run.at && run.at.row === node.row && run.at.col === node.col;
      const cls = ['map-node', node.type === 'boss' ? 'boss' : '',
        node.done ? 'done' : '', isHere ? 'here' : '', isOpen ? 'open' : ''].join(' ');
      const action = isOpen ? `data-action="node" data-row="${node.row}" data-col="${node.col}"` : '';
      nodes += `<button class="${cls}" ${action}
        style="left:${node.x * 100}%;top:${yFrac(node.row) * 100}%"
        title="Floor ${node.row + 1}: ${NODE_NAME[node.type]}">${NODE_ICON[node.type]}</button>`;
    }
  }
  const legend = Object.entries(NODE_NAME)
    .map(([type, name]) => `<span>${NODE_ICON[type]} ${name}</span>`).join('');
  return `<div class="screen">
    <div class="screen-head"><h2>The Cold Kiln</h2>
      <p>${run.at ? 'Choose the next room above.' : 'Choose a door on the first floor.'}
      Your lantern-light shows the paths you may take.</p></div>
    <div class="map-wrap">
      <svg class="edges" viewBox="0 0 1000 640" preserveAspectRatio="none">${edges}</svg>
      ${nodes}
    </div>
    <div class="map-legend">${legend}</div>
  </div>`;
}

function foeHtml(foe, index) {
  const dead = foe.hp <= 0;
  const targeting = state.selectedCard >= 0 || state.selectedPotion >= 0;
  const hpPct = Math.max(0, Math.round((foe.hp / foe.maxHp) * 100));
  const intent = foe.intent;
  const danger = intent && intent.kind === 'hit' && (intent.n + foe.strength) * intent.hits >= 12;
  return `<div class="combatant ${dead ? 'dead' : ''} ${targeting && !dead ? 'targetable' : ''}"
      data-foe="${foe.key}" data-action="foe" data-index="${index}"
      title="${esc(foe.name)}">
    <div class="intent ${danger ? 'danger' : ''}">${dead ? 'ash' : esc(intentText(foe))}</div>
    ${foeSvg(foe, foe.id === 'pyre-sovereign' ? 240 : 185)}
    <div class="name-tag">${esc(foe.name)}</div>
    <div class="foe-hp"><i style="width:${hpPct}%"></i><span>${Math.max(0, foe.hp)} / ${foe.maxHp}</span></div>
    ${statusChips(foe)}
  </div>`;
}

function combatScreen() {
  const run = state.run;
  const combat = state.combat;
  const hand = combat.hand.map((instance, i) => cardHtml(instance, {
    action: 'card', index: i, keyHint: i + 1,
    selected: state.selectedCard === i,
    unaffordable: !canPlay(combat, instance),
  })).join('');
  const potions = run.potions.map((id, i) => {
    const potion = POTION_BY_ID[id];
    return `<button class="potion-btn ${state.selectedPotion === i ? 'selected' : ''}"
      data-action="potion" data-index="${i}"
      title="${esc(potion.name)} — ${esc(potion.text)}">${potion.glyph}</button>`;
  }).join('');
  const log = combat.log.slice(-7).map((line) => `<div>${esc(line)}</div>`).join('');
  const hint = state.selectedCard >= 0
    ? 'Choose a foe to strike — or press <kbd>Esc</kbd> to put the card back.'
    : state.selectedPotion >= 0
      ? 'Choose a foe for the flask — or press <kbd>Esc</kbd>.'
      : 'Click a card to play it · <kbd>1</kbd>–<kbd>9</kbd> cards · <kbd>E</kbd> end turn · <kbd>D</kbd> deck';
  const kindName = combat.kind === 'boss' ? 'The Crown'
    : combat.kind === 'elite' ? 'Elite battle' : 'Battle';
  return `<div class="screen">
    <div class="arena">
      <div class="combat-log">${log}</div>
      <div class="turn-banner">${kindName}<br><b>Turn ${combat.turn}</b></div>
      <div class="ground"></div>
      <div class="player-side"><div class="combatant" data-foe="player">
        <div class="intent">✦ your move</div>
        ${keeperSvg(185)}
        <div class="name-tag">The Lantern-Keeper</div>
        <div class="foe-hp"><i style="width:${Math.max(0, Math.round((run.hp / run.maxHp) * 100))}%"></i>
          <span>${Math.max(0, run.hp)} / ${run.maxHp}</span></div>
        ${statusChips(combat, true)}
      </div></div>
      <div class="foes">${combat.foes.map(foeHtml).join('')}</div>
    </div>
    <div class="hint-line">${hint}</div>
    <div class="hand-bar">
      <div>
        <div class="potions">${potions || '<div class="pile">no potions</div>'}</div>
        <div class="energy-orb"><div><b>${combat.energy}</b><br><small>energy</small></div></div>
      </div>
      <div class="pile-box">
        <div class="pile">Draw<br><b>${combat.drawPile.length}</b></div>
        <div class="pile">Discard<br><b>${combat.discard.length}</b></div>
        <div class="pile">Exhaust<br><b>${combat.exhausted.length}</b></div>
      </div>
      <div class="hand">${hand || '<p class="tagline">Your hand is empty.</p>'}</div>
      <button class="end-turn" data-action="end-turn">End turn ⏎</button>
    </div>
  </div>`;
}

function rewardScreen() {
  const reward = state.reward;
  const cards = reward.cards.map((id, i) => cardHtml(makeCard(id), {
    static: true, action: 'reward-card', index: i,
  })).join('');
  const extras = [
    reward.gold > 0 ? `<span class="stat"><span style="color:var(--gold)">◉</span> +${reward.gold} gold</span>` : '',
    reward.relic ? `<span class="stat">${reward.relic.glyph} Relic: <b>${esc(reward.relic.name)}</b> — ${esc(reward.relic.text)}</span>` : '',
    reward.potion ? `<span class="stat">${reward.potion.glyph} Potion: <b>${esc(reward.potion.name)}</b></span>` : '',
  ].filter(Boolean).map((line) => `<div>${line}</div>`).join('');
  return `<div class="screen"><div class="center-col">
    <div class="screen-head"><h2>Spoils of the Ash</h2>
      <div style="display:flex;flex-direction:column;gap:5px;align-items:center;margin-top:8px">${extras || 'The foe leaves nothing but warmth.'}</div>
      <p>Add one card to your deck, or travel light.</p></div>
    <div class="card-row">${cards}</div>
    <button class="ghost-btn" data-action="reward-skip" style="font-size:16px;padding:11px 28px">
      Skip — keep the deck lean</button>
  </div></div>`;
}

function shopScreen() {
  const run = state.run;
  const shop = state.shop;
  const cards = shop.cards.map((item, i) => item.sold
    ? `<div class="shelf-item"><div class="sold-stamp">— sold —</div></div>`
    : `<div class="shelf-item">${cardHtml(makeCard(item.id), {
        static: true, action: 'shop-card', index: i, price: item.price,
        unaffordable: run.gold < item.price,
      })}</div>`).join('');
  const relic = shop.relic && !shop.relic.sold
    ? `<div class="shelf-item"><button class="relic-card" data-action="shop-relic"
        ${run.gold < shop.relic.price ? 'disabled style="opacity:.55"' : ''}>
        <div class="glyph">${RELIC_BY_ID[shop.relic.id].glyph}</div>
        <b>${esc(RELIC_BY_ID[shop.relic.id].name)}</b>
        <span>${esc(RELIC_BY_ID[shop.relic.id].text)}</span>
        <div style="color:var(--gold);margin-top:9px">◉ ${shop.relic.price}</div>
      </button></div>`
    : '';
  const potions = shop.potions.map((item, i) => item.sold ? ''
    : `<div class="shelf-item"><button class="relic-card" data-action="shop-potion" data-index="${i}"
        ${run.gold < item.price || run.potions.length >= 2 ? 'disabled style="opacity:.55"' : ''}>
        <div class="glyph">${POTION_BY_ID[item.id].glyph}</div>
        <b>${esc(POTION_BY_ID[item.id].name)}</b>
        <span>${esc(POTION_BY_ID[item.id].text)}</span>
        <div style="color:var(--gold);margin-top:9px">◉ ${item.price}</div>
      </button></div>`).join('');
  return `<div class="screen">
    <div class="screen-head"><h2>The Ember Peddler's Stall</h2>
      <p>“Warm hands, warm prices.” You carry ◉ ${run.gold}.</p></div>
    <div class="center-col" style="justify-content:flex-start;overflow:auto">
      <div class="card-row">${cards}</div>
      <div class="shop-shelf">${relic}${potions}
        <div class="shelf-item"><button class="relic-card" data-action="shop-remove"
          ${run.gold < shop.removal ? 'disabled style="opacity:.55"' : ''}>
          <div class="glyph">✂</div><b>Card Removal</b>
          <span>Burn one card from your deck forever. A lean deck draws its best embers.</span>
          <div style="color:var(--gold);margin-top:9px">◉ ${shop.removal}</div>
        </button></div>
      </div>
      <button class="big-btn" data-action="leave-room" style="margin-top:22px">Leave the stall</button>
    </div>
  </div>`;
}

function restScreen() {
  const run = state.run;
  const healAmount = Math.floor(run.maxHp * 0.3);
  return `<div class="screen"><div class="center-col">
    <div class="panel">
      <h2>A Hearth, Still Warm</h2>
      <p>Someone banked these coals not long ago. You may rest by them,
        or use the heat to temper one card of your deck.</p>
      <div class="choice-col">
        <button class="choice-btn" data-action="rest-heal">Rest by the hearth
          <small>Heal ${healAmount} HP (30% of max)</small></button>
        <button class="choice-btn" data-action="rest-upgrade">Temper a card
          <small>Upgrade one card in your deck, permanently</small></button>
      </div>
    </div>
  </div></div>`;
}

function eventScreen() {
  const event = state.event;
  if (state.eventResult) {
    return `<div class="screen"><div class="center-col">
      <div class="panel"><h2>${esc(event.title)}</h2>
        <p>${esc(state.eventResult)}</p>
        <div class="choice-col">
          <button class="choice-btn" data-action="leave-room">Climb on</button>
        </div></div>
    </div></div>`;
  }
  const choices = event.choices.map((choice, i) => `
    <button class="choice-btn" data-action="event-choice" data-index="${i}">
      ${esc(choice.label)}<small>${esc(choice.detail)}</small></button>`).join('');
  return `<div class="screen"><div class="center-col">
    <div class="panel"><h2>${esc(event.title)}</h2>
      <p>${esc(event.body)}</p>
      <div class="choice-col">${choices}</div></div>
  </div></div>`;
}

function statsGrid() {
  const s = state.run.stats;
  const cells = [
    [state.run.floor + 1, 'floors climbed'],
    [s.kills, 'foes felled'],
    [s.cardsPlayed, 'cards played'],
    [s.turns, 'turns taken'],
    [s.damageDealt, 'damage dealt'],
    [s.damageTaken, 'damage taken'],
    [s.goldEarned, 'gold earned'],
    [state.run.deck.length, 'cards in deck'],
  ];
  return `<div class="stats-grid">${cells
    .map(([value, label]) => `<div><b>${value}</b><span>${label}</span></div>`).join('')}</div>`;
}

function endScreen(won) {
  const run = state.run;
  const relics = run.relics.map((id) => RELIC_BY_ID[id].name).join(' · ') || 'none';
  return `<div class="screen"><div class="center-col">
    ${won ? keeperSvg(170) : ''}
    <h1 class="title" style="font-size:58px">${won ? 'The Crown Relights' : 'The Lantern Gutters Out'}</h1>
    <p class="tagline">${won
      ? 'The Pyre Sovereign folds into grey ash, and the kiln-tower breathes '
        + 'warm for the first time in a century. Your deck of embers did that.'
      : `On floor ${run.floor + 1} the cold wins — this time. The tower keeps `
        + 'your seed, and every lesson the ash taught you.'}</p>
    ${statsGrid()}
    <p class="footer-note">Seed ${esc(run.seed)} · Relics: ${esc(relics)}</p>
    <div style="display:flex;gap:14px">
      <button class="big-btn" data-action="retry-seed">Retry this seed</button>
      <button class="ghost-btn" data-action="fresh-run" style="font-size:17px;padding:12px 26px">
        New random tower</button>
    </div>
  </div></div>`;
}

function modalHtml() {
  if (!state.modal) return '';
  const run = state.run;
  if (state.modal.kind === 'deck') {
    const sorted = run.deck.slice().sort((a, b) =>
      cardDef(a).name.localeCompare(cardDef(b).name));
    return `<div class="modal-back" data-action="close-modal">
      <div class="modal"><h2>Your deck — ${run.deck.length} cards</h2>
      <div class="deck-grid">${sorted.map((c) => cardHtml(c, { static: true })).join('')}</div>
      <p class="footer-note" style="margin-top:16px">Click outside or press Esc to close</p>
      </div></div>`;
  }
  const { title, filter } = state.modal;
  const picks = run.deck
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => filter(card));
  return `<div class="modal-back">
    <div class="modal"><h2>${esc(title)}</h2>
    <div class="deck-grid">${picks.map(({ card, index }) => cardHtml(card, {
      static: true, pickable: true, action: 'pick-card', index,
    })).join('') || '<p class="tagline">No eligible cards.</p>'}</div>
    <div style="text-align:center;margin-top:18px">
      <button class="ghost-btn" data-action="cancel-pick">Never mind</button></div>
    </div></div>`;
}

function render() {
  const screens = {
    title: titleScreen, map: mapScreen, combat: combatScreen,
    reward: rewardScreen, shop: shopScreen, rest: restScreen,
    event: eventScreen, over: () => endScreen(false), win: () => endScreen(true),
  };
  appEl.innerHTML = topBar() + screens[state.screen]() + modalHtml();
}

// ------------------------------------------------------------ run flow

function beginRun(seed) {
  state.run = newRun(seed);
  state.combat = null;
  state.reward = null;
  state.selectedCard = -1;
  state.selectedPotion = -1;
  state.screen = 'map';
  render();
}

function enterNode(node) {
  const run = state.run;
  run.at = { row: node.row, col: node.col };
  run.floor = node.row;
  node.done = true;
  state.lastNodeKind = node.type;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    state.combat = startCombat(run, node.type, node.row);
    state.screen = 'combat';
  } else if (node.type === 'shop') {
    state.shop = shopStock(run);
    state.screen = 'shop';
  } else if (node.type === 'rest') {
    state.screen = 'rest';
  } else {
    state.event = rollEvent(run);
    state.eventResult = null;
    state.screen = 'event';
  }
  render();
}

function afterCombat() {
  const combat = state.combat;
  if (!combat.won) {
    state.screen = 'over';
  } else if (combat.kind === 'boss') {
    state.screen = 'win';
  } else {
    state.reward = battleRewards(state.run, combat.kind);
    state.screen = 'reward';
  }
  state.selectedCard = -1;
  state.selectedPotion = -1;
  render();
}

function backToMap() {
  state.screen = 'map';
  state.reward = null;
  state.shop = null;
  state.event = null;
  state.eventResult = null;
  render();
}

// Float damage numbers over whoever was hit, then re-render.
function showEvents(events) {
  render();
  for (const event of events) {
    if (event.kind !== 'hit') continue;
    const anchor = document.querySelector(`[data-foe="${event.target}"] .figure`)
      || document.querySelector(`[data-foe="${event.target}"]`);
    if (!anchor) continue;
    const rect = anchor.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = `floater${event.target === 'player' ? ' hurt' : ''}`
      + `${event.amount === 0 && event.blocked > 0 ? ' blocked' : ''}`;
    el.textContent = event.amount > 0
      ? `-${event.amount}`
      : event.blocked > 0 ? `⛨ ${event.blocked}` : '0';
    el.style.left = `${rect.left + rect.width / 2 + (Math.random() * 36 - 18)}px`;
    el.style.top = `${rect.top + rect.height * 0.34}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1100);
    if (event.amount > 0) {
      anchor.classList.add('shake');
      setTimeout(() => anchor.classList.remove('shake'), 360);
    }
  }
}

function tryPlayCard(handIndex, targetIndex) {
  const combat = state.combat;
  const instance = combat.hand[handIndex];
  if (!instance) return;
  const def = cardDef(instance);
  if (def.cost > combat.energy) {
    toast('Not enough energy for that ember.');
    return;
  }
  const living = combat.foes.filter((f) => f.hp > 0);
  if (def.target === 'enemy' && living.length > 1 && targetIndex === undefined) {
    state.selectedCard = state.selectedCard === handIndex ? -1 : handIndex;
    state.selectedPotion = -1;
    render();
    return;
  }
  const target = targetIndex !== undefined
    ? targetIndex
    : combat.foes.findIndex((f) => f.hp > 0);
  state.selectedCard = -1;
  const events = playCard(combat, handIndex, target);
  showEvents(events);
  if (combat.over) setTimeout(afterCombat, 750);
}

function tryPotion(potionIndex, targetIndex) {
  const run = state.run;
  const potion = POTION_BY_ID[run.potions[potionIndex]];
  if (!potion) return;
  const living = state.combat.foes.filter((f) => f.hp > 0);
  if (potion.target === 'enemy' && living.length > 1 && targetIndex === undefined) {
    state.selectedPotion = state.selectedPotion === potionIndex ? -1 : potionIndex;
    state.selectedCard = -1;
    render();
    return;
  }
  const target = targetIndex !== undefined
    ? targetIndex
    : state.combat.foes.findIndex((f) => f.hp > 0);
  state.selectedPotion = -1;
  const events = usePotion(state.combat, potionIndex, target);
  toast(`${potion.name} used.`);
  showEvents(events);
  if (state.combat.over) setTimeout(afterCombat, 750);
}

function doEndTurn() {
  if (state.screen !== 'combat' || state.combat.over) return;
  state.selectedCard = -1;
  state.selectedPotion = -1;
  const events = endTurn(state.combat);
  showEvents(events);
  if (state.combat.over) setTimeout(afterCombat, 850);
}

// --------------------------------------------------------------- actions

const actions = {
  'new-run': () => {
    const input = document.getElementById('seed-input');
    beginRun((input && input.value.trim()) || state.seedInput);
  },
  'random-seed': () => {
    state.seedInput = String(Math.floor(Math.random() * 90000) + 10000);
    render();
  },
  'retry-seed': () => beginRun(state.run.seed),
  'fresh-run': () => beginRun(String(Math.floor(Math.random() * 90000) + 10000)),
  abandon: () => {
    state.run = null;
    state.screen = 'title';
    render();
  },
  node: (el) => {
    const node = state.run.map[Number(el.dataset.row)][Number(el.dataset.col)];
    enterNode(node);
  },
  card: (el) => tryPlayCard(Number(el.dataset.index)),
  foe: (el) => {
    const index = Number(el.dataset.index);
    if (state.selectedCard >= 0) tryPlayCard(state.selectedCard, index);
    else if (state.selectedPotion >= 0) tryPotion(state.selectedPotion, index);
  },
  potion: (el) => tryPotion(Number(el.dataset.index)),
  'end-turn': () => doEndTurn(),
  'reward-card': (el) => {
    const id = state.reward.cards[Number(el.dataset.index)];
    addCard(state.run, id);
    toast(`${CARD_BY_ID[id].name} joins your deck.`);
    backToMap();
  },
  'reward-skip': () => backToMap(),
  'leave-room': () => backToMap(),
  'shop-card': (el) => {
    const item = state.shop.cards[Number(el.dataset.index)];
    if (item.sold || state.run.gold < item.price) return;
    state.run.gold -= item.price;
    item.sold = true;
    addCard(state.run, item.id);
    toast(`${CARD_BY_ID[item.id].name} joins your deck.`);
    render();
  },
  'shop-relic': () => {
    const item = state.shop.relic;
    if (!item || item.sold || state.run.gold < item.price) return;
    state.run.gold -= item.price;
    item.sold = true;
    const relic = gainRelic(state.run, item.id);
    toast(relic ? `Relic gained: ${relic.name}` : 'Already owned.');
    render();
  },
  'shop-potion': (el) => {
    const item = state.shop.potions[Number(el.dataset.index)];
    if (item.sold || state.run.gold < item.price || state.run.potions.length >= 2) return;
    state.run.gold -= item.price;
    item.sold = true;
    state.run.potions.push(item.id);
    toast(`${POTION_BY_ID[item.id].name} on your belt.`);
    render();
  },
  'shop-remove': () => {
    if (state.run.gold < state.shop.removal) return;
    state.modal = {
      kind: 'pick',
      title: `Burn one card forever (◉ ${state.shop.removal})`,
      filter: () => true,
      onPick: (card, index) => {
        state.run.gold -= state.shop.removal;
        state.run.deck.splice(index, 1);
        state.run.removalPrice += 25;
        state.shop.removal = Math.round(state.run.removalPrice
          * (state.run.relics.includes('wax-seal') ? 0.8 : 1));
        toast(`${CARD_BY_ID[card.id].name} burns away.`);
      },
    };
    render();
  },
  'rest-heal': () => {
    const healed = heal(state.run, Math.floor(state.run.maxHp * 0.3));
    toast(`You rest and mend ${healed} HP.`);
    backToMap();
  },
  'rest-upgrade': () => {
    state.modal = {
      kind: 'pick',
      title: 'Temper one card in the hearth',
      filter: (card) => !card.up,
      onPick: (card) => {
        card.up = true;
        toast(`${CARD_BY_ID[card.id].name} is upgraded.`);
        backToMap();
      },
    };
    render();
  },
  'event-choice': (el) => {
    const choice = state.event.choices[Number(el.dataset.index)];
    state.eventResult = applyEvent(state.run, choice.effect);
    render();
  },
  'view-deck': () => {
    state.modal = { kind: 'deck' };
    render();
  },
  'close-modal': (el, event) => {
    if (event.target === el) {
      state.modal = null;
      render();
    }
  },
  'cancel-pick': () => {
    state.modal = null;
    render();
  },
  'pick-card': (el) => {
    const index = Number(el.dataset.index);
    const card = state.run.deck[index];
    const onPick = state.modal.onPick;
    state.modal = null;
    onPick(card, index);
    render();
  },
};

appEl.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const handler = actions[el.dataset.action];
  if (handler) handler(el, event);
});

document.addEventListener('keydown', (event) => {
  if (event.target.tagName === 'INPUT') {
    if (event.key === 'Enter') actions['new-run']();
    return;
  }
  if (event.key === 'Escape') {
    if (state.modal) state.modal = null;
    state.selectedCard = -1;
    state.selectedPotion = -1;
    render();
    return;
  }
  if ((event.key === 'd' || event.key === 'D') && state.run) {
    state.modal = state.modal ? null : { kind: 'deck' };
    render();
    return;
  }
  if (state.screen !== 'combat' || state.modal) return;
  if (event.key === 'e' || event.key === 'E') {
    doEndTurn();
    return;
  }
  if (event.key >= '1' && event.key <= '9') {
    tryPlayCard(Number(event.key) - 1);
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    const living = state.combat.foes
      .map((foe, i) => (foe.hp > 0 ? i : -1)).filter((i) => i >= 0);
    if (living.length === 0) return;
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const at = living.indexOf(state.targetCursor);
    state.targetCursor = living[(at + step + living.length) % living.length];
    toast(`Target: ${state.combat.foes[state.targetCursor].name}`);
    return;
  }
  if (event.key === 'Enter' && state.selectedCard >= 0) {
    tryPlayCard(state.selectedCard, state.targetCursor);
  }
});

// --------------------------------------------------------- ember backdrop

function startEmbers() {
  const canvas = document.getElementById('embers');
  const ctx = canvas.getContext('2d');
  let motes = [];
  const resize = () => {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    motes = Array.from({ length: 52 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.5 + Math.random() * 1.3,
      speed: 0.18 + Math.random() * 0.55,
      sway: Math.random() * Math.PI * 2,
    }));
  };
  resize();
  addEventListener('resize', resize);
  const tick = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const mote of motes) {
      mote.y -= mote.speed;
      mote.sway += 0.012;
      mote.x += Math.sin(mote.sway) * 0.35;
      if (mote.y < -6) {
        mote.y = canvas.height + 6;
        mote.x = Math.random() * canvas.width;
      }
      const glow = ctx.createRadialGradient(mote.x, mote.y, 0, mote.x, mote.y, mote.r * 4);
      glow.addColorStop(0, 'rgba(255,190,110,0.9)');
      glow.addColorStop(1, 'rgba(255,110,40,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  tick();
}

// ------------------------------------------------------- screenshot staging
// ?shot= builds a rich, deterministic mid-run scene so screenshots show
// the real game at its best rather than an empty first screen.

function stageShot(shot, seed) {
  const run = newRun(seed);
  state.run = run;
  run.hp = 54;
  run.gold = 143;
  gainRelic(run, 'brass-lantern');
  gainRelic(run, 'ember-flask');
  addCard(run, 'cinder-rain');
  addCard(run, 'stoke', true);
  addCard(run, 'white-flame');
  run.potions = ['fire-flask', 'tonic'];

  if (shot === 'map') {
    // Walk a plausible path up to floor 5, leaving the tower above open.
    let node = run.map[0][1];
    for (let row = 0; row <= 4; row += 1) {
      node.done = true;
      run.at = { row: node.row, col: node.col };
      run.floor = node.row;
      if (row < 4) node = run.map[row + 1][node.next[0]];
    }
    state.screen = 'map';
  } else if (shot === 'battle') {
    run.floor = 6;
    state.combat = startCombat(run, 'battle', 6);
    const combat = state.combat;
    // Guarantee a photogenic, honest mid-fight: two foes if the roll gave
    // one, burn ticking, block up, a hand worth reading.
    if (combat.foes.length === 1) {
      const extra = startCombat(run, 'battle', 2).foes[0];
      extra.key = 'foe1';
      combat.foes.push(extra);
    }
    combat.turn = 3;
    combat.block = 9;
    combat.strength = 2;
    combat.foes[0].status.burn = 4;
    combat.foes[0].hp = Math.max(6, combat.foes[0].hp - 13);
    if (combat.foes[1]) combat.foes[1].status.vuln = 2;
    combat.hand = ['white-flame', 'cinder-rain', 'ash-veil', 'twin-flare', 'kindle']
      .map((id) => makeCard(id, id === 'kindle'));
    combat.energy = 3;
    combat.log = [
      'You play Stoke the Core.',
      'You gain 2 Strength.',
      `${combat.foes[0].name} catches 4 Burn.`,
      'You gain 9 Block.',
    ];
    state.screen = 'combat';
  } else if (shot === 'reward') {
    run.floor = 4;
    state.reward = {
      gold: 71,
      cards: ['furnace-roar', 'lantern-oil', 'banked-coals'],
      relic: RELIC_BY_ID['tinder-box'],
      potion: POTION_BY_ID['surge'],
    };
    state.screen = 'reward';
  }
  render();
}

// ------------------------------------------------------------------- init

startEmbers();
const shot = params.get('shot');
if (shot === 'start') {
  state.screen = 'title';
  render();
} else if (shot === 'map' || shot === 'battle' || shot === 'reward') {
  stageShot(shot, params.get('seed') || '1');
} else {
  render();
}
