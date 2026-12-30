// Règles du jeu, sans aucune dépendance au réseau.

export const GOAL = 10;
export const MAX_PLAYERS = 4;
export const PENALTY_MS = 1500;
export const PLACES = 3; // potager, forêt, nuit des lucioles
export const LEVELS = ['facile', 'moyen', 'difficile'];

const int = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[int(0, list.length - 1)];

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = int(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const RANGES = {
  facile: { sum: [2, 20], table: [2, 5], factor: [1, 10] },
  moyen: { sum: [10, 99], table: [2, 10], factor: [2, 10] },
  difficile: { sum: [100, 999], table: [11, 25], factor: [2, 9] },
};

/** Crée un calcul : { text, answer, choices }. */
export function makeQuestion(level) {
  const range = RANGES[level] ?? RANGES.moyen;
  const operation = pick(['+', '−', '×']);
  let a;
  let b;
  let answer;
  if (operation === '×') {
    a = int(...range.table);
    b = int(...range.factor);
    answer = a * b;
  } else {
    a = int(...range.sum);
    b = int(...range.sum);
    if (operation === '−' && b > a) [a, b] = [b, a];
    answer = operation === '+' ? a + b : a - b;
  }

  // Fausses réponses plausibles : table voisine, retenue oubliée, petite erreur.
  const near = operation === '×'
    ? [answer + a, answer - a, answer + b, answer - b, answer + 1, answer - 1]
    : [answer + 10, answer - 10, answer + 1, answer - 1, answer + 2, answer - 2];
  const wrong = [...new Set(near)].filter((n) => n >= 0 && n !== answer);
  const choices = shuffle([answer, ...shuffle(wrong).slice(0, 3)]);
  return { text: `${a} ${operation} ${b}`, answer, choices };
}

export class Race {
  constructor(code) {
    this.code = code;
    this.state = 'lobby'; // lobby | race | done
    this.players = new Map();
    this.hostId = null;
    this.winnerId = null;
    this.place = 0;
  }

  add(id, name, level) {
    if (this.state !== 'lobby') throw new Error('La course a déjà commencé.');
    if (this.players.size >= MAX_PLAYERS) throw new Error('Cette partie est complète.');
    const cleanName = String(name ?? '').trim().slice(0, 12);
    if (!cleanName) throw new Error('Écris ton prénom pour jouer.');
    const used = new Set([...this.players.values()].map((p) => p.color));
    const color = [0, 1, 2, 3].find((c) => !used.has(c));
    this.players.set(id, {
      id,
      name: cleanName,
      level: LEVELS.includes(level) ? level : 'moyen',
      color,
      position: 0,
      missed: [],
      question: null,
      lockedUntil: 0,
    });
    this.hostId ??= id;
  }

  remove(id) {
    this.players.delete(id);
    if (this.hostId === id) this.hostId = this.players.keys().next().value ?? null;
  }

  start(id) {
    if (id !== this.hostId) throw new Error("Seul le créateur de la partie peut lancer la course.");
    if (this.state === 'race') throw new Error('La course a déjà commencé.');
    if (this.players.size < 2) throw new Error('Il faut au moins 2 joueurs.');
    if (this.state === 'done') this.place = (this.place + 1) % PLACES;
    this.state = 'race';
    this.winnerId = null;
    for (const player of this.players.values()) {
      Object.assign(player, { position: 0, missed: [], lockedUntil: 0 });
      player.question = makeQuestion(player.level);
    }
  }

  /** Renvoie null si la réponse est ignorée (trop tôt, course finie…). */
  answer(id, choice, now = Date.now()) {
    const player = this.players.get(id);
    if (this.state !== 'race' || !player || now < player.lockedUntil) return null;
    const { text, answer } = player.question;
    const correct = choice === answer;
    if (correct) {
      player.position += 1;
      if (player.position >= GOAL) {
        this.state = 'done';
        this.winnerId = id;
      }
    } else {
      player.missed.push(`${text} = ${answer}`);
      player.lockedUntil = now + PENALTY_MS;
    }
    player.question = this.state === 'race' ? makeQuestion(player.level) : null;
    return { correct, answer };
  }

  /** Calcul en cours, sans la bonne réponse. */
  questionFor(id) {
    const question = this.players.get(id)?.question;
    return question ? { text: question.text, choices: question.choices } : null;
  }

  /** État visible par tous les joueurs. */
  view() {
    return {
      code: this.code,
      state: this.state,
      place: this.place,
      goal: GOAL,
      hostId: this.hostId,
      winnerId: this.winnerId,
      players: [...this.players.values()].map(({ id, name, level, color, position, missed }) => ({
        id, name, level, color, position, missed,
      })),
    };
  }
}
