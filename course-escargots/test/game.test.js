import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  Battle, PENALTY_MS, PLACES, REVIEW_AFTER, TROOPS,
} from '../src/game.js';

const good = (battle, id, target, now) => battle.answer(id, { choice: battle.players.get(id).question.answer, target }, now);
const bad = (battle, id, now) => battle.answer(id, { choice: -1 }, now);

function duel() {
  const battle = new Battle('TEST');
  battle.add('a', { name: 'Lina', character: 'chat', hat: 'fleur', village: { chateau: 3, caserne: 5 } });
  battle.add('b', { name: 'Sam', level: 'facile', character: '<b>', hat: 'zzz', village: 'zzz' });
  battle.start('a');
  return battle;
}
function assault(village = {}, fort = 1) {
  const battle = new Battle('SOLO', { solo: true, fort });
  battle.add('a', { name: 'Lina', village });
  battle.start('a');
  return battle;
}

test('chacun attaque le village du joueur suivant, et le premier à tout détruire gagne', () => {
  const battle = duel();
  const [a, b] = battle.view().players;
  assert.deepEqual([a.against, b.against], ['Sam', 'Lina']);
  assert.equal(b.field.find((t) => t.kind === 'chateau').level, 3);
  assert.deepEqual([a.character, a.hat, b.character, b.hat], ['chat', 'fleur', 'escargot', null]);
  let answers = 0;
  while (battle.state === 'battle') { good(battle, 'b'); answers += 1; }
  assert.equal(answers, 9); // 12 points de solidité, avec un super coup toutes les 3 réponses
  assert.equal(battle.winnerId, 'b');
  assert.equal(battle.answer('a', { choice: 1 }), null);
  const [loser, winner] = battle.view().players;
  assert.equal(winner.stars, 3);
  assert.deepEqual(winner.reward, { coins: 9 * 2 + 15 + 10, xp: 90 + 30 + 20 });
  assert.deepEqual(loser.reward, { coins: 0, xp: 0 });
});

test('la caserne ne donne pas d’avantage dans une bataille à plusieurs', () => {
  const battle = duel();
  assert.deepEqual([1, 2, 3].map(() => good(battle, 'a').damage), [1, 1, 2]);
  const solo = assault({ chateau: 3, caserne: 3 });
  assert.deepEqual([1, 2, 3].map(() => good(solo, 'a').damage), [1, 1, 4]);
});

test('on frappe la cible choisie, et le surplus touche la suivante', () => {
  const battle = assault({ chateau: 2, caserne: 2 }, 3);
  const { field } = battle.players.get('a');
  const last = field.length - 1;
  assert.equal(good(battle, 'a', last).hit, last);
  assert.equal(field[last].hp, field[last].max - 1);
  assert.equal(good(battle, 'a', 1).hit, 1); // hutte, 1 point
  assert.equal(field[1].hp, 0);
  const before = field.reduce((sum, t) => sum + t.hp, 0);
  const result = good(battle, 'a', 1); // déjà détruite : la première debout est visée
  assert.equal(result.hit, 0);
  assert.equal(before - field.reduce((sum, t) => sum + t.hp, 0), 3);
  assert.equal(good(battle, 'a', '__proto__').correct, true);
});

test('les erreurs coûtent un bouclier, puis une troupe, tant que la tour est debout', () => {
  const battle = assault({ chateau: 1, tour: 1 });
  const lost = [];
  let now = 0;
  while (battle.state === 'battle') { now += PENALTY_MS; lost.push(bad(battle, 'a', now).lost); }
  assert.deepEqual(lost, ['bouclier', ...Array(TROOPS).fill('troupe')]);
  assert.equal(battle.winnerId, null);

  const safe = assault();
  good(safe, 'a', 0);
  good(safe, 'a', 0); // tour détruite
  assert.equal(bad(safe, 'a').lost, null);
  assert.equal(safe.players.get('a').troops, TROOPS);
});

test('une erreur bloque un instant, puis le calcul revient et peut être corrigé', () => {
  const battle = duel();
  const player = battle.players.get('a');
  const { text } = player.question;
  assert.equal(bad(battle, 'a', 1000).correct, false);
  const later = 1000 + PENALTY_MS;
  assert.equal(good(battle, 'a', 0, later - 1), null);
  for (let i = 0; i < REVIEW_AFTER; i++) {
    assert.equal(battle.questionFor('a').review, false);
    good(battle, 'a', 0, later);
  }
  assert.equal(player.question.text, text);
  assert.equal(battle.questionFor('a').review, true);
  good(battle, 'a', 0, later);
  assert.equal(player.missed.find((m) => m.text === text).fixed, true);
});

test('chaque nouvelle bataille à plusieurs change de lieu', () => {
  const battle = duel();
  const places = [battle.view().place];
  for (let i = 0; i < PLACES; i++) {
    battle.state = 'done';
    battle.start('a');
    places.push(battle.view().place);
  }
  assert.deepEqual(places, [0, 1, 2, 0]);
});

test('règles des salons', () => {
  const battle = new Battle('TEST');
  assert.throws(() => battle.add('a', { name: '   ' }), /prénom/);
  battle.add('a', { name: 'A' });
  assert.throws(() => battle.start('a'), /2 joueurs/);
  for (const id of ['b', 'c', 'd']) battle.add(id, { name: id });
  assert.throws(() => battle.add('e', { name: 'E' }), /complète/);
  assert.throws(() => battle.start('b'), /créateur/);
  battle.remove('a');
  assert.equal(battle.hostId, 'b');
});

test('seul, personne ne peut entrer et l’entraînement cible une compétence', () => {
  const battle = new Battle('SOLO', { solo: true, focus: 't7', fort: 99 });
  battle.add('a', { name: 'A' });
  assert.throws(() => battle.add('b', { name: 'B' }), /complète/);
  battle.start('a');
  assert.equal(battle.fort, 10);
  assert.match(battle.questionFor('a').text, /^7 ×/);
});
