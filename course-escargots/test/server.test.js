import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { io as connect } from 'socket.io-client';
import { createApp } from '../src/server.js';

let app;
let url;
const sockets = [];

before(async () => {
  app = createApp();
  app.http.listen(0);
  await once(app.http, 'listening');
  url = `http://localhost:${app.http.address().port}`;
});

after(() => {
  sockets.forEach((socket) => socket.close());
  app.io.close();
});

async function player() {
  const socket = connect(url, { transports: ['websocket'], forceNew: true });
  sockets.push(socket);
  await new Promise((resolve) => socket.on('connect', resolve));
  return socket;
}
const next = (socket, event) => new Promise((resolve) => socket.once(event, resolve));

test('une partie complète à deux joueurs par WebSocket', async () => {
  const [lina, sam] = [await player(), await player()];
  const { code } = await lina.emitWithAck('create', { name: 'Lina', level: 'moyen' });
  assert.match(code, /^[A-Z]{4}$/);
  assert.equal((await sam.emitWithAck('join', { code: code.toLowerCase(), name: 'Sam', level: 'facile' })).ok, true);

  const questions = [next(lina, 'question'), next(sam, 'question')];
  assert.equal((await sam.emitWithAck('start', {})).ok, false);
  assert.equal((await lina.emitWithAck('start', {})).ok, true);
  for (const question of await Promise.all(questions)) {
    assert.deepEqual(Object.keys(question), ['text', 'choices', 'review']);
  }

  let view;
  sam.on('room', (room) => { view = room; });
  const battle = app.battles.get(code);
  while (battle.state === 'battle') {
    await lina.emitWithAck('answer', { choice: battle.players.get(lina.id).question.answer });
  }
  await sam.emitWithAck('answer', { choice: 1 }); // laisse arriver le dernier état
  assert.equal(view.state, 'done');
  assert.equal(view.winnerId, lina.id);

  const left = next(sam, 'room');
  lina.close();
  assert.equal((await left).hostId, sam.id);
  await sam.emitWithAck('leave', {});
  assert.equal(app.battles.size, 0);
});

test('une partie en solo démarre avec un seul joueur', async () => {
  const socket = await player();
  await socket.emitWithAck('create', { name: 'Lina', solo: true, focus: 't7' });
  const question = next(socket, 'question');
  assert.equal((await socket.emitWithAck('start', {})).ok, true);
  assert.match((await question).text, /^7 ×/);
  await socket.emitWithAck('leave', {});
});

test('un code inconnu ou un message vide donne une erreur propre', async () => {
  const socket = await player();
  assert.match((await socket.emitWithAck('join', { code: 'ZZZZ', name: 'A' })).error, /Aucune partie/);
  assert.equal((await socket.emitWithAck('create', null)).ok, false);
  assert.equal((await socket.emitWithAck('answer', null)).ignored, true);
});
