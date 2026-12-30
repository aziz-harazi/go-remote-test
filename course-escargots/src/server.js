import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { Battle, PENALTY_MS } from './game.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sans I ni O, trop proches de 1 et 0

export function createApp() {
  const app = express();
  app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));
  const http = createServer(app);
  const io = new Server(http);
  const battles = new Map();

  function newCode() {
    let code;
    do {
      code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
    } while (battles.has(code));
    return code;
  }

  io.on('connection', (socket) => {
    let battle = null;
    const share = () => io.to(battle.code).emit('room', battle.view());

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

    const enter = (target, player) => {
      if (battle) throw new Error('Tu es déjà dans une partie.');
      target.add(socket.id, player);
      battle = target;
      battles.set(battle.code, battle);
      socket.join(battle.code);
      share();
      return { code: battle.code };
    };

    const leave = () => {
      if (!battle) return;
      battle.remove(socket.id);
      socket.leave(battle.code);
      if (battle.players.size === 0) battles.delete(battle.code);
      else share();
      battle = null;
    };

    on('create', (data) => enter(new Battle(newCode(), data), data));

    on('join', (data) => {
      const target = battles.get(String(data.code ?? '').trim().toUpperCase());
      if (!target) throw new Error("Aucune partie avec ce code.");
      return enter(target, data);
    });

    on('start', () => {
      if (!battle) throw new Error("Tu n'es dans aucune partie.");
      battle.start(socket.id);
      share();
      for (const id of battle.players.keys()) io.to(id).emit('question', battle.questionFor(id));
    });

    on('answer', (data) => {
      const result = battle?.answer(socket.id, data);
      if (!result) return { ignored: true };
      share();
      return { ...result, next: battle.questionFor(socket.id), wait: result.correct ? 0 : PENALTY_MS };
    });

    on('leave', leave);
    socket.on('disconnect', leave);
  });

  return { http, io, battles };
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
