import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyBattle, buyHat, levelOf, newProfile, record, stars, toPractice,
} from '../public/progress.js';

const result = (values = {}) => ({
  player: { correct: 7, stars: 3, bestStreak: 4, reward: { coins: 29, xp: 100 } }, won: true, fort: 1, ...values,
});

test('les niveaux demandent de plus en plus de points', () => {
  assert.deepEqual(levelOf(0), { level: 1, into: 0, need: 100 });
  assert.deepEqual(levelOf(99), { level: 1, into: 99, need: 100 });
  assert.deepEqual(levelOf(100), { level: 2, into: 0, need: 150 });
  assert.equal(levelOf(2700).level, 10);
});

test('une attaque donne niveau, personnage, trophée et pièces', () => {
  const profile = newProfile('Lina');
  const prize = applyBattle(profile, result());
  assert.equal(prize.level, 2);
  assert.deepEqual(prize.characters.map((c) => c.id), ['chat']);
  assert.deepEqual(prize.badges.map((b) => b.id), ['course']); // prendre un fort n'est pas « Champion »
  assert.equal(prize.coins, 29 + 3 * 10 + 10 + 15);
  assert.equal(profile.coins, prize.coins);
  // Les étoiles d'un fort ne paient qu'une fois, et un moins bon score ne les efface pas.
  const again = applyBattle(profile, result({ player: { ...result().player, stars: 1, reward: { coins: 5, xp: 0 } } }));
  assert.equal(again.coins, 5);
  assert.equal(profile.forts[1], 3);
});

test("la bibliothèque augmente l'expérience", () => {
  const profile = newProfile();
  profile.village.biblio = 3;
  assert.equal(applyBattle(profile, result()).xp, 130);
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
