// Progression du joueur : niveaux, récompenses, carnet. Aucun accès à la page ici,
// pour que le serveur et les tests puissent importer ce fichier.

export const CHARACTERS = [
  { id: 'escargot', name: 'Spirale', kind: "l'escargot", level: 1 },
  { id: 'grenouille', name: 'Bavou', kind: 'la grenouille', level: 1 },
  { id: 'chat', name: 'Caramel', kind: 'le chat', level: 2 },
  { id: 'renard', name: 'Zigzag', kind: 'le renard', level: 3 },
  { id: 'lapin', name: 'Pompon', kind: 'le lapin', level: 5 },
  { id: 'dragon', name: 'Braise', kind: 'le dragon', level: 7 },
  { id: 'licorne', name: 'Astra', kind: 'la licorne', level: 10 },
];

export const HATS = [
  { id: 'fleur', name: 'Fleur', price: 20 },
  { id: 'fete', name: 'Chapeau de fête', price: 40 },
  { id: 'sorcier', name: 'Chapeau de magicien', price: 80 },
  { id: 'pirate', name: 'Chapeau de pirate', price: 120 },
  { id: 'couronne', name: 'Couronne', price: 200 },
];

export const SKILLS = [
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ id: `t${n}`, name: `Table de ${n}` })),
  { id: 'plus', name: 'Additions' },
  { id: 'moins', name: 'Soustractions' },
  { id: 'grand', name: 'Grandes multiplications' },
];

export const BADGES = [
  { id: 'course', name: 'En piste !', goal: 'Terminer une course', test: (p) => p.races >= 1 },
  { id: 'victoire', name: 'Champion', goal: 'Gagner contre un autre joueur', test: (p) => p.wins >= 1 },
  { id: 'parfait', name: 'Série en or', goal: '10 bonnes réponses de suite', test: (p) => p.bestStreak >= 10 },
  { id: 'voyage', name: 'Grand voyageur', goal: 'Courir dans les 3 lieux', test: (p) => p.places.length >= 3 },
  { id: 'table', name: 'Maître des tables', goal: '3 étoiles à une table', test: (p) => SKILLS.some(({ id }) => id[0] === 't' && stars(p.skills[id]) === 3) },
  { id: 'cent', name: 'Cent calculs', goal: '100 bonnes réponses', test: (p) => p.correct >= 100 },
];

export const LEVEL_GIFT = 10;
export const BADGE_GIFT = 15;

export function newProfile(name = '') {
  return {
    name, difficulty: 'moyen', character: 'escargot', hat: null, hats: [],
    xp: 0, coins: 0, correct: 0, races: 0, wins: 0, bestStreak: 0,
    places: [], skills: {}, badges: [],
  };
}

/** Il faut 100 points pour le niveau 2, puis 50 de plus à chaque niveau. */
export function levelOf(xp) {
  let level = 1;
  let need = 100;
  let into = xp;
  while (into >= need) {
    into -= need;
    level += 1;
    need += 50;
  }
  return { level, into, need };
}

/** Une à trois étoiles, selon les 10 dernières réponses ("1" juste, "0" fausse). */
export function stars(history = '') {
  const good = [...history].filter((c) => c === '1').length;
  return good >= 9 ? 3 : good >= 6 ? 2 : good >= 3 ? 1 : 0;
}

export function record(profile, skill, correct) {
  profile.skills[skill] = ((profile.skills[skill] ?? '') + (correct ? '1' : '0')).slice(-10);
}

/** Ce qui a le plus besoin d'entraînement : au moins une erreur récente. */
export function toPractice(profile) {
  const errors = ({ id }) => [...(profile.skills[id] ?? '')].filter((c) => c === '0').length;
  const [worst] = [...SKILLS].sort((a, b) => errors(b) - errors(a));
  return errors(worst) ? worst : null;
}

/** Ajoute les gains d'une course et renvoie ce qu'il faut fêter. */
export function applyRace(profile, { player, won, solo, place }) {
  const before = levelOf(profile.xp).level;
  profile.xp += player.reward.xp;
  profile.correct += player.position;
  profile.races += 1;
  if (won && !solo) profile.wins += 1;
  profile.bestStreak = Math.max(profile.bestStreak, player.bestStreak);
  if (!profile.places.includes(place)) profile.places.push(place);

  const after = levelOf(profile.xp).level;
  const characters = CHARACTERS.filter((c) => c.level > before && c.level <= after);
  const badges = BADGES.filter((b) => !profile.badges.includes(b.id) && b.test(profile));
  profile.badges.push(...badges.map((b) => b.id));
  const gift = (after - before) * LEVEL_GIFT + badges.length * BADGE_GIFT;
  profile.coins += player.reward.coins + gift;
  return { level: after, levelUp: after > before, characters, badges, gift };
}

export function buyHat(profile, id) {
  const hat = HATS.find((h) => h.id === id);
  if (!hat || profile.hats.includes(id) || profile.coins < hat.price) return false;
  profile.coins -= hat.price;
  profile.hats.push(id);
  profile.hat = id;
  return true;
}
