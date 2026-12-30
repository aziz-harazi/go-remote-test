import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SKILLS } from '../public/progress.js';
import {
  GOAL, LEVELS, makeQuestion, PENALTY_MS, PLACES, Race, REVIEW_AFTER,
} from '../src/game.js';

function check({ text, answer, choices, tip, skill }) {
  const [a, op, b] = text.split(' ');
  assert.equal(answer, { '+': +a + +b, '−': a - b, '×': a * b }[op], text);
  assert.ok(answer >= 0, text);
  assert.equal(new Set(choices).size, 4, text);
  assert.ok(choices.includes(answer) && choices.every((c) => c >= 0), text);
  assert.ok(SKILLS.some((s) => s.id === skill), skill);
  // L'astuce finit par le bon résultat, et chaque égalité qu'elle contient est juste.
  assert.equal(Number(tip.match(/(\d+)$/)[1]), answer, `${text} : ${tip}`);
  for (const [, x, o, y, z] of tip.matchAll(/(\d+) ([+−×]) (\d+) = (\d+)/g)) {
    assert.equal(+z, { '+': +x + +y, '−': x - y, '×': x * y }[o], `${text} : ${tip}`);
  }
}

test('les calculs, les choix et les astuces sont justes', () => {
  for (const level of LEVELS) {
    for (let i = 0; i < 5000; i++) check(makeQuestion(level));
  }
});

test("l'entraînement reste sur la compétence choisie", () => {
  for (const { id } of SKILLS) {
    for (let i = 0; i < 300; i++) {
      const question = makeQuestion('moyen', id);
      check(question);
      assert.equal(question.skill, id);
    }
  }
});

function startedRace() {
  const race = new Race('TEST');
  race.add('a', { name: 'Lina', level: 'moyen', character: 'chat', hat: 'fleur' });
  race.add('b', { name: 'Sam', level: 'facile', character: '<b>', hat: 'zzz' });
  race.start('a');
  return race;
}
const good = (race, id, now) => race.answer(id, race.players.get(id).question.answer, now);

test('10 bonnes réponses font gagner la course et des récompenses', () => {
  const race = startedRace();
  for (let i = 0; i < GOAL; i++) assert.equal(good(race, 'b').correct, true);
  assert.equal(race.state, 'done');
  assert.equal(race.winnerId, 'b');
  assert.equal(race.answer('a', 1), null);
  const [a, b] = race.view().players;
  assert.deepEqual(b.reward, { coins: 10 + 6 + 5, xp: 130 }); // 2 séries de 5, victoire
  assert.deepEqual(a.reward, { coins: 0, xp: 0 });
  assert.deepEqual([a.character, a.hat, b.character, b.hat], ['chat', 'fleur', 'escargot', null]);
});

test('une erreur bloque un instant, puis le calcul revient et peut être corrigé', () => {
  const race = startedRace();
  const player = race.players.get('a');
  const { text } = player.question;
  assert.equal(race.answer('a', -1, 1000).correct, false);
  assert.equal(good(race, 'a', 1000 + PENALTY_MS - 1), null);
  for (let i = 0; i < REVIEW_AFTER; i++) {
    assert.equal(race.questionFor('a').review, false);
    good(race, 'a', 1000 + PENALTY_MS);
  }
  assert.equal(player.question.text, text);
  assert.equal(race.questionFor('a').review, true);
  good(race, 'a', 1000 + PENALTY_MS);
  assert.equal(player.missed.find((m) => m.text === text).fixed, true);
});

test('chaque nouvelle course change de lieu', () => {
  const race = startedRace();
  const places = [race.view().place];
  for (let i = 0; i < PLACES; i++) {
    race.state = 'done';
    race.start('a');
    places.push(race.view().place);
  }
  assert.deepEqual(places, [0, 1, 2, 0]);
});

test('règles des salons', () => {
  const race = new Race('TEST');
  assert.throws(() => race.add('a', { name: '   ' }), /prénom/);
  race.add('a', { name: 'A' });
  assert.throws(() => race.start('a'), /2 joueurs/);
  for (const id of ['b', 'c', 'd']) race.add(id, { name: id });
  assert.throws(() => race.add('e', { name: 'E' }), /complète/);
  assert.throws(() => race.start('b'), /créateur/);
  race.remove('a');
  assert.equal(race.hostId, 'b');
});

test('en solo, on joue seul et personne ne peut entrer', () => {
  const race = new Race('SOLO', { solo: true, focus: 't7' });
  race.add('a', { name: 'A' });
  assert.throws(() => race.add('b', { name: 'B' }), /complète/);
  race.start('a');
  assert.match(race.questionFor('a').text, /^7 ×/);
});
