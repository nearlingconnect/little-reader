import { speakClips, stopVoice } from './voice.js';

// Small DOM helpers, speech and media playback.

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export function show(...nodes) {
  const root = document.getElementById('app');
  stopSpeaking();
  root.replaceChildren(...nodes.flat().filter(Boolean));
  root.scrollTop = 0;
  window.scrollTo(0, 0);
}

// Blob URLs are cached per Blob so photos don't flicker or leak.
const urls = new WeakMap();
export function blobUrl(blob) {
  if (!blob) return null;
  if (!urls.has(blob)) urls.set(blob, URL.createObjectURL(blob));
  return urls.get(blob);
}

let currentAudio = null;
let voice = null;
// Prefer Google's British voice (much less robotic on Android), then any British voice, then any English one.
function pickVoice() {
  if (voice || !window.speechSynthesis) return voice;
  const vs = speechSynthesis.getVoices();
  const gb = vs.filter((v) => /en[-_]GB/i.test(v.lang));
  voice = gb.find((v) => /google/i.test(v.name)) ?? gb.find((v) => !v.localService) ?? gb[0]
    ?? vs.find((v) => v.lang?.startsWith('en')) ?? null;
  return voice;
}
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { voice = null; pickVoice(); };

let speakId = 0;
export function stopSpeaking() {
  speakId++;
  stopVoice();
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  if (window.speechSynthesis) speechSynthesis.cancel();
}

// Speak text, or play a parent's recording when one is given. Resolves when finished.
// The recorded neural voice is used when it covers the line; otherwise the device's voice reads it.
// onWord(i) highlights word i (in voiceWords order) as it is spoken, where the voice can tell us.
export async function speak(text, { audio = null, rate = 0.85, onWord = null } = {}) {
  stopSpeaking();
  const id = speakId;
  if (audio) {
    return new Promise((resolve) => {
      currentAudio = new Audio(blobUrl(audio));
      currentAudio.onended = resolve;
      currentAudio.onerror = resolve;
      currentAudio.play().catch(resolve);
    });
  }
  if (!text) return;
  if (await speakClips(text, { onWord })) return;
  if (id !== speakId) return; // something else started speaking meanwhile
  return deviceSpeak(text, rate, onWord);
}

function deviceSpeak(text, rate, onWord) {
  return new Promise((resolve) => {
    if (!window.speechSynthesis) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = rate;
    const v = pickVoice();
    if (v) u.voice = v;
    if (onWord) {
      // Word boundaries give a character offset; count the words before it.
      u.onboundary = (e) => { if (e.name === 'word' || e.name === undefined) onWord(text.slice(0, e.charIndex).split(/[\s-]+/).filter((w) => /[a-z0-9]/i.test(w)).length); };
    }
    u.onend = resolve;
    u.onerror = resolve;
    speechSynthesis.speak(u);
    setTimeout(resolve, Math.max(8000, text.length * 120)); // never hang if the speech engine stays silent
  });
}

export function svg(markup, cls = 'art') {
  return h('div', { class: cls, html: markup });
}

export function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// A gentle "yes" flash on the element that was tapped.
export async function praise(el, words = ['Yes!', 'Well done!', 'Brilliant!', 'Great reading!']) {
  el?.classList.add('right');
  const w = words[Math.floor(Math.random() * words.length)];
  await speak(w, { rate: 1 });
}

// Press and hold for `ms` to activate (used for the grown-ups gate).
export function holdButton(label, ms, onDone, cls = 'gate') {
  let timer = null;
  const btn = h('button', { class: cls, type: 'button' }, h('span', { class: 'fill' }), h('span', { class: 'label' }, label));
  const start = (e) => {
    e.preventDefault();
    btn.classList.add('holding');
    timer = setTimeout(() => { btn.classList.remove('holding'); onDone(); }, ms);
  };
  const stop = () => { clearTimeout(timer); btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('pointercancel', stop);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.style.setProperty('--hold', `${ms}ms`);
  return btn;
}

export function toast(msg) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 3200);
}
