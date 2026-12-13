// Original SVG art for Ember Deck, drawn in code: no image assets.
// Every foe is a layered silhouette in its own hue with ember eyes;
// the keeper carries the lantern the whole climb is about.

function eyes(x1, y, x2, r = 3.4) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="#ffd9a0"/>
    <circle cx="${x2}" cy="${y}" r="${r}" fill="#ffd9a0"/>
    <circle cx="${x1}" cy="${y}" r="${r * 2.1}" fill="#ff8a3c" opacity="0.28"/>
    <circle cx="${x2}" cy="${y}" r="${r * 2.1}" fill="#ff8a3c" opacity="0.28"/>`;
}

const SHAPES = {
  hound: (c, d) => `
    <path d="M28 128 Q20 84 52 70 L96 60 Q128 34 158 44 L196 58 L188 78 L150 78
      Q146 104 128 118 L132 150 L114 150 L104 124 L64 128 L58 152 L40 152 L38 130 Z"
      fill="${c}"/>
    <path d="M52 70 Q30 44 14 52 Q26 76 44 84 Z" fill="${d}"/>
    <path d="M150 46 L162 22 L172 50 Z M128 52 L132 28 L146 52 Z" fill="${d}"/>
    <path d="M70 96 Q104 86 132 96" stroke="#ffb37a" stroke-width="3" fill="none" opacity="0.7"/>
    ${eyes(168, 60, 184, 3)}`,
  imp: (c, d) => `
    <ellipse cx="110" cy="104" rx="42" ry="48" fill="${c}"/>
    <circle cx="110" cy="48" r="30" fill="${c}"/>
    <path d="M84 32 L58 6 L92 20 Z M136 32 L162 6 L128 20 Z" fill="${d}"/>
    <path d="M70 96 Q34 84 26 52 Q52 62 74 78 Z M150 96 Q186 84 194 52 Q168 62 146 78 Z" fill="${d}"/>
    <path d="M92 150 L86 168 M128 150 L134 168" stroke="${d}" stroke-width="9" stroke-linecap="round"/>
    <path d="M94 66 Q110 78 126 66" stroke="#ffd9a0" stroke-width="3" fill="none"/>
    ${eyes(98, 46, 122)}`,
  spider: (c, d) => `
    <g stroke="${d}" stroke-width="7" stroke-linecap="round" fill="none">
      <path d="M74 92 L30 62 L14 96"/><path d="M70 112 L22 104 L8 140"/>
      <path d="M146 92 L190 62 L206 96"/><path d="M150 112 L198 104 L212 140"/>
      <path d="M80 130 L44 156"/><path d="M140 130 L176 156"/>
    </g>
    <ellipse cx="110" cy="112" rx="46" ry="40" fill="${c}"/>
    <circle cx="110" cy="74" r="26" fill="${c}"/>
    <path d="M92 132 Q110 146 128 132" stroke="#ffb37a" stroke-width="3" fill="none" opacity="0.8"/>
    ${eyes(98, 72, 122)}${eyes(88, 60, 132, 2.2)}`,
  bat: (c, d) => `
    <path d="M104 84 Q58 40 12 58 Q34 84 26 112 Q56 104 74 128 Q88 106 104 104 Z" fill="${d}"/>
    <path d="M116 84 Q162 40 208 58 Q186 84 194 112 Q164 104 146 128 Q132 106 116 104 Z" fill="${d}"/>
    <ellipse cx="110" cy="102" rx="26" ry="36" fill="${c}"/>
    <circle cx="110" cy="62" r="20" fill="${c}"/>
    <path d="M96 48 L90 26 L106 40 Z M124 48 L130 26 L114 40 Z" fill="${d}"/>
    <path d="M102 76 L106 86 L110 76 L114 86 L118 76" fill="#ffd9a0"/>
    ${eyes(101, 60, 119, 2.8)}`,
  wraith: (c, d) => `
    <path d="M110 22 Q152 30 156 84 L164 158 L140 140 L122 162 L104 140 L86 162
      L68 140 L54 158 L62 84 Q66 30 110 22 Z" fill="${c}" opacity="0.92"/>
    <path d="M64 96 Q30 104 22 132 Q48 128 66 116 Z M156 96 Q190 104 198 132 Q172 128 154 116 Z" fill="${d}" opacity="0.85"/>
    <ellipse cx="110" cy="88" rx="13" ry="18" fill="#140d08" opacity="0.75"/>
    ${eyes(94, 58, 126, 4)}`,
  golem: (c, d) => `
    <path d="M62 66 L158 66 L172 150 L48 150 Z" fill="${c}"/>
    <rect x="84" y="26" width="52" height="42" rx="9" fill="${c}"/>
    <path d="M62 72 L26 96 L38 152 L58 150 Z M158 72 L194 96 L182 152 L162 150 Z" fill="${d}"/>
    <path d="M84 104 L110 88 L128 112 L104 132 Z" fill="#ff8a3c" opacity="0.85"/>
    <path d="M70 84 L96 96 M150 84 L126 98" stroke="#ffb37a" stroke-width="3" opacity="0.6"/>
    ${eyes(98, 46, 122)}`,
  serpent: (c, d) => `
    <path d="M36 152 Q40 112 84 116 Q128 120 124 88 Q121 58 152 44 L196 30 L188 56
      Q160 66 158 92 Q156 132 104 140 Q64 146 58 160 Z" fill="${c}"/>
    <path d="M152 44 L138 16 L166 34 Z M170 38 L166 10 L188 30 Z" fill="${d}"/>
    <path d="M60 132 Q96 122 128 128" stroke="#ffb37a" stroke-width="3" fill="none" opacity="0.7"/>
    <path d="M188 52 L206 60 L188 66" fill="#ff5a2a"/>
    ${eyes(172, 44, 188, 3)}`,
  knight: (c, d) => `
    <path d="M110 14 L146 40 L142 96 L158 158 L126 158 L118 116 L102 116 L94 158 L62 158
      L78 96 L74 40 Z" fill="${c}"/>
    <path d="M110 14 L118 44 L102 44 Z" fill="#ff8a3c"/>
    <rect x="88" y="56" width="44" height="8" rx="4" fill="#140d08"/>
    <path d="M142 70 L196 58 L202 128 L152 150 L140 104 Z" fill="${d}"/>
    <path d="M168 84 L182 116 L160 116 Z" fill="#ff8a3c" opacity="0.9"/>
    <path d="M78 72 L44 118 L58 128 L84 96 Z" fill="${d}"/>
    ${eyes(100, 60, 120, 2.6)}`,
  sentinel: (c, d) => `
    <path d="M110 8 L168 52 L158 160 L62 160 L52 52 Z" fill="${c}"/>
    <path d="M110 8 L132 52 L110 92 L88 52 Z" fill="${d}"/>
    <path d="M62 96 L158 96 L154 122 L66 122 Z" fill="${d}" opacity="0.8"/>
    <circle cx="110" cy="70" r="11" fill="#ff8a3c"/>
    <circle cx="110" cy="70" r="20" fill="#ff8a3c" opacity="0.25"/>
    <path d="M52 70 L18 110 L34 122 L58 96 Z M168 70 L202 110 L186 122 L162 96 Z" fill="${d}"/>
    ${eyes(110, 70, 110, 4)}`,
  sovereign: (c, d) => `
    <path d="M110 34 Q168 44 176 110 L188 168 L32 168 L44 110 Q52 44 110 34 Z" fill="${c}"/>
    <path d="M66 40 L52 4 L88 28 L110 0 L132 28 L168 4 L154 40 Q110 24 66 40 Z" fill="#f5c451"/>
    <path d="M44 110 Q8 120 4 152 Q34 146 50 130 Z M176 110 Q212 120 216 152 Q186 146 170 130 Z" fill="${d}"/>
    <path d="M84 128 Q110 108 136 128 Q128 156 110 160 Q92 156 84 128 Z" fill="#ff8a3c" opacity="0.9"/>
    <path d="M88 84 Q110 98 132 84" stroke="#ffd9a0" stroke-width="4" fill="none"/>
    ${eyes(90, 66, 130, 4.6)}`,
};

export function foeSvg(foe, size = 190) {
  const c = `hsl(${foe.hue} 42% 30%)`;
  const d = `hsl(${foe.hue} 48% 19%)`;
  const body = (SHAPES[foe.shape] || SHAPES.imp)(c, d);
  return `<svg class="figure" width="${size}" height="${Math.round(size * 0.82)}"
    viewBox="0 0 220 180" role="img" aria-label="${foe.name}">
    <ellipse cx="110" cy="166" rx="72" ry="10" fill="#000" opacity="0.45"/>
    ${body}</svg>`;
}

export function keeperSvg(size = 190) {
  return `<svg class="figure" width="${size}" height="${Math.round(size * 0.95)}"
    viewBox="0 0 200 190" role="img" aria-label="The lantern-keeper">
    <ellipse cx="96" cy="178" rx="58" ry="9" fill="#000" opacity="0.45"/>
    <path d="M96 30 Q128 38 132 84 L142 172 L52 172 L62 84 Q66 38 96 30 Z" fill="#3a2c20"/>
    <path d="M96 30 Q122 36 128 76 L66 76 Q72 36 96 30 Z" fill="#54402c"/>
    <circle cx="97" cy="58" r="17" fill="#d9b48c"/>
    <circle cx="91" cy="57" r="2.4" fill="#2c2016"/>
    <circle cx="103" cy="57" r="2.4" fill="#2c2016"/>
    <path d="M92 67 Q97 70 102 67" stroke="#8a5a3a" stroke-width="2" fill="none"/>
    <path d="M78 52 Q97 34 116 52 L116 44 Q97 26 78 44 Z" fill="#2c2016"/>
    <path d="M64 92 L34 128 L48 138 L72 110 Z" fill="#463524"/>
    <path d="M128 92 L154 116 L144 130 L120 110 Z" fill="#463524"/>
    <path d="M84 172 L88 128 L106 128 L110 172 Z" fill="#2c2016"/>
    <g>
      <line x1="150" y1="122" x2="150" y2="134" stroke="#8a6a44" stroke-width="3"/>
      <rect x="134" y="134" width="32" height="40" rx="6" fill="#241a12" stroke="#c9973f" stroke-width="3"/>
      <circle cx="150" cy="154" r="10" fill="#ffc46b"/>
      <circle cx="150" cy="154" r="19" fill="#ff8a3c" opacity="0.32"/>
      <path d="M150 140 Q158 152 150 162 Q142 152 150 140 Z" fill="#ff5a2a"/>
    </g>
    <path d="M70 100 Q97 112 124 100" stroke="#c9973f" stroke-width="3" fill="none"/>
  </svg>`;
}

// Card art: an original glyph scene per card family, tinted by rarity.
const CARD_GLYPHS = {
  jab: '♨', 'cinder-guard': '⛨', kindle: '✦', 'spark-lash': '↯', 'ash-veil': '☁',
  'coal-toss': '●', bellows: '≋', 'soot-step': '☾', 'twin-flare': '✧', dampen: '≈',
  'iron-rim': '⬟', 'flare-up': '✺', 'warm-hands': '✚', 'pyre-brand': '♜',
  'cinder-rain': '☂', stoke: '↑', 'thorn-ash': '✿', 'banked-coals': '▦',
  'quick-match': '⚡', backdraft: '↩', 'glass-edge': '◆', 'smoke-screen': '≀',
  'lantern-oil': '✦', 'ember-heart': '♥', 'white-flame': '♨', 'furnace-roar': '♞',
  'second-dawn': '☀', 'phoenix-ash': '❧', wildfire: '✹', 'obsidian-wall': '▣',
  'triple-tongue': 'Ψ', 'soul-tithe': '☠',
};

export function cardArtSvg(def) {
  const glyph = CARD_GLYPHS[def.id] || '✦';
  const hue = def.type === 'attack' ? 18 : def.type === 'power' ? 42 : 205;
  const sat = def.rarity === 'rare' ? 72 : 52;
  return `<svg width="100%" height="74" viewBox="0 0 140 74" preserveAspectRatio="none"
      aria-hidden="true">
    <defs>
      <radialGradient id="cg-${def.id}" cx="50%" cy="88%" r="95%">
        <stop offset="0%" stop-color="hsl(${hue} ${sat}% 46%)"/>
        <stop offset="55%" stop-color="hsl(${hue} ${sat}% 24%)"/>
        <stop offset="100%" stop-color="hsl(${hue} 40% 12%)"/>
      </radialGradient>
    </defs>
    <rect width="140" height="74" fill="url(#cg-${def.id})"/>
    <path d="M0 74 L26 40 L48 62 L74 30 L98 58 L118 38 L140 74 Z"
      fill="rgba(10,6,4,0.55)"/>
    <circle cx="70" cy="60" r="17" fill="rgba(255,150,60,0.35)"/>
    <text x="70" y="52" text-anchor="middle" font-size="36"
      fill="#ffe3ae" font-family="Georgia, serif">${glyph}</text>
  </svg>`;
}
