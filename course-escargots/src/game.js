// Règles des batailles, sans aucune dépendance au réseau.
import { CHARACTERS, HATS, SKILLS } from '../public/progress.js';
import { makeQuestion, withChoices } from '../public/questions.js';
import {
  cleanVillage, destroyed, fortField, FORTS, starsFor, villageField,
} from '../public/village.js';

export const MAX_PLAYERS = 4;
export const PENALTY_MS = 2500; // le temps de lire l'astuce
export const REVIEW_AFTER = 3; // un calcul raté revient après 3 autres réponses
export const SUPER_EVERY = 3; // série qui déclenche un super coup
export const TROOPS = 4;
export const PLACES = 3; // prairie, automne, nuit
export const LEVELS = ['facile', 'moyen', 'difficile'];

const known = (list, id) => list.some((item) => item.id === id);

/**
 * Seul (`solo`), on attaque un fort et chaque erreur peut coûter une troupe.
 * À plusieurs, chacun attaque le village du joueur suivant ; le premier à tout détruire gagne.
 */
export class Battle {
  constructor(code, { solo = false, focus = null, fort = 1 } = {}) {
    this.code = code;
    this.solo = Boolean(solo);
    this.focus = this.solo && known(SKILLS, focus) ? focus : null;
    this.fort = this.solo ? Math.min(FORTS.length, Math.max(1, Math.trunc(Number(fort)) || 1)) : null;
    this.state = 'lobby'; // lobby | battle | done
    this.players = new Map();
    this.hostId = null;
    this.winnerId = null;
    this.place = this.solo ? (this.fort - 1) % PLACES : 0;
  }

  add(id, { name, level, character, hat, village } = {}) {
    if (this.state !== 'lobby') throw new Error('La bataille a déjà commencé.');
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
      village: cleanVillage(village),
      color: [0, 1, 2, 3].find((c) => !used.has(c)),
    });
    this.#reset(this.players.get(id), [], '');
    this.hostId ??= id;
  }

  #reset(player, field, against) {
    Object.assign(player, {
      field, against, correct: 0, answered: 0, streak: 0, bestStreak: 0,
      troops: TROOPS, shields: this.solo ? player.village.tour : 0,
      missed: [], review: [], question: null, lockedUntil: 0,
    });
  }

  remove(id) {
    this.players.delete(id);
    if (this.hostId === id) this.hostId = this.players.keys().next().value ?? null;
  }

  start(id) {
    if (id !== this.hostId) throw new Error('Seul le créateur de la partie peut lancer la bataille.');
    if (this.state === 'battle') throw new Error('La bataille a déjà commencé.');
    if (!this.solo && this.players.size < 2) throw new Error('Il faut au moins 2 joueurs.');
    if (this.state === 'done' && !this.solo) this.place = (this.place + 1) % PLACES;
    this.state = 'battle';
    this.winnerId = null;
    const players = [...this.players.values()];
    players.forEach((player, i) => {
      const rival = players[(i + 1) % players.length];
      if (this.solo) this.#reset(player, fortField(this.fort), FORTS[this.fort - 1]);
      else this.#reset(player, villageField(rival.village), rival.name);
      player.question = makeQuestion(player.level, this.focus);
    });
  }

  #next(player) {
    if (player.review[0]?.due <= player.answered) {
      return { ...withChoices(player.review.shift().question), review: true };
    }
    return makeQuestion(player.level, this.focus);
  }

  /** Frappe la cible choisie ; ce qui dépasse touche les bâtiments suivants. */
  #strike(player, target, damage) {
    const { field } = player;
    const first = field[target]?.hp > 0 ? target : field.findIndex((b) => b.hp > 0);
    let left = damage;
    for (const building of [field[first], ...field]) {
      const hit = Math.min(left, building.hp);
      building.hp -= hit;
      left -= hit;
    }
    return first;
  }

  /** Renvoie null si la réponse est ignorée (trop tôt, bataille finie…). */
  answer(id, { choice, target } = {}, now = Date.now()) {
    const player = this.players.get(id);
    if (this.state !== 'battle' || !player || now < player.lockedUntil) return null;
    const { question } = player;
    const correct = choice === question.answer;
    const missed = player.missed.find((m) => m.text === question.text);
    const result = { correct, answer: question.answer, skill: question.skill, tip: question.tip };
    player.answered += 1;
    if (correct) {
      player.correct += 1;
      player.streak += 1;
      player.bestStreak = Math.max(player.bestStreak, player.streak);
      if (missed) missed.fixed = true;
      // À plusieurs, le super coup est le même pour tous.
      const bonus = player.streak % SUPER_EVERY === 0 ? (this.solo ? player.village.caserne : 1) : 0;
      result.damage = 1 + bonus;
      result.hit = this.#strike(player, target, result.damage);
      if (destroyed(player.field) === 100) {
        this.state = 'done';
        this.winnerId = id;
      }
    } else {
      player.streak = 0;
      player.lockedUntil = now + PENALTY_MS;
      if (missed) missed.fixed = false;
      else player.missed.push({ text: question.text, answer: question.answer, fixed: false });
      player.review.push({ question, due: player.answered + REVIEW_AFTER });
      result.lost = this.#lose(player);
      if (player.troops === 0) this.state = 'done';
    }
    player.question = this.state === 'battle' ? this.#next(player) : null;
    return result;
  }

  /** Une erreur coûte un bouclier, sinon une troupe tant qu'une tour ennemie est debout. */
  #lose(player) {
    if (!this.solo) return null;
    if (!player.field.some((b) => b.kind === 'tour' && b.hp > 0)) return null;
    if (player.shields > 0) {
      player.shields -= 1;
      return 'bouclier';
    }
    player.troops -= 1;
    return 'troupe';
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
      fort: this.fort,
      state: this.state,
      place: this.place,
      hostId: this.hostId,
      winnerId: this.winnerId,
      players: [...this.players.values()].map((p) => {
        const percent = p.field.length ? destroyed(p.field) : 0;
        const stars = starsFor(percent);
        const won = !this.solo && p.id === this.winnerId;
        return {
          id: p.id, name: p.name, level: p.level, character: p.character, hat: p.hat, color: p.color,
          field: p.field, against: p.against, percent, stars, troops: p.troops, shields: p.shields,
          correct: p.correct, streak: p.streak, bestStreak: p.bestStreak, missed: p.missed,
          reward: {
            coins: p.correct * 2 + stars * 5 + (won ? 10 : 0),
            xp: p.correct * 10 + stars * 10 + (won ? 20 : 0),
          },
        };
      }),
    };
  }
}
