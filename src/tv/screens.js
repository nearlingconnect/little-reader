// TV time: games for a phone mirrored to the television. The child sees this screen, so there are no
// controls on it: the grown-up taps and swipes, and holds the top left corner to leave.

import { h, show, speak, stopSpeaking, holdButton } from '../ui.js';
import { shuffle } from '../scheduler.js';
import { ITEMS, HIDE_ASK, findRound, gesture } from './data.js';
import { unlockAudio } from '../voice.js';

const PRAISE = ['Yes!', 'Well done!', 'Brilliant!'];
const praiseWord = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];
const say = (text) => speak(text, { rate: 0.9 });

// Keep the phone awake: if it locks, the TV goes dark.
let lock = null;
let awake = false;
async function keepAwake() {
  awake = true;
  try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not supported or refused */ }
}
function onVisible() { if (awake && document.visibilityState === 'visible') keepAwake(); }
function sleepAgain() { awake = false; lock?.release().catch(() => {}); lock = null; }

let screenId = 0; // stops a finished screen's timers from speaking over the next one

function picture(it, cls = '') {
  const panel = () => h('div', { class: `tv-pic tv-panel ${cls}` }, h('span', {}, it.emoji));
  const img = h('img', { class: `tv-pic ${cls}`, src: `assets/tv/${it.id}.webp`, alt: it.name, draggable: false });
  img.addEventListener('error', () => img.replaceWith(panel()), { once: true });
  return img;
}

// Show a full-screen game view. on: { tap(el), next(), again(), reveal() }
function tvScreen(cls, leave, on, ...kids) {
  screenId++;
  let start = null;
  const view = h('div', { class: `tv ${cls}` }, ...kids,
    holdButton('Leave', 2000, leave, 'tv-exit'),
    h('div', { class: 'tv-turn' }, 'Turn your phone sideways'));
  view.addEventListener('pointerdown', (e) => { start = e.target.closest('.tv-exit') ? null : { x: e.clientX, y: e.clientY, el: e.target }; });
  view.addEventListener('pointercancel', () => { start = null; });
  view.addEventListener('pointerup', (e) => {
    if (!start) return;
    const g = gesture(start, { x: e.clientX, y: e.clientY }, window.innerWidth);
    const el = start.el;
    start = null;
    if (g) on[g]?.(el);
  });
  view.addEventListener('contextmenu', (e) => e.preventDefault());
  show(view);
  return view;
}

export function tvHome(onExit) {
  unlockAudio();
  keepAwake();
  document.addEventListener('visibilitychange', onVisible);
  const quit = () => {
    stopSpeaking();
    screenId++;
    sleepAgain();
    document.removeEventListener('visibilitychange', onVisible);
    onExit();
  };
  menu(quit, false);
}

function menu(quit, spoken = true) {
  screenId++;
  const tile = (emoji, name, start) => h('button', { class: 'tv-tile', onclick: () => { unlockAudio(); start(quit); } },
    h('span', { class: 'emoji' }, emoji), h('span', {}, name));
  show(h('div', { class: 'tv tv-menu' },
    h('h1', {}, 'TV time'),
    h('div', { class: 'tv-tiles' },
      tile('🔎', 'Find it', findGame),
      tile('🐘', 'Move like it', moveGame),
      tile('🙈', "Who's hiding?", hideGame)),
    h('p', { class: 'tv-help' }, 'Tap to answer. Swipe sideways for the next one, up to hear it again, down to show it. Hold the top left corner to go back.'),
    h('button', { class: 'btn soft', onclick: quit }, '🏠 Home'),
    h('div', { class: 'tv-turn' }, 'Turn your phone sideways')));
  if (spoken) say('What shall we play?');
}

function done(quit) {
  const back = () => menu(quit);
  tvScreen('tv-done', back, { tap: back, next: back },
    h('div', { class: 'tv-stars' }, '🌟🌟🌟'), h('h1', {}, 'All done!'));
  say('All done!');
}

function findGame(quit) {
  const targets = shuffle(ITEMS).slice(0, 8);
  const round = (n) => {
    if (n >= targets.length) return done(quit);
    const target = targets[n];
    const cards = findRound(target).map((it) => h('div', { class: 'tv-card', 'data-id': it.id }, picture(it)));
    let solved = false;
    const next = () => round(n + 1);
    tvScreen('tv-find', () => menu(quit), {
      next,
      again: () => say(solved ? target.reveal : target.find),
      tap: async (el) => {
        if (solved) return next();
        const card = el.closest('.tv-card');
        if (!card) return;
        if (card.dataset.id !== target.id) {
          card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
          return say('Try again!');
        }
        solved = true;
        card.classList.add('found');
        cards.forEach((c) => c !== card && c.classList.add('gone'));
        const me = screenId;
        await say(praiseWord());
        if (me === screenId) say(target.reveal);
      },
    }, h('div', { class: 'tv-grid' }, cards), h('div', { class: 'tv-ask' }, target.find));
    say(target.find);
  };
  round(0);
}

function moveGame(quit) {
  const movers = shuffle(ITEMS.filter((i) => i.move)).slice(0, 8);
  const round = (n) => {
    if (n >= movers.length) return done(quit);
    const it = movers[n];
    const view = tvScreen('tv-move', () => menu(quit), {
      next: () => round(n + 1),
      again: () => say(it.move),
      tap: () => {
        if (view.classList.contains('cheer')) return round(n + 1);
        view.classList.add('cheer');
        say(praiseWord());
      },
    }, picture(it, 'tv-full'), h('div', { class: 'tv-ask' }, it.move));
    say(it.move);
  };
  round(0);
}

function hideGame(quit) {
  const hiders = shuffle(ITEMS.filter((i) => i.hides)).slice(0, 6);
  const round = (n) => {
    if (n >= hiders.length) return done(quit);
    const it = hiders[n];
    const tiles = Array.from({ length: 9 }, () => h('div', { class: 'tv-cover' }));
    const ask = h('div', { class: 'tv-ask' }, HIDE_ASK[it.group]);
    let shown = false;
    const reveal = () => {
      if (shown) return;
      shown = true;
      tiles.forEach((t) => t.classList.add('off'));
      ask.textContent = it.reveal;
      say(it.reveal);
    };
    tvScreen('tv-hide', () => menu(quit), {
      next: () => round(n + 1),
      again: () => say(shown ? it.reveal : HIDE_ASK[it.group]),
      reveal,
      tap: (el) => {
        if (shown) return round(n + 1);
        if (!el.classList.contains('tv-cover')) return;
        el.classList.add('off');
        if (tiles.every((t) => t.classList.contains('off'))) reveal();
      },
    }, picture(it, 'tv-full'), h('div', { class: 'tv-covers' }, tiles), ask);
    say(HIDE_ASK[it.group]);
  };
  round(0);
}
