// Règles du jeu, sans aucune dépendance au réseau.
import { CHARACTERS, HATS, SKILLS } from '../public/progress.js';

export const GOAL = 10;
export const MAX_PLAYERS = 4;
export const PENALTY_MS = 2500; // le temps de lire l'astuce
export const REVIEW_AFTER = 3; // un calcul raté revient après 3 autres réponses
export const PLACES = 3; // potager, forêt, nuit des lucioles
export const LEVELS = ['facile', 'moyen', 'difficile'];

const int = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[int(0, list.length - 1)];
const known = (list, id) => list.some((item) => item.id === id);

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

/** Découpe un nombre : 238 donne [200, 30, 8]. */
const parts = (n) => [Math.floor(n / 100) * 100, Math.floor((n % 100) / 10) * 10, n % 10].filter(Boolean);

/** Enchaîne les étapes : « 47 + 30 = 77, puis 77 + 8 = 85 ». */
function chain(start, sign, steps) {
  let total = start;
  return steps.map((step) => {
    const from = total;
    total = sign === '+' ? total + step : total - step;
    return `${from} ${sign} ${step} = ${total}`;
  }).join(', puis ');
}

/** Explique une façon simple de trouver le résultat, qui termine toujours l'astuce. */
export function explain(a, operation, b) {
  if (operation === '×') {
    const result = a * b;
    if (a > 10) {
      const tens = Math.floor(a / 10) * 10;
      const units = a % 10;
      if (!units) return `${a / 10} × ${b} = ${(a / 10) * b}, donc ${a} × ${b} = ${result}`;
      return `${tens} × ${b} = ${tens * b} et ${units} × ${b} = ${units * b}. En tout : ${tens * b} + ${units * b} = ${result}`;
    }
    const other = (n) => (a === n ? b : a);
    const has = (n) => a === n || b === n;
    if (has(1)) return `Une seule fois ${other(1)}, c'est ${result}`;
    if (has(10)) return `${other(10)} fois une dizaine, c'est ${result}`;
    if (has(2)) return `C'est le double de ${other(2)} : ${other(2)} + ${other(2)} = ${result}`;
    if (has(9)) return `${other(9)} × 10 = ${other(9) * 10}, puis on enlève ${other(9)} : ${other(9) * 10} − ${other(9)} = ${result}`;
    if (has(5)) return `${other(5)} × 10 = ${other(5) * 10}, et la moitié, c'est ${result}`;
    return `${a} × ${b - 1} = ${a * (b - 1)}, puis on ajoute ${a} : ${a * (b - 1)} + ${a} = ${result}`;
  }
  // Petits nombres : on passe par la dizaine.
  const toTen = operation === '+' ? (10 - (a % 10)) % 10 : a % 10;
  if (b < 10 && toTen && toTen < b) return chain(a, operation, [toTen, b - toTen]);
  return chain(a, operation, parts(b));
}

const withChoices = (question) => ({
  ...question,
  choices: shuffle([question.answer, ...shuffle([...question.wrong]).slice(0, 3)]),
});

/** Crée un calcul. `focus` limite à une compétence du carnet (« t7 », « plus »…). */
export function makeQuestion(level, focus = null) {
  const range = RANGES[level] ?? RANGES.moyen;
  const operation = { plus: '+', moins: '−' }[focus] ?? (focus ? '×' : pick(['+', '−', '×']));
  let a;
  let b;
  let answer;
  let skill;
  if (operation === '×') {
    if (focus === 'grand') [a, b] = [int(11, 25), int(2, 9)];
    else if (focus) [a, b] = [Number(focus.slice(1)), int(2, 10)];
    else [a, b] = [int(...range.table), int(...range.factor)];
    answer = a * b;
    skill = a > 10 ? 'grand' : `t${a}`;
  } else {
    a = int(...range.sum);
    b = int(...range.sum);
    if (operation === '−' && b > a) [a, b] = [b, a];
    answer = operation === '+' ? a + b : a - b;
    skill = operation === '+' ? 'plus' : 'moins';
  }

  // Fausses réponses plausibles : table voisine, retenue oubliée, petite erreur.
  const near = operation === '×'
    ? [answer + a, answer - a, answer + b, answer - b, answer + 1, answer - 1]
    : [answer + 10, answer - 10, answer + 1, answer - 1, answer + 2, answer - 2];
  const wrong = [...new Set(near)].filter((n) => n >= 0 && n !== answer);
  return withChoices({ text: `${a} ${operation} ${b}`, answer, skill, tip: explain(a, operation, b), wrong });
}

export class Race {
  constructor(code, { solo = false, focus = null } = {}) {
    this.code = code;
    this.solo = Boolean(solo);
    this.focus = this.solo && known(SKILLS, focus) ? focus : null;
    this.state = 'lobby'; // lobby | race | done
    this.players = new Map();
    this.hostId = null;
    this.winnerId = null;
    this.place = 0;
  }

  add(id, { name, level, character, hat } = {}) {
    if (this.state !== 'lobby') throw new Error('La course a déjà commencé.');
    if (this.players.size >= (this.solo ? 1 : MAX_PLAYERS)) throw new Error('Cette partie est complète.');
    const cleanName = String(name ?? '').trim().slice(0, 12);
    if (!cleanName) throw new Error('Écris ton prénom pour jouer.');
    const used = new Set([...this.players.values()].map((p) => p.color));
    this.players.set(id, {
      id,
      name: cleanName,
      level: LEVELS.includes(level) ? level : 'moyen',
      character: known(CHARACTERS, character) ? character : 'escargot',
      hat: known(HATS, hat) ? hat : null,
      color: [0, 1, 2, 3].find((c) => !used.has(c)),
    });
    this.#reset(this.players.get(id));
    this.hostId ??= id;
  }

  #reset(player) {
    Object.assign(player, {
      position: 0, answered: 0, streak: 0, bestStreak: 0, bonus: 0,
      missed: [], review: [], question: null, lockedUntil: 0,
    });
  }

  remove(id) {
    this.players.delete(id);
    if (this.hostId === id) this.hostId = this.players.keys().next().value ?? null;
  }

  start(id) {
    if (id !== this.hostId) throw new Error('Seul le créateur de la partie peut lancer la course.');
    if (this.state === 'race') throw new Error('La course a déjà commencé.');
    if (!this.solo && this.players.size < 2) throw new Error('Il faut au moins 2 joueurs.');
    if (this.state === 'done') this.place = (this.place + 1) % PLACES;
    this.state = 'race';
    this.winnerId = null;
    for (const player of this.players.values()) {
      this.#reset(player);
      player.question = makeQuestion(player.level, this.focus);
    }
  }

  #next(player) {
    if (player.review[0]?.due <= player.answered) {
      return { ...withChoices(player.review.shift().question), review: true };
    }
    return makeQuestion(player.level, this.focus);
  }

  /** Renvoie null si la réponse est ignorée (trop tôt, course finie…). */
  answer(id, choice, now = Date.now()) {
    const player = this.players.get(id);
    if (this.state !== 'race' || !player || now < player.lockedUntil) return null;
    const { question } = player;
    const correct = choice === question.answer;
    const missed = player.missed.find((m) => m.text === question.text);
    player.answered += 1;
    if (correct) {
      player.position += 1;
      player.streak += 1;
      player.bestStreak = Math.max(player.bestStreak, player.streak);
      if (player.streak % 5 === 0) player.bonus += 3;
      if (missed) missed.fixed = true;
      if (player.position >= GOAL) {
        this.state = 'done';
        this.winnerId = id;
      }
    } else {
      player.streak = 0;
      player.lockedUntil = now + PENALTY_MS;
      if (missed) missed.fixed = false;
      else player.missed.push({ text: question.text, answer: question.answer, fixed: false });
      player.review.push({ question, due: player.answered + REVIEW_AFTER });
    }
    player.question = this.state === 'race' ? this.#next(player) : null;
    return { correct, answer: question.answer, skill: question.skill, tip: question.tip };
  }

  /** Calcul en cours, sans la bonne réponse. */
  questionFor(id) {
    const question = this.players.get(id)?.question;
    return question
      ? { text: question.text, choices: question.choices, review: Boolean(question.review) }
      : null;
  }

  /** État visible par tous les joueurs. */
  view() {
    return {
      code: this.code,
      solo: this.solo,
      state: this.state,
      place: this.place,
      goal: GOAL,
      hostId: this.hostId,
      winnerId: this.winnerId,
      players: [...this.players.values()].map((p) => {
        const won = p.id === this.winnerId;
        return {
          id: p.id, name: p.name, level: p.level, character: p.character, hat: p.hat, color: p.color,
          position: p.position, streak: p.streak, bestStreak: p.bestStreak, missed: p.missed,
          reward: { coins: p.position + p.bonus + (won ? 5 : 0), xp: p.position * 10 + (won ? 30 : 0) },
        };
      }),
    };
  }
}
