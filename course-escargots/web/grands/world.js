// Affiche une carte et ses bâtiments, à partir des fichiers du dossier « dessins ».

const NS = 'http://www.w3.org/2000/svg';
export const BATTLE_VIEW = { x: 0, y: 122, w: 400, h: 330 };

/** Centre d'une case du damier. */
export const spot = (col, row) => ({ x: 200 + (col - row) * 78, y: 214 + (col + row) * 48 });

function shape(tag, attributes, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

export function buildingFile(kind, level, enemy = false) {
  return `dessins/batiments/${enemy ? `ennemi-${kind}` : `${kind}-${level}`}.svg`;
}

function build(host, items, { place, battle, enemy }) {
  const view = battle ? Object.values(BATTLE_VIEW).join(' ') : '0 0 400 620';
  const map = shape('svg', { viewBox: view, preserveAspectRatio: 'xMidYMid meet' },
    shape('image', { href: `dessins/cartes/carte-${place}.svg`, x: -100, y: -150, width: 600, height: 920 }));
  const order = items.map((item, i) => ({ i, ...spot(item.col, item.row) })).sort((a, b) => a.y - b.y);
  for (const { i, x, y } of order) {
    const ring = shape('path', { class: 'ring', d: 'M-48 4L0-21 48 4 0 29z' });
    const art = shape('image', { class: 'art', x: -60, y: -112, width: 120, height: 146 });
    // Zone à toucher, plus petite que l'image pour ne pas gêner les voisins.
    const touch = shape('path', { class: 'touch', d: 'M-42 0L0 26 42 0V-48H-42z' });
    const group = shape('g', { class: 'building', 'data-i': i }, ring, art, touch, shape('g', { class: 'extra' }));
    map.append(shape('g', { transform: `translate(${x} ${y})` }, group));
  }
  if (enemy) {
    for (const [x, y] of [[268, 336], [150, 282]]) {
      map.append(shape('image', { href: 'dessins/batiments/limace.svg', x: x - 20, y: y - 20, width: 42, height: 32 }));
    }
  }
  host.replaceChildren(map);
}

/** items : { kind, name, level, col, row, hp?, max? }. Ne redessine que ce qui a changé. */
export function drawWorld(host, items, options = {}) {
  const { place = 0, battle = false, enemy = false, selected = -1, gold = 0 } = options;
  const key = JSON.stringify([place, battle, enemy, items.map(({ kind, col, row }) => [kind, col, row])]);
  if (host.dataset.key !== key) {
    host.dataset.key = key;
    build(host, items, { place, battle, enemy });
  }
  items.forEach((item, i) => {
    const group = host.querySelector(`[data-i="${i}"]`);
    const down = battle && item.hp === 0;
    const file = down ? 'dessins/batiments/ruines.svg'
      : item.level ? buildingFile(item.kind, item.level, enemy) : 'dessins/batiments/terrain.svg';
    const art = group.querySelector('.art');
    if (art.getAttribute('href') !== file) art.setAttribute('href', file);
    group.querySelector('.ring').toggleAttribute('data-on', battle && !down && i === selected);

    const state = down ? 'détruit' : battle ? `solidité ${item.hp}` : item.level ? `niveau ${item.level}` : 'à construire';
    group.setAttribute('aria-label', `${item.name}, ${state}`);
    if (down) {
      group.removeAttribute('role');
      group.removeAttribute('tabindex');
    } else {
      group.setAttribute('role', 'button');
      group.setAttribute('tabindex', '0');
    }

    const extra = [];
    if (battle && !down) {
      for (let n = 0; n < item.max; n++) {
        extra.push(shape('rect', {
          x: n * 10 - item.max * 5 + 0.5, y: 22, width: 9, height: 9, rx: 2.5, class: n < item.hp ? 'hp' : 'hp lost',
        }));
      }
    } else if (!battle && item.level) {
      const text = shape('text', { y: 31, 'text-anchor': 'middle' }, String(item.level));
      extra.push(shape('circle', { cy: 26, r: 11.5, class: 'level' }), text);
    }
    if (item.kind === 'mine' && gold > 0) {
      extra.push(shape('g', { class: 'bubble' },
        shape('path', { d: 'M-6-46l6 10 6-10z', fill: '#fff' }),
        shape('circle', { cy: -62, r: 19, fill: '#fff' }),
        shape('image', { href: 'dessins/icones/piece.svg', x: -14, y: -76, width: 28, height: 28 })));
    }
    group.querySelector('.extra').replaceChildren(...extra);
  });
}
