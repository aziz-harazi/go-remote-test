import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newProfile } from '../public/progress.js';
import {
  build, BUILDINGS, cleanVillage, collectMine, destroyed, fortField, FORTS, mineGold, starsFor, upgradeOf, villageField,
} from '../public/village.js';

const HOUR = 3600000;

test('on construit avec assez de pièces et un château assez haut', () => {
  const profile = newProfile();
  assert.equal(build(profile, 'mine'), false);
  profile.coins = 200;
  assert.equal(build(profile, 'mine', 0), true);
  assert.equal(profile.coins, 180);
  assert.match(upgradeOf(profile, 'mine').blocked, /château de niveau 2/);
  assert.equal(build(profile, 'chateau'), true);
  assert.equal(build(profile, 'mine', 0), true);
  assert.equal(profile.coins, 180 - 60 - 50);
  profile.village.chateau = 5;
  assert.equal(build(profile, 'chateau'), false);
});

test("la mine produit avec le temps, jusqu'à être pleine", () => {
  const profile = newProfile();
  assert.equal(mineGold(profile, HOUR), 0);
  profile.village.mine = 2;
  assert.equal(mineGold(profile, HOUR), 12);
  assert.equal(mineGold(profile, 100 * HOUR), 48);
  assert.equal(mineGold({ ...profile, mineAt: 5 * HOUR }, HOUR), 0); // horloge reculée
  assert.equal(collectMine(profile, HOUR), 12);
  assert.equal(mineGold(profile, HOUR), 0);
});

test('les forts sont de plus en plus solides et bien placés', () => {
  const solid = (field) => field.reduce((sum, b) => sum + b.hp, 0);
  let last = 0;
  FORTS.forEach((_, i) => {
    const field = fortField(i + 1);
    assert.ok(solid(field) >= last);
    last = solid(field);
    assert.equal(new Set(field.map((b) => `${b.col},${b.row}`)).size, field.length);
    assert.equal(field.filter((b) => b.kind === 'chateau').length, 1);
  });
  // Tous les villages de joueurs ont la même solidité.
  assert.equal(solid(villageField(cleanVillage())), solid(villageField(cleanVillage({ chateau: 5, tour: 5 }))));
});

test('dégâts et étoiles', () => {
  const field = fortField(1);
  assert.equal(destroyed(field), 0);
  for (const b of field) b.hp = 0;
  assert.equal(destroyed(field), 100);
  assert.deepEqual([39, 40, 70, 99, 100].map(starsFor), [0, 1, 2, 2, 3]);
});

test('un village invalide est nettoyé', () => {
  const village = cleanVillage({ chateau: -3, mine: 99, tour: 'x', caserne: 2.7, autre: 4 });
  assert.deepEqual(village, { chateau: 1, mine: 5, caserne: 2, tour: 0, biblio: 0 });
  assert.equal(Object.keys(cleanVillage(null)).length, BUILDINGS.length);
});
