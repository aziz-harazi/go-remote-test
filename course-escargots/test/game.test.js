import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOAL, LEVELS, makeQuestion, PENALTY_MS, PLACES, Race } from '../src/game.js';

test('les calculs sont justes, avec 4 choix différents', () => {
  for (const level of LEVELS) {
    for (let i = 0; i < 3000; i++) {
      const { text, answer, choices } = makeQuestion(level);
      const [a, op, b] = text.split(' ');
      const expected = { '+': +a + +b, '−': a - b, '×': a * b }[op];
      assert.equal(answer, expected, text);
      assert.ok(answer >= 0, text);
      assert.equal(new Set(choices).size, 4, text);
      assert.ok(choices.includes(answer) && choices.every((c) => c >= 0), text);
    }
  }
});

function startedRace() {
  const race = new Race('TEST');
  race.add('a', 'Lina', 'moyen');
  race.add('b', 'Sam', 'facile');
  race.start('a');
  return race;
}

test('10 bonnes réponses font gagner la course', () => {
  const race = startedRace();
  for (let i = 0; i < GOAL; i++) {
    assert.equal(race.answer('b', race.players.get('b').question.answer).correct, true);
  }
  assert.equal(race.state, 'done');
  assert.equal(race.winnerId, 'b');
  assert.equal(race.answer('a', 1), null);
});

test('une erreur bloque un court instant et reste à revoir', () => {
  const race = startedRace();
  assert.equal(race.answer('a', -1, 1000).correct, false);
  const good = race.players.get('a').question.answer;
  assert.equal(race.answer('a', good, 1000 + PENALTY_MS - 1), null);
  assert.equal(race.answer('a', good, 1000 + PENALTY_MS).correct, true);
  assert.equal(race.players.get('a').missed.length, 1);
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
  assert.throws(() => race.add('a', '   ', 'moyen'), /prénom/);
  race.add('a', 'A', 'moyen');
  assert.throws(() => race.start('a'), /2 joueurs/);
  for (const id of ['b', 'c', 'd']) race.add(id, id, 'moyen');
  assert.throws(() => race.add('e', 'E', 'moyen'), /complète/);
  assert.throws(() => race.start('b'), /créateur/);
  race.remove('a');
  assert.equal(race.hostId, 'b');
});
