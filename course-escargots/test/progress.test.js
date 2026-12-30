import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyRace, buyHat, levelOf, newProfile, record, stars, toPractice,
} from '../public/progress.js';

const result = (values = {}) => ({
  player: { position: 10, bestStreak: 4, reward: { coins: 15, xp: 130 }, ...values },
  won: true, solo: true, place: 0,
});

test('les niveaux demandent de plus en plus de points', () => {
  assert.deepEqual(levelOf(0), { level: 1, into: 0, need: 100 });
  assert.deepEqual(levelOf(99), { level: 1, into: 99, need: 100 });
  assert.deepEqual(levelOf(100), { level: 2, into: 0, need: 150 });
  assert.equal(levelOf(2700).level, 10);
});

test('une course donne niveau, personnage, trophée et pièces', () => {
  const profile = newProfile('Lina');
  const prize = applyRace(profile, result());
  assert.equal(prize.level, 2);
  assert.deepEqual(prize.characters.map((c) => c.id), ['chat']);
  assert.deepEqual(prize.badges.map((b) => b.id), ['course']); // gagner seul n'est pas « Champion »
  assert.equal(profile.coins, 15 + 10 + 15);
  assert.deepEqual(applyRace(profile, result()).badges, []);
});

test('les étoiles suivent les 10 dernières réponses', () => {
  const profile = newProfile();
  for (let i = 0; i < 12; i++) record(profile, 't7', true);
  assert.equal(profile.skills.t7.length, 10);
  assert.equal(stars(profile.skills.t7), 3);
  assert.equal(toPractice(profile), null);
  for (let i = 0; i < 3; i++) record(profile, 't7', false);
  assert.equal(stars(profile.skills.t7), 2);
  assert.equal(toPractice(profile).id, 't7');
});

test("un chapeau s'achète une fois, avec assez de pièces", () => {
  const profile = { ...newProfile(), coins: 30 };
  assert.equal(buyHat(profile, 'couronne'), false);
  assert.equal(buyHat(profile, 'fleur'), true);
  assert.equal(buyHat(profile, 'fleur'), false);
  assert.equal(profile.coins, 10);
  assert.equal(profile.hat, 'fleur');
});
