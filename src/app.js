// App start, home screen and the grown-ups gate.

import { h, show, blobUrl, holdButton, speak } from './ui.js';
import { loadState, protectStorage } from './db.js';
import { buildContext } from './context.js';
import { runSession } from './games/session.js';
import { runPlacement } from './games/placement.js';
import { parentHome } from './parent/parent.js';
import { bookShelf } from './games/books.js';
import { wordsMenu, numbersMenu, storiesMenu } from './games/practice.js';
import { setNameAudio, loadVoiceIndex } from './voice.js';
import { tvHome } from './tv/screens.js';

const app = {
  state: null,
  ctx: null,
  refresh() {
    this.ctx = buildContext(this.state);
    setNameAudio((w) => this.ctx.record(w)?.audio ?? null);
  },
  home() { homeScreen(); },
  placement() { runPlacement(this.ctx, () => homeScreen()); },
};
window.littleReader = app; // handy for debugging on the device

const back = () => homeScreen();
const cat = (emoji, label, colour, onclick) => h('button', { class: 'cat-tile', style: { borderColor: colour }, onclick },
  h('span', { class: 'emoji' }, emoji), h('span', { class: 'cat-name' }, label));

function homeScreen() {
  const st = app.state;
  const name = st.profile.childName;
  const gate = holdButton('Grown-ups (hold)', 3000, () => parentHome(app));
  const ready = Boolean(name);
  show(h('div', { class: 'stage home' },
    st.profile.photo ? h('img', { class: 'home-photo', src: blobUrl(st.profile.photo), alt: '' }) : h('div', { class: 'emoji huge' }, '📚'),
    h('h1', {}, ready ? `Hello, ${name}!` : 'Hello!'),
    ready
      ? h('button', { class: 'btn huge go play', onclick: start }, "Let's play!", h('span', { class: 'play-sub' }, 'Words, numbers and a story'))
      : h('p', { class: 'home-note' }, 'A grown-up needs to set things up first. Hold the Grown-ups button for 3 seconds. You can play the games below now.'),
    h('div', { class: 'cat-grid' },
      cat('🔤', 'Words', '#3b7dd8', () => wordsMenu(app.ctx, back)),
      cat('🔢', 'Numbers', '#3aa655', () => numbersMenu(app.ctx, back)),
      cat('📖', 'I can read', '#f28c28', () => storiesMenu(app.ctx, back)),
      cat('📚', 'Read to me', '#7b4fc9', () => bookShelf(back)),
      cat('📺', 'TV time', '#e94b3c', () => tvHome(back))),
    h('div', { class: 'home-foot' }, gate)));
  if (ready) speak(`Hello, ${name}!`, { audio: null, rate: 0.95 });
}

function start() {
  if (!app.state.placementDone) return app.placement();
  runSession(app.ctx, () => reloadHome());
}

async function reloadHome() {
  app.state = await loadState();
  app.refresh();
  homeScreen();
}

async function boot() {
  app.state = await loadState();
  app.refresh();
  protectStorage().catch(() => {});
  loadVoiceIndex();
  homeScreen();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

boot().catch((e) => {
  document.getElementById('app').textContent = `Something went wrong starting the app: ${e.message}`;
});
