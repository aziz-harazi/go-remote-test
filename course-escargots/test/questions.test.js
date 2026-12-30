import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SKILLS } from '../public/progress.js';
import { makeQuestion } from '../public/questions.js';
import { LEVELS } from '../src/game.js';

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
