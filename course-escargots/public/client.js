const socket = io();
const $ = (id) => document.getElementById(id);

// Le Royaume des Coquilles
const SNAILS = ['Spirale', 'Bavou', 'Zigzag', 'Caramel'];
const PLACES = [
  { name: 'Le Grand Potager', story: 'La salade géante est enfin mûre. Qui la croquera en premier ?' },
  { name: 'La Forêt aux Champignons', story: 'Le champignon rouge abrite de la pluie. Vite, avant l\'orage !' },
  { name: 'La Nuit des Lucioles', story: 'Les lucioles ont allumé la lanterne. Suis leur lumière !' },
];

let room = null;
let timer = null;

const say = (text = '') => { $('message').textContent = text; };

function show(screen) {
  for (const id of ['home', 'lobby', 'race', 'done']) $(id).hidden = id !== screen;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function picture(name, className) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', `#${name}`);
  svg.append(use);
  return svg;
}

const snail = (color) => picture('snail', `c${color} runner`);

function drawPlace(place) {
  if (document.body.dataset.place === String(place)) return;
  document.body.dataset.place = place;
  for (const scene of document.querySelectorAll('#lobby .scene, #race .scene')) {
    scene.replaceChildren(picture(`scene${place}`, ''));
  }
  document.querySelector('.place').textContent = PLACES[place].name;
  document.querySelector('.story').textContent = `${PLACES[place].name}. ${PLACES[place].story}`;
}

const label = (player) => player.name + (player.id === socket.id ? ' (toi)' : '');

function send(event, data, then) {
  if (!socket.connected) return say('Pas de connexion au serveur. Réessaie dans un instant.');
  socket.emit(event, data, (result) => {
    say(result.ok ? '' : result.error);
    if (result.ok) then?.(result);
  });
}

// --- Écrans ---

function drawLobby() {
  $('room-code').textContent = room.code;
  $('racers').replaceChildren(...room.players.map((player) => {
    const li = el('li');
    li.append(snail(player.color), el('span', 'who', `${label(player)} avec ${SNAILS[player.color]}, niveau ${player.level}`));
    return li;
  }));
  const host = room.hostId === socket.id;
  $('start').hidden = !host;
  $('start').disabled = room.players.length < 2;
  $('waiting').textContent = room.players.length < 2
    ? 'On attend un autre joueur.'
    : host ? '' : 'La course va bientôt commencer.';
}

function drawTrack() {
  // Les couloirs sont gardés d'un tour à l'autre pour que les escargots glissent.
  const track = $('track');
  const ids = [room.place, ...room.players.map((player) => player.id)].join();
  if (track.dataset.ids !== ids) {
    track.dataset.ids = ids;
    track.replaceChildren(...room.players.map((player) => {
      const lane = el('div', 'lane');
      const path = el('div', 'path');
      path.append(picture(`finish${room.place}`, 'finish'), snail(player.color));
      lane.append(el('span', 'who'), path);
      return lane;
    }));
  }
  room.players.forEach((player, i) => {
    const lane = track.children[i];
    lane.querySelector('.who').textContent = `${label(player)} : ${player.position} sur ${room.goal}`;
    lane.querySelector('.runner').style.left = `calc((100% - 96px) * ${player.position / room.goal})`;
  });
}

function drawDone() {
  const winner = room.players.find((player) => player.id === room.winnerId);
  $('winner').textContent = !winner ? 'Course terminée !'
    : `${winner.id === socket.id ? 'Tu as' : `${winner.name} a`} gagné avec ${SNAILS[winner.color]} !`;
  const ranking = [...room.players].sort((a, b) => b.position - a.position);
  $('results').replaceChildren(...ranking.map((player) => {
    const card = el('article');
    card.append(el('div', 'who', `${label(player)} : ${player.position} sur ${room.goal}`));
    if (player.id === socket.id && player.missed.length) {
      card.append(el('div', 'who', 'À revoir :'));
      const list = el('ul');
      list.append(...player.missed.map((text) => el('li', '', text)));
      card.append(list);
    }
    return card;
  }));
  const host = room.hostId === socket.id;
  $('again').hidden = !host;
  $('again').disabled = room.players.length < 2;
  $('again-wait').textContent = room.players.length < 2
    ? "Les autres joueurs sont partis."
    : host ? '' : 'Le créateur de la partie peut relancer une course.';
}

function ask(question) {
  if (!question) return;
  $('feedback').textContent = '';
  $('question').textContent = question.text;
  $('choices').replaceChildren(...question.choices.map((choice) => {
    const button = el('button', '', choice);
    button.type = 'button';
    button.onclick = () => answer(choice);
    return button;
  }));
}

function answer(choice) {
  for (const button of $('choices').children) button.disabled = true;
  const asked = $('question').textContent;
  send('answer', { choice }, (result) => {
    if (result.ignored) return;
    if (result.correct) return ask(result.next);
    $('feedback').textContent = `Presque ! ${asked} = ${result.answer}`;
    timer = setTimeout(() => ask(result.next), result.wait);
  });
}

function goHome() {
  clearTimeout(timer);
  room = null;
  drawPlace(0);
  show('home');
}

// --- Messages du serveur ---

socket.on('room', (view) => {
  room = view;
  drawPlace(room.place);
  if (room.state === 'lobby') { drawLobby(); show('lobby'); }
  if (room.state === 'race') { drawTrack(); show('race'); }
  if (room.state === 'done') { clearTimeout(timer); drawDone(); show('done'); }
});

socket.on('question', (question) => { clearTimeout(timer); ask(question); });

socket.on('disconnect', () => {
  if (room) goHome();
  say('Connexion perdue. Crée une nouvelle partie ou rejoins-en une autre.');
});
socket.on('connect', () => { if ($('message').textContent.startsWith('Pas de')) say(); });

// --- Boutons ---

$('entry').onsubmit = (event) => {
  event.preventDefault();
  const data = {
    name: $('name').value,
    level: document.querySelector('[name=level]:checked').value,
  };
  // Entrée dans le champ du code doit rejoindre, pas créer.
  const join = event.submitter?.value === 'join' || document.activeElement === $('code');
  if (join) send('join', { ...data, code: $('code').value });
  else send('create', data);
};
$('start').onclick = () => send('start', {});
$('again').onclick = () => send('start', {});
for (const button of document.querySelectorAll('.quit')) {
  button.onclick = () => send('leave', {}, goHome);
}
