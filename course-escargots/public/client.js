import { drawCharacter, drawHat, drawScene, icon } from './art.js';
import {
  applyBattle, BADGES, buyHat, CHARACTERS, giveBadges, HATS, levelOf, newProfile, record, SKILLS, stars, toPractice,
} from './progress.js';
import { makeQuestion, withChoices } from './questions.js';
import {
  build, BUILDINGS, cleanVillage, collectMine, FORTS, MAX_LEVEL, mineGold, upgradeOf, workFor,
} from './village.js';
import { BATTLE_VIEW, drawBuilding, drawWorld, spot } from './world.js';

const COLORS = ['blue', 'purple', 'orange', 'green'];

const socket = io();
const $ = (id) => document.getElementById(id);
const all = (selector) => document.querySelectorAll(selector);
let room = null;
let timer = null;
let rewarded = false;
let target = 0; // bâtiment visé pendant une attaque
let submit = null; // envoie la réponse en cours : au serveur (attaque) ou au chantier
let afterName = null; // action à reprendre une fois le prénom donné

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

// --- Sauvegarde : une progression par prénom, dans ce navigateur ---

const STORE = 'course-escargots';
let memory = { current: '', profiles: {}, muted: false };

function load() {
  try {
    memory = { ...memory, ...JSON.parse(localStorage.getItem(STORE)) };
  } catch { /* stockage indisponible : la progression dure le temps de la page */ }
  return memory;
}
const keyOf = (name) => name.trim().toLowerCase();
function open(name) {
  const profile = { ...newProfile(name.trim()), ...load().profiles[keyOf(name)] };
  profile.village = cleanVillage(profile.village);
  return profile;
}
let me = open(load().current);

function save() {
  load(); // un autre onglet a pu enregistrer un autre joueur
  memory.current = keyOf(me.name);
  if (me.name) memory.profiles[memory.current] = me;
  try { localStorage.setItem(STORE, JSON.stringify(memory)); } catch { /* voir load() */ }
}

// --- Sons ---

let audio = null;
function play(...notes) {
  if (memory.muted) return;
  try {
    audio ??= new AudioContext();
    notes.forEach((frequency, i) => {
      const start = audio.currentTime + i * 0.09;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = 'triangle';
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.18, start);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      tone.connect(volume).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 0.24);
    });
  } catch { /* pas de son : le jeu continue */ }
}
function drawSound() {
  $('sound').replaceChildren(icon(memory.muted ? 'mute' : 'sound'));
  $('sound').setAttribute('aria-label', memory.muted ? 'Activer le son' : 'Couper le son');
}

// --- Éléments communs ---

const say = (text = '') => { $('message').textContent = text; };
const label = (player) => player.name + (player.id === socket.id ? ' (toi)' : '');
const mine = () => room?.players.find((player) => player.id === socket.id);

function show(screen) {
  if (!$(screen).hidden) return;
  for (const id of ['home', 'lobby', 'quiz', 'done']) $(id).hidden = id !== screen;
  $('tabs').hidden = screen !== 'home';
  scrollTo(0, 0);
}

function setBar(bar, value, max, text) {
  bar.querySelector('i').style.width = `${(value / max) * 100}%`;
  bar.querySelector('span').textContent = text;
}
function setXp(bar) {
  const { into, need } = levelOf(me.xp);
  setBar(bar, into, need, `${into} / ${need} XP`);
}

function starRow(count) {
  const row = el('span', 'stars', ...[1, 2, 3].map((n) => icon('star', `icon ${n <= count ? 'won' : ''}`)));
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `${count} étoiles sur 3`);
  return row;
}

function action(text, className, onclick, disabled = false) {
  const button = el('button', className, text);
  button.type = 'button';
  button.disabled = disabled;
  button.onclick = onclick;
  return button;
}

function drawHud() {
  $('hud-face').replaceChildren(drawCharacter(me.character, me.hat));
  $('hud-name').textContent = me.name || 'Nouveau joueur';
  $('hud-level').textContent = `Niveau ${levelOf(me.xp).level}`;
  setXp($('hud-bar'));
  $('hud-coins').replaceChildren(icon('coin'), String(me.coins));
}

function drawScenes(place) {
  for (const scene of all('.scene')) scene.replaceChildren(drawScene(place));
}

/** Rend les bâtiments d'une carte utilisables au doigt et au clavier. */
function onBuilding(map, handler) {
  const run = (event) => {
    const building = event.target.closest('.building[role]');
    if (building) handler(Number(building.dataset.i));
  };
  map.onclick = run;
  map.onkeydown = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    run(event);
  };
}

// --- Village ---

function nextGoal() {
  const ready = BUILDINGS.find((b) => !upgradeOf(me, b.id).blocked);
  if (ready) {
    const { next } = upgradeOf(me, ready.id);
    return `${next === 1 ? 'Tu peux construire' : 'Tu peux améliorer'} : ${ready.name}. Touche-le\u00a0!`;
  }
  if (BUILDINGS.every((b) => me.village[b.id] === MAX_LEVEL)) return 'Ton village est au maximum. Bravo !';
  return 'Attaque un fort pour gagner des pièces.';
}

function drawVillage() {
  const items = BUILDINGS.map((b) => ({ kind: b.id, level: me.village[b.id], col: b.col, row: b.row }));
  $('village').replaceChildren(drawWorld(items, { bubble: mineGold(me) }));
  $('goal').textContent = nextGoal();
  // Les héros débloqués se promènent dans le village.
  const { level } = levelOf(me.xp);
  const team = CHARACTERS.filter((c) => c.level <= level && c.id !== me.character).slice(-2);
  const walkers = [{ id: me.character, hat: me.hat }, ...team];
  const key = JSON.stringify(walkers);
  if ($('walkers').dataset.key !== key) {
    $('walkers').dataset.key = key;
    $('walkers').replaceChildren(...walkers.map((c, i) => el('div', `walker w${i}`, drawCharacter(c.id, c.hat))));
  }
}

function openSheet(id) {
  const building = BUILDINGS.find((b) => b.id === id);
  const level = me.village[id];
  const { next, price, blocked } = upgradeOf(me, id);
  $('sheet-title').textContent = level ? `${building.name}, niveau ${level}` : building.name;
  $('sheet-art').replaceChildren(drawBuilding(id, next ?? level));
  $('sheet-now').textContent = level ? building.effect(level) : 'Pas encore construit.';
  $('sheet-next').textContent = next ? `Niveau ${next} : ${building.effect(next)}` : '';
  $('sheet-build').hidden = !next;
  $('sheet-build').disabled = Boolean(blocked);
  $('sheet-build').replaceChildren(...(blocked ? [blocked] : [`${level ? 'Améliorer' : 'Construire'} `, icon('coin'), ` ${price}`]));
  $('sheet-build').onclick = () => { $('sheet').close(); startWork(id); };

  const gold = id === 'mine' ? mineGold(me) : 0;
  const extra = {
    mine: gold ? [`Ramasser ${gold} pièces`, () => startWork('mine', true)] : null,
    biblio: ['Ouvrir mon carnet', () => openTab('book')],
    caserne: ['Voir mes héros', () => openTab('heroes')],
  }[id];
  $('sheet-extra').hidden = !extra;
  if (extra) {
    [$('sheet-extra').textContent] = extra;
    $('sheet-extra').onclick = () => { $('sheet').close(); extra[1](); };
  }
  if (!$('sheet').open) $('sheet').showModal();
}

/** Un chantier avance à chaque bonne réponse. Les pièces ne partent qu'à la fin. */
function startWork(id, collecting = false) {
  if (!me.name) return askName(() => startWork(id, collecting));
  const building = BUILDINGS.find((b) => b.id === id);
  const next = collecting ? me.village.mine : me.village[id] + 1;
  const goal = collecting ? 1 : workFor(next);
  const later = [];
  let done = 0;
  let count = 0;
  let question;

  const draw = () => setBar($('work-bar'), done, goal, `${done} sur ${goal}`);
  const following = () => {
    count += 1;
    if (later[0]?.due <= count) return { ...withChoices(later.shift().question), review: true };
    // Une fois sur deux, on reprend ce qui pose problème en ce moment.
    const weak = count % 2 === 0 ? toPractice(me) : null;
    return makeQuestion(me.difficulty, weak?.id);
  };

  submit = (choice, reply) => {
    const correct = choice === question.answer;
    const result = {
      correct, answer: question.answer, skill: question.skill, tip: question.tip, wait: 1500,
    };
    if (correct) done += 1;
    else later.push({ question, due: count + 3 });
    draw();
    if (done < goal) {
      question = following();
      result.next = question;
    } else {
      result.finish = () => finishWork(id, collecting, next);
    }
    reply(result);
  };

  $('battle').hidden = true;
  $('work').hidden = false;
  $('work-title').textContent = collecting ? "Un calcul pour ramasser l'or" : `Chantier : ${building.name}, niveau ${next}`;
  $('work-art').replaceChildren(drawBuilding(id, next));
  $('combo').textContent = collecting ? '' : 'Chaque bonne réponse pose une pierre.';
  draw();
  show('quiz');
  question = following();
  ask(question);
}

function finishWork(id, collecting, next) {
  const building = BUILDINGS.find((b) => b.id === id);
  let text;
  if (collecting) text = `+${collectMine(me)} pièces !`;
  else if (build(me, id)) text = `${building.name} niveau ${next} : terminé !`;
  else text = 'Il te manque des pièces pour finir ce chantier.';
  const badges = giveBadges(me);
  if (badges.length) text += ` Trophée gagné : ${badges.map((b) => b.name).join(', ')}.`;
  save();
  goHome();
  confetti();
  play(523, 659, 784);
  $('goal').textContent = text;
}

// --- Autres onglets ---

function drawForts() {
  $('forts').replaceChildren(...FORTS.map((name, i) => {
    const n = i + 1;
    const locked = n > 1 && !me.forts[n - 1];
    return el('div', `card ${locked ? 'locked' : me.forts[n] ? '' : 'active'}`,
      el('span', 'fort-number', String(n)), el('span', '', name), starRow(me.forts[n] ?? 0),
      locked ? el('small', '', icon('lock')) : action('Attaquer', 'orange', () => attack({ fort: n })));
  }));
}

function change(update) {
  update();
  save();
  drawHome();
}

function drawHeroes() {
  const { level } = levelOf(me.xp);
  $('characters').replaceChildren(...CHARACTERS.map((c) => {
    const locked = c.level > level;
    const active = c.id === me.character;
    return el('div', `card ${locked ? 'locked' : ''} ${active ? 'active' : ''}`,
      drawCharacter(c.id, active ? me.hat : null), el('span', '', c.name), el('small', '', c.kind),
      locked ? el('small', '', icon('lock'), ` Niveau ${c.level}`)
        : action(active ? 'Choisi' : 'Choisir', 'green', () => change(() => { me.character = c.id; }), active));
  }));
  $('hats').replaceChildren(...HATS.map((hat) => {
    const worn = me.hat === hat.id;
    return el('div', `card ${worn ? 'active' : ''}`, drawHat(hat.id), el('span', '', hat.name),
      me.hats.includes(hat.id)
        ? action(worn ? 'Enlever' : 'Mettre', 'blue', () => change(() => { me.hat = worn ? null : hat.id; }))
        : action(el('span', '', icon('coin'), ` ${hat.price}`), 'orange',
          () => change(() => { if (buyHat(me, hat.id)) play(660, 880, 1100); }), me.coins < hat.price));
  }));
}

function drawBook() {
  const weak = toPractice(me);
  $('advice').textContent = weak
    ? `À travailler en ce moment : ${weak.name.toLowerCase()}.`
    : 'Gagne des étoiles en répondant juste. Choisis ce que tu veux travailler.';
  // L'entraînement est une attaque du dernier fort pris, sur une seule compétence.
  const fort = Math.max(1, ...Object.keys(me.forts).filter((n) => me.forts[n]).map(Number));
  $('skills').replaceChildren(...SKILLS.map((skill) => el('div', 'skill',
    el('span', '', skill.name), starRow(stars(me.skills[skill.id])),
    action("S'entraîner", weak?.id === skill.id ? 'orange' : 'blue', () => attack({ fort, focus: skill.id })))));
}

function drawBadges() {
  $('badges').replaceChildren(...BADGES.map((badge) => el('div', `card ${me.badges.includes(badge.id) ? 'active' : 'locked'}`,
    icon('cup', 'icon medal'), el('span', '', badge.name), el('small', '', badge.goal))));
}

function drawHome() {
  drawHud();
  drawVillage();
  drawForts();
  drawHeroes();
  drawBook();
  drawBadges();
}

function openTab(name) {
  say();
  for (const button of all('#tabs button')) {
    const active = button.dataset.tab === name;
    button.toggleAttribute('aria-current', active);
    $(`tab-${button.dataset.tab}`).hidden = !active;
  }
  scrollTo(0, 0);
}

// --- Échanges avec le serveur ---

function send(event, data, then) {
  if (!socket.connected) return say('Pas de connexion au serveur. Réessaie dans un instant.');
  socket.emit(event, data, (result) => {
    say(result.ok ? '' : result.error);
    if (result.ok) then?.(result);
  });
}

function askName(then = null) {
  afterName = then;
  $('name').value = me.name;
  document.querySelector(`[name=level][value=${me.difficulty}]`).checked = true;
  if (!$('player').open) $('player').showModal();
}

function enter(event, extra) {
  if (!me.name) return askName(() => enter(event, extra));
  const player = {
    name: me.name, level: me.difficulty, character: me.character, hat: me.hat, village: me.village,
  };
  send(event, { ...player, ...extra }, () => { if (extra.solo) send('start', {}); });
}
const attack = (options) => enter('create', { solo: true, ...options });

// --- Salon et bataille ---

function drawLobby() {
  $('room-code').textContent = room.code;
  document.querySelector('#lobby .hero').replaceChildren(drawCharacter(me.character, me.hat));
  $('racers').replaceChildren(...room.players.map((player) => el('li', '',
    drawCharacter(player.character, player.hat), el('span', '', `${label(player)}, ${player.level}`))));
  const host = room.hostId === socket.id;
  $('start').hidden = !host;
  $('start').disabled = room.players.length < 2;
  $('waiting').textContent = room.players.length < 2
    ? 'On attend un autre joueur.'
    : host ? '' : 'La bataille va bientôt commencer.';
}

/** Place les troupes devant la cible. */
function moveArmy() {
  const player = mine();
  const size = room.solo ? player.troops : 3;
  const { level } = levelOf(me.xp);
  const team = [me.character, ...CHARACTERS.filter((c) => c.level <= level && c.id !== me.character).map((c) => c.id)];
  const army = $('army');
  const key = [me.character, me.hat, team.length].join();
  if (army.dataset.key !== key) {
    army.dataset.key = key;
    army.replaceChildren();
  }
  while (army.children.length < size) {
    const i = army.children.length;
    army.append(el('div', 'troop', drawCharacter(team[i % team.length], i ? null : me.hat)));
  }
  while (army.children.length > size) army.lastChild.remove();
  const building = player.field[target];
  const { x, y } = spot(building.col, building.row);
  [...army.children].forEach((troop, i) => {
    // Quatre places autour du bâtiment, sans sortir de la carte.
    const [dx, dy] = [[-62, -36], [18, -36], [-80, -12], [36, -12]][i];
    troop.style.left = `${((Math.min(346, Math.max(2, x + dx)) - BATTLE_VIEW.x) / BATTLE_VIEW.w) * 100}%`;
    troop.style.top = `${((Math.min(398, y + dy) - BATTLE_VIEW.y) / BATTLE_VIEW.h) * 100}%`;
  });
}

function drawBattle() {
  const player = mine();
  if (!(player.field[target]?.hp > 0)) target = Math.max(0, player.field.findIndex((b) => b.hp > 0));
  $('work').hidden = true;
  $('battle').hidden = false;
  $('against').textContent = room.solo ? player.against : `Village de ${player.against}`;
  $('troops').hidden = !room.solo;
  $('troops').replaceChildren(
    icon('hero'), ` ${player.troops}`, ...(player.shields ? [' ', icon('shield'), ` ${player.shields}`] : []),
  );
  setBar($('damage'), player.percent, 100, `${player.percent} % détruit`);
  $('battle-stars').replaceChildren(starRow(player.stars));
  $('map').replaceChildren(drawWorld(player.field, {
    place: room.place, battle: true, enemy: room.solo, selected: target,
  }));
  $('rivals').hidden = room.solo;
  $('rivals').replaceChildren(...room.players.filter((p) => p !== player)
    .map((p) => el('li', '', drawCharacter(p.character, p.hat), `${p.name} : ${p.percent} %`)));
  moveArmy();
}

function strike(result) {
  const { col, row } = mine().field[result.hit];
  const { x, y } = spot(col, row);
  const boom = el('span', `boom ${result.damage > 1 ? 'super' : ''}`, `−${result.damage}`);
  boom.style.left = `${((x - BATTLE_VIEW.x) / BATTLE_VIEW.w) * 100}%`;
  boom.style.top = `${((y - 60 - BATTLE_VIEW.y) / BATTLE_VIEW.h) * 100}%`;
  setTimeout(() => boom.remove(), 900);
  $('field').append(boom);
  $('map').querySelector(`[data-i="${result.hit}"] .art`)?.classList.add('hit');
  for (const troop of $('army').children) {
    troop.classList.remove('jump');
    requestAnimationFrame(() => troop.classList.add('jump'));
  }
}

function confetti() {
  for (let i = 0; i < 40; i++) {
    const bit = el('i', 'confetti');
    bit.style.left = `${Math.random() * 100}%`;
    bit.style.background = ['#ffb400', '#ef4e35', '#2f7de1', '#7ed957', '#ff7fae'][i % 5];
    bit.style.animationDelay = `${Math.random() * 0.8}s`;
    bit.onanimationend = () => bit.remove();
    document.body.append(bit);
  }
}

function reward(player) {
  const won = room.winnerId === player.id;
  const prize = applyBattle(me, { player, won, fort: room.fort });
  save();
  drawHud();
  $('gains').replaceChildren(
    el('span', '', icon('coin'), ` +${prize.coins}`), el('span', 'xp', `+${prize.xp} XP`),
  );
  setXp($('done-bar'));
  const cards = [];
  if (prize.levelUp) cards.push(el('div', 'unlock', icon('star'), el('span', '', `Niveau ${prize.level} atteint !`)));
  for (const c of prize.characters) cards.push(el('div', 'unlock', drawCharacter(c.id), el('span', '', `${c.name} ${c.kind} rejoint ton armée !`)));
  for (const b of prize.badges) cards.push(el('div', 'unlock', icon('cup'), el('span', '', `Trophée gagné : ${b.name}`)));
  $('unlocks').replaceChildren(...cards);
  if (won || cards.length) confetti();
  if (won) play(523, 659, 784, 1047);
  else play(523, 659);
}

function drawDone() {
  const player = mine();
  const winner = room.players.find((p) => p.id === room.winnerId);
  $('winner').textContent = room.solo
    ? (winner ? 'Fort détruit !' : player.stars ? 'Fort conquis !' : 'Presque ! Réessaie')
    : !winner ? 'Bataille terminée !' : winner === player ? 'Victoire !' : `${winner.name} a gagné !`;
  const star = winner ?? player;
  document.querySelector('#done .hero').replaceChildren(drawCharacter(star.character, star.hat));
  $('done-stars').replaceChildren(starRow(player.stars));
  if (!rewarded) {
    rewarded = true;
    reward(player);
  }

  const line = (left, right, className = '') => el('div', '', el('span', '', left), el('span', className, right));
  const rows = [];
  if (!room.solo) {
    rows.push(...[...room.players].sort((a, b) => b.percent - a.percent).map((p) => line(label(p), `${p.percent} %`)));
  }
  if (player.missed.length) {
    rows.push(el('h2', '', 'Tes calculs à retenir'));
    rows.push(...player.missed.map((m) => line(`${m.text} = ${m.answer}`, m.fixed ? 'Corrigé !' : 'À revoir', m.fixed ? 'fixed' : '')));
  } else {
    rows.push(el('h2', '', 'Aucune erreur, bravo !'));
  }
  $('results').replaceChildren(...rows);

  const host = room.hostId === socket.id;
  const alone = !room.solo && room.players.length < 2;
  const further = room.solo && player.stars > 0 && room.fort < FORTS.length;
  $('again').hidden = !host || alone;
  $('again').textContent = !room.solo ? 'Nouvelle bataille' : further ? 'Attaquer le fort suivant' : 'Réessayer';
  $('again').onclick = further
    ? () => { const fort = room.fort + 1; send('leave', {}, () => attack({ fort })); }
    : () => send('start', {});
  $('again-wait').textContent = alone ? 'Les autres joueurs sont partis.'
    : host ? '' : 'Le créateur de la partie peut lancer une nouvelle bataille.';
}

// --- Questions, communes aux attaques et aux chantiers ---

function ask(question) {
  if (!question) return;
  $('tip').hidden = true;
  $('question').textContent = question.text;
  if (question.review) $('combo').textContent = 'Il revient ! Tu peux le corriger.';
  $('choices').replaceChildren(...question.choices.map((choice, i) => action(String(choice), COLORS[i], () => answer(choice))));
}

function answer(choice) {
  const buttons = [...$('choices').children];
  for (const button of buttons) button.disabled = true;
  const asked = $('question').textContent;
  submit(choice, (result) => {
    if (result.ignored) return;
    record(me, result.skill, result.correct);
    save();
    if (result.correct) {
      play(660, 880);
      const streak = mine()?.streak ?? 0;
      $('combo').replaceChildren(...(result.damage > 1 ? [icon('star'), ` Super coup ! −${result.damage}`]
        : [streak > 1 ? `Série de ${streak}` : 'Bien joué !']));
      if (result.hit !== undefined && room?.state === 'battle') strike(result);
      if (result.finish) return result.finish();
      return ask(result.next);
    }
    play(300, 240);
    $('combo').textContent = {
      troupe: 'La tour ennemie a touché une troupe.', bouclier: 'Ton bouclier a bloqué la tour !',
    }[result.lost] ?? '';
    for (const button of buttons) {
      if (button.textContent === String(result.answer)) button.className = 'right';
      else if (button.textContent === String(choice)) button.className = 'wrong';
    }
    $('tip-title').textContent = `Presque ! ${asked} = ${result.answer}`;
    $('tip-text').textContent = `Astuce : ${result.tip}.`;
    $('tip').hidden = false;
    $('tip-ok').disabled = true;
    $('tip-ok').onclick = () => ask(result.next);
    timer = setTimeout(() => { $('tip-ok').disabled = false; }, result.wait);
    $('tip').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}

function goHome() {
  clearTimeout(timer);
  room = null;
  submit = null;
  show('home');
  openTab('village');
  drawHome();
}

socket.on('room', (view) => {
  const before = room;
  room = view;
  if (before?.place !== room.place) drawScenes(room.place);
  // Seul, on passe directement à l'attaque.
  if (room.state === 'lobby' && !room.solo) { drawLobby(); show('lobby'); }
  if (room.state === 'battle') { rewarded = false; drawBattle(); show('quiz'); }
  if (room.state === 'done') { clearTimeout(timer); drawDone(); show('done'); }
});
socket.on('question', (question) => {
  clearTimeout(timer);
  target = 0;
  drawBattle();
  submit = (choice, reply) => send('answer', { choice, target }, reply);
  $('combo').textContent = room.solo ? "Touche ta cible. Vise d'abord la tour !" : 'Touche le bâtiment à viser.';
  ask(question);
});
socket.on('disconnect', () => {
  if (room) goHome();
  say('Connexion perdue. Ta progression est gardée.');
});
socket.on('connect', () => { if (/^(Pas de|Connexion)/.test($('message').textContent)) say(); });

// --- Boutons ---

onBuilding($('village'), (i) => openSheet(BUILDINGS[i].id));
onBuilding($('map'), (i) => { target = i; drawBattle(); });
$('sheet-close').onclick = () => $('sheet').close();
$('hud-player').onclick = () => { if (!$('home').hidden) askName(); };
$('player-form').onsubmit = (event) => {
  event.preventDefault();
  const name = $('name').value.trim();
  if (!name) return;
  if (keyOf(name) !== keyOf(me.name)) me = open(name); // chaque prénom a son village
  me.difficulty = document.querySelector('[name=level]:checked').value;
  save();
  $('player').close();
  drawHome();
  const then = afterName;
  afterName = null;
  then?.();
};
$('go-attack').onclick = () => openTab('attack');
$('create').onclick = () => enter('create', {});
$('join-form').onsubmit = (event) => {
  event.preventDefault();
  enter('join', { code: $('code').value });
};
$('start').onclick = () => send('start', {});
for (const button of all('.quit')) button.onclick = () => (room ? send('leave', {}, goHome) : goHome());
for (const button of all('#tabs button')) {
  button.prepend(icon(button.dataset.icon));
  button.onclick = () => openTab(button.dataset.tab);
}
$('go-attack').prepend(icon('sword'), ' ');
$('sound').onclick = () => {
  load();
  memory.muted = !memory.muted;
  save();
  drawSound();
  play(660);
};
// La mine travaille pendant qu'on regarde le village.
setInterval(() => { if (!$('home').hidden) drawVillage(); }, 60000);

drawSound();
drawScenes(0);
openTab('village');
drawHome();
if (!me.name) askName();
