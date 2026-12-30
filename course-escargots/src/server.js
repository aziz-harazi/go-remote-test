import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { PENALTY_MS, Race } from './game.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sans I ni O, trop proches de 1 et 0

export function createApp() {
  const app = express();
  app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));
  const http = createServer(app);
  const io = new Server(http);
  const races = new Map();

  function newCode() {
    let code;
    do {
      code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
    } while (races.has(code));
    return code;
  }

  io.on('connection', (socket) => {
    let race = null;
    const share = () => io.to(race.code).emit('room', race.view());

    // Exécute l'action et renvoie { ok, ... } ou { ok: false, error } au joueur.
    const on = (event, action) => {
      socket.on(event, (data, reply) => {
        const done = typeof reply === 'function' ? reply : () => {};
        try {
          done({ ok: true, ...action(data ?? {}) });
        } catch (error) {
          done({ ok: false, error: error.message });
        }
      });
    };

    const enter = (target, { name, level }) => {
      if (race) throw new Error('Tu es déjà dans une partie.');
      target.add(socket.id, name, level);
      race = target;
      races.set(race.code, race);
      socket.join(race.code);
      share();
      return { code: race.code };
    };

    const leave = () => {
      if (!race) return;
      race.remove(socket.id);
      socket.leave(race.code);
      if (race.players.size === 0) races.delete(race.code);
      else share();
      race = null;
    };

    on('create', (data) => enter(new Race(newCode()), data));

    on('join', (data) => {
      const target = races.get(String(data.code ?? '').trim().toUpperCase());
      if (!target) throw new Error("Aucune partie avec ce code.");
      return enter(target, data);
    });

    on('start', () => {
      if (!race) throw new Error("Tu n'es dans aucune partie.");
      race.start(socket.id);
      share();
      for (const id of race.players.keys()) io.to(id).emit('question', race.questionFor(id));
    });

    on('answer', ({ choice }) => {
      const result = race?.answer(socket.id, choice);
      if (!result) return { ignored: true };
      share();
      return { ...result, next: race.questionFor(socket.id), wait: result.correct ? 0 : PENALTY_MS };
    });

    on('leave', leave);
    socket.on('disconnect', leave);
  });

  return { http, io, races };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  createApp().http.listen(port, () => {
    console.log(`Sur cet ordinateur : http://localhost:${port}`);
    for (const { address, family, internal } of Object.values(networkInterfaces()).flat()) {
      if (family === 'IPv4' && !internal) console.log(`Sur le même Wi-Fi :   http://${address}:${port}`);
    }
  });
}
