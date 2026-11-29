// App start, home screen and the grown-ups gate.

import { h, show, blobUrl, holdButton, speak } from './ui.js';
import { loadState, protectStorage } from './db.js';
import { buildContext } from './context.js';
import { runSession } from './games/session.js';
import { runPlacement } from './games/placement.js';
import { parentHome } from './parent/parent.js';
import { bookShelf } from './games/books.js';
import { setNameAudio, loadVoiceIndex } from './voice.js';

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

function homeScreen() {
  const st = app.state;
  const name = st.profile.childName;
  const gate = holdButton('Grown-ups (hold)', 3000, () => parentHome(app));
  const ready = Boolean(name);
  show(h('div', { class: 'stage home' },
    st.profile.photo ? h('img', { class: 'home-photo', src: blobUrl(st.profile.photo), alt: '' }) : h('div', { class: 'emoji huge' }, '📚'),
    h('h1', {}, ready ? `Hello, ${name}!` : 'Hello!'),
    ready
      ? h('button', { class: 'btn huge go', onclick: start }, "Let's play!")
      : h('p', { class: 'home-note' }, 'A grown-up needs to set things up first. Hold the Grown-ups button for 3 seconds.'),
    h('button', { class: 'btn big books', onclick: () => bookShelf(() => homeScreen()) }, '📖 Story books'),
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
