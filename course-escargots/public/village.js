// Bâtiments du village et forts ennemis. Partagé entre la page, le serveur et les tests.

export const MAX_LEVEL = 5;

// col et row placent le bâtiment sur un damier de 3 sur 3 vu en biais.
export const BUILDINGS = [
  {
    id: 'chateau', name: 'Château', col: 1, row: 1, costs: [0, 60, 140, 260, 420],
    effect: (l) => `Les autres bâtiments peuvent monter jusqu'au niveau ${l}.`,
  },
  {
    id: 'mine', name: "Mine d'or", col: 0, row: 2, costs: [20, 50, 100, 180, 300],
    effect: (l) => `Produit ${l * 6} pièces par heure et en garde ${l * 24}.`,
  },
  {
    id: 'caserne', name: 'Caserne', col: 2, row: 0, costs: [25, 60, 120, 200, 320],
    effect: (l) => `Contre les forts, 3 bonnes réponses de suite font un super coup de ${l + 1}.`,
  },
  {
    id: 'tour', name: 'Tour de garde', col: 0, row: 0, costs: [25, 60, 120, 200, 320],
    effect: (l) => `Contre les forts, ${l > 1 ? `${l} boucliers protègent` : '1 bouclier protège'} tes troupes des erreurs.`,
  },
  {
    id: 'biblio', name: 'Bibliothèque', col: 2, row: 2, costs: [20, 50, 100, 180, 300],
    effect: (l) => `Donne ${l * 10} % d'expérience en plus.`,
  },
];
const byId = (id) => BUILDINGS.find((b) => b.id === id);

/** Garde uniquement des niveaux valides, quoi que le navigateur envoie. */
export function cleanVillage(village) {
  return Object.fromEntries(BUILDINGS.map(({ id }) => {
    const level = Math.trunc(Number(village?.[id])) || 0;
    return [id, Math.min(MAX_LEVEL, Math.max(id === 'chateau' ? 1 : 0, level))];
  }));
}

export function upgradeOf(profile, id) {
  const next = profile.village[id] + 1;
  if (next > MAX_LEVEL) return { next: null, price: 0, blocked: 'Niveau maximum atteint !' };
  const price = byId(id).costs[next - 1];
  let blocked = null;
  if (id !== 'chateau' && next > profile.village.chateau) blocked = `Il faut d'abord un château de niveau ${next}.`;
  else if (profile.coins < price) blocked = `Il te manque ${price - profile.coins} pièces.`;
  return { next, price, blocked };
}

/** Nombre de calculs à réussir pour finir un chantier. */
export const workFor = (level) => 2 + level;

export function mineGold(profile, now = Date.now()) {
  const level = profile.village.mine;
  if (!level) return 0;
  const hours = Math.max(0, now - profile.mineAt) / 3600000;
  return Math.min(level * 24, Math.floor(hours * level * 6));
}

export function collectMine(profile, now = Date.now()) {
  const gold = mineGold(profile, now);
  profile.coins += gold;
  profile.mineAt = now;
  return gold;
}

export function build(profile, id, now = Date.now()) {
  const { next, price, blocked } = upgradeOf(profile, id);
  if (blocked) return false;
  if (id === 'mine') collectMine(profile, now); // l'or déjà produit n'est pas perdu
  profile.coins -= price;
  profile.village[id] = next;
  return true;
}

// --- Champs de bataille : listes de { kind, level, col, row, hp, max } ---

const target = (kind, level, col, row, hp) => ({ kind, level, col, row, hp, max: hp });

export const FORTS = [
  'Le Camp de Boue', 'La Butte aux Orties', 'Le Fort des Limaces', 'Le Pont Gluant', 'La Vieille Souche',
  'Le Marais Gris', 'Les Tours Jumelles', 'Le Rocher Noir', 'La Citadelle Visqueuse', 'Le Palais de Limax',
];

export function fortField(n) {
  const level = Math.min(MAX_LEVEL, 1 + Math.floor(n / 2));
  const field = [
    target('tour', level, 0, 0, 2),
    target('hutte', level, 1, 2, 1),
    target('mine', level, 0, 2, 1),
  ];
  if (n >= 3) field.push(target('caserne', level, 2, 0, 2));
  if (n >= 5) field.push(target('tour', level, 2, 2, 2));
  if (n >= 7) field.push(target('hutte', level, 0, 1, 1));
  if (n >= 9) field.push(target('hutte', level, 1, 0, 2));
  field.push(target('chateau', level, 1, 1, 2 + Math.ceil(n / 3)));
  return field;
}

/** Le village d'un joueur : même solidité pour tous, pour que les batailles restent justes. */
export function villageField(village) {
  const field = BUILDINGS.map((b) => target(b.id, Math.max(1, village[b.id]), b.col, b.row, b.id === 'chateau' ? 4 : 2));
  return [...field.slice(1), field[0]];
}

export function destroyed(field) {
  const max = field.reduce((sum, b) => sum + b.max, 0);
  const hp = field.reduce((sum, b) => sum + b.hp, 0);
  return Math.floor(((max - hp) / max) * 100);
}
export const starsFor = (percent) => (percent >= 100 ? 3 : percent >= 70 ? 2 : percent >= 40 ? 1 : 0);
