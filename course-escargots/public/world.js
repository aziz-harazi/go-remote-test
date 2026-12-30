// Dessin du village en vue de biais. Tous les textes viennent de constantes du jeu.
import { BUILDINGS } from './village.js';

const LAND = [
  { grass: '#7cc95a', light: '#92d96c', dark: '#5ba63f', leaf: '#2f8f3a', leaf2: '#46ab4b', water: '#4fc0ea' },
  { grass: '#d9a35c', light: '#e8b973', dark: '#a8703a', leaf: '#b8481f', leaf2: '#dc6e2e', water: '#5fb0c4' },
  { grass: '#3f6f8a', light: '#4d81a0', dark: '#2a4f68', leaf: '#1f4a5c', leaf2: '#2d6472', water: '#27406f' },
];
// Murs de plus en plus beaux : bois, pierre, pierre bleue, améthyste, or. [dessus, gauche, droite]
const WALLS = [
  ['#e0b072', '#b9854a', '#996a36'], ['#dcdce6', '#aeb0c0', '#8b8da0'], ['#bfe0ff', '#7fb2e0', '#5a8cbc'],
  ['#e2c6ff', '#b189e0', '#8c62bd'], ['#fff0a8', '#f2c53d', '#cf9a1a'],
];
const SLIME = ['#a9b48a', '#76825c', '#596343'];

const poly = (points, fill) => `<path d="M${points.map((p) => p.join(' ')).join('L')}z" fill="${fill}"/>`;

function box(x, y, w, h, [top, left, right]) {
  const d = w / 2;
  return poly([[x - w, y], [x, y + d], [x, y + d - h], [x - w, y - h]], left)
    + poly([[x + w, y], [x, y + d], [x, y + d - h], [x + w, y - h]], right)
    + poly([[x - w, y - h], [x, y + d - h], [x + w, y - h], [x, y - d - h]], top);
}
const roof = (x, y, w, h, left, right) => poly([[x - w, y], [x, y + w / 2], [x, y - h]], left)
  + poly([[x + w, y], [x, y + w / 2], [x, y - h]], right);
const flag = (x, y, color) => `<path d="M${x} ${y}v-20" stroke="#5a4632" stroke-width="2.500"/><path d="M${x} ${y - 20}l14 5-14 5z" fill="${color}"/>`;

const SPRITES = {
  chateau(level, wall, team) {
    const h = 24 + level * 4;
    const towers = (x, y) => box(x, y, 9, h + 14, wall) + roof(x, y - h - 14, 12, 18, team[0], team[1]);
    return towers(0, -20) + box(0, 0, 38, h, wall)
      + `<circle cy="${-h - 12}" r="23" fill="${team[0]}"/><path d="M-21 ${-h - 4}a23 23 0 0 0 43-6 28 28 0 0 1-43 6z" fill="${team[1]}"/>
        <path d="M0 ${-h - 12}c0-5 7-5 7 1 0 8-14 8-14-2 0-13 22-13 22 3" stroke="#fff" stroke-opacity=".85" stroke-width="4" fill="none" stroke-linecap="round"/>`
      + towers(-34, 2) + towers(34, 2)
      + '<path d="M-24 8v-13q7-8 13 6v13z" fill="#4a2f1c"/><path d="M10 -2l8-4v9l-8 4z" fill="#ffe37a"/>'
      + (level >= 3 ? flag(0, -h - 34, '#ffd23f') : '');
  },
  mine(level) {
    const gold = [[-24, 8], [22, 10], [30, 2], [-32, 0], [4, 17]].slice(0, level)
      .map(([x, y]) => `<path d="M${x - 7} ${y}l3-8 8-2 5 6-3 7z" fill="#ffc928"/><path d="M${x - 4} ${y - 8}l8-2-3 5z" fill="#fff3b8"/>`).join('');
    return `<path d="M-38 6q2-34 20-40 12-16 28-4 22 8 28 44-36 22-76 0z" fill="#9a90a8"/><path d="M10-38q22 8 28 44-14 9-30 11 12-30 2-55z" fill="#776d87"/>
      <path d="M-16 13v-20q12-16 24 0v22q-14 2-24-2z" fill="#2b2140"/><path d="M-17 14v-22h26v24" stroke="#8a5a35" stroke-width="5" fill="none"/>${gold}`;
  },
  caserne(level, wall) {
    return box(0, 0, 30, 14 + level * 2, wall) + roof(0, -12 - level * 2, 35, 32, '#e4472f', '#b02c18')
      + `<path d="M-19 7v-12q5-6 10 4v13z" fill="#4a2f1c"/><g transform="translate(14 -2)"><circle r="8" fill="#ffd23f"/><path d="M-4-4l8 8M4-4l-8 8" stroke="#2b2140" stroke-width="2.500"/></g>`
      + flag(0, -42 - level * 2, '#2f7de1');
  },
  tour(level, wall) {
    const h = 38 + level * 5;
    return box(0, 0, 15, h, wall) + box(0, -h, 20, 8, wall)
      + `<path d="M-8 ${-h - 12}l8-26 8 26-8 8z" fill="#6ff0e0"/><path d="M0 ${-h - 38}l8 26-8 8z" fill="#2fb8ae"/><path d="M-9 ${-h / 2}l6 3v10l-6-3z" fill="#2b2140"/>`;
  },
  biblio(level, wall) {
    return box(0, 0, 29, 18 + level * 2, wall) + roof(0, -16 - level * 2, 34, 26, '#2f7de1', '#1c55a3')
      + '<path d="M-20 8v-13q5-6 10 4v14z" fill="#4a2f1c"/><path d="M6 -4q6-6 10-4 3-5 9-6v11q-6 1-9 5-4-1-10 4z" fill="#fff" stroke="#2b2140" stroke-width="1.500"/>';
  },
  hutte: (level, wall) => box(0, 0, 21, 12, wall) + roof(0, -10, 27, 28, '#7d8f4a', '#5d6c33') + '<path d="M-14 5v-9q4-4 8 3v10z" fill="#2b2140"/>',
};

const RUBBLE = '<path d="M-26 4l8-12 12 2 6-8 14 6 12 4-4 12-22 6z" fill="#8f879c"/><path d="M-10 6l6-9 10 4-3 8zM10 0l8-4 5 7-9 3z" fill="#6c6479"/><g fill="#fff" opacity=".55"><circle cx="-6" cy="-20" r="8"/><circle cx="6" cy="-32" r="6"/></g>';
const PLOT = '<path d="M-32 0L0-16 32 0 0 16z" fill="#c99a62" stroke="#fff" stroke-width="3" stroke-dasharray="6 5"/><path d="M0-9V9M-10 0h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>';
const slug = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-15 5q2-10 14-8 6 1 8-9 9 0 8 8-1 10-12 10z" fill="#7b7f8c"/><path d="M9-12l-2-6M13-11l3-5" stroke="#7b7f8c" stroke-width="2"/><circle cx="11" cy="-6" r="1.800" fill="#fff"/></g>`;

const tree = (x, y, land) => `<ellipse cx="${x}" cy="${y + 2}" rx="17" ry="6" fill="#000" opacity=".15"/><path d="M${x - 3} ${y}v-14h6v14z" fill="#7a4d2b"/><circle cx="${x}" cy="${y - 26}" r="18" fill="${land.leaf}"/><circle cx="${x - 5}" cy="${y - 31}" r="11" fill="${land.leaf2}"/>`;

export const spot = (col, row) => ({ x: 200 + (col - row) * 78, y: 214 + (col + row) * 48 });
export const BATTLE_VIEW = { x: 0, y: 122, w: 400, h: 330 };

const nameOf = (kind) => (kind === 'hutte' ? 'Hutte' : BUILDINGS.find((b) => b.id === kind).name);

/**
 * items : { kind, level, col, row, hp?, max? }. Le bouton data-i de chaque bâtiment donne sa position.
 */
export function drawWorld(items, { place = 0, battle = false, enemy = false, selected = -1, bubble = 0 } = {}) {
  const land = LAND[place] ?? LAND[0];
  const tiles = [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => {
    const { x, y } = spot(col, row);
    return poly([[x - 76, y], [x, y + 47], [x + 76, y], [x, y - 47]], (col + row) % 2 ? land.grass : land.light);
  })).join('');

  const drawn = items.map((item, i) => ({ ...item, i, ...spot(item.col, item.row) })).sort((a, b) => a.y - b.y).map((b) => {
    const level = Math.min(5, Math.max(0, Number(b.level) || 0));
    const wall = enemy ? SLIME : WALLS[Math.max(0, level - 1)];
    const team = enemy ? ['#7b5aa6', '#553a7c'] : ['#ef4e35', '#b52f1b'];
    const down = battle && b.hp <= 0;
    const art = down ? RUBBLE : level ? SPRITES[b.kind](level, wall, team) : PLOT;
    let extra = '';
    if (battle && !down) {
      const width = b.max * 9;
      extra = Array.from({ length: b.max }, (_, n) => `<rect x="${n * 9 - width / 2}" y="22" width="7.500" height="8" rx="2" fill="${n < b.hp ? '#5fe04a' : '#4a4259'}" stroke="#2b2140"/>`).join('');
    } else if (!battle && level) {
      extra = `<circle cy="25" r="11" fill="#2b2140"/><text y="30" text-anchor="middle" font-size="14" fill="#ffd84a">${level}</text>`;
    }
    if (b.kind === 'mine' && bubble > 0) {
      extra += '<g class="bubble"><circle cy="-60" r="18" fill="#fff"/><path d="M-6-45l6 9 6-9z" fill="#fff"/><circle cy="-60" r="12" fill="#ffc928" stroke="#d98a00" stroke-width="2"/></g>';
    }
    const ring = battle && b.i === selected && !down
      ? '<path d="M-46 0L0-24 46 0 0 24z" fill="#ffd84a" fill-opacity=".45" stroke="#ffd84a" stroke-width="4"/>' : '';
    const label = `${nameOf(b.kind)}${down ? ', détruit' : battle ? `, solidité ${Number(b.hp)}` : level ? `, niveau ${level}` : ', à construire'}`;
    return `<g transform="translate(${b.x} ${b.y})"><g class="building" data-i="${b.i}" ${down ? '' : 'role="button" tabindex="0"'} aria-label="${label}">
      ${ring}<ellipse cy="4" rx="${level && !down ? 44 : 34}" ry="20" fill="#000" opacity=".16"/><g class="art">${art}</g>${extra}</g></g>`;
  }).join('');

  const view = battle ? Object.values(BATTLE_VIEW).join(' ') : '0 0 400 620';
  const forest = [[20, 190], [62, 158], [108, 140], [292, 140], [338, 158], [382, 190], [14, 440], [56, 470], [104, 492], [300, 492], [346, 470], [388, 440], [30, 540], [366, 545], [90, 585], [210, 560], [310, 600], [30, 640], [180, 660], [370, 660], [60, 20], [170, -10], [330, 15]];
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  node.setAttribute('viewBox', view);
  node.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  node.innerHTML = `
    <path fill="${land.dark}" d="M-400-300h1200v1300H-400z"/>
    <path d="M-400 60q300-50 600 0t600-10v52q-300 40-600 2t-600 14z" fill="${land.water}"/><path d="M60 78h36M180 92h44M300 72h34" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>
    <path d="M200 162L442 311 200 460-42 311z" fill="#000" opacity=".12"/>${tiles}
    ${forest.map(([x, y]) => tree(x, y, land)).join('')}${drawn}${enemy ? slug(268, 336) + slug(150, 282) : ''}`;
  return node;
}

/** Un bâtiment seul, pour les fiches et les chantiers. */
export function drawBuilding(kind, level) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  node.setAttribute('viewBox', '-60 -100 120 130');
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = `<ellipse cy="4" rx="48" ry="20" fill="#000" opacity=".16"/>${SPRITES[kind](level, WALLS[level - 1], ['#ef4e35', '#b52f1b'])}`;
  return node;
}
