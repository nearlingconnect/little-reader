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
function pickVoice() {
  if (voice || !window.speechSynthesis) return voice;
  const vs = speechSynthesis.getVoices();
  voice = vs.find((v) => v.lang === 'en-GB') ?? vs.find((v) => v.lang?.startsWith('en')) ?? null;
  return voice;
}
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { voice = null; pickVoice(); };

export function stopSpeaking() {
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  if (window.speechSynthesis) speechSynthesis.cancel();
}

// Speak text, or play a parent's recording when one is given. Resolves when finished.
export function speak(text, { audio = null, rate = 0.85 } = {}) {
  stopSpeaking();
  return new Promise((resolve) => {
    if (audio) {
      currentAudio = new Audio(blobUrl(audio));
      currentAudio.onended = resolve;
      currentAudio.onerror = resolve;
      currentAudio.play().catch(resolve);
      return;
    }
    if (!window.speechSynthesis || !text) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = rate;
    const v = pickVoice();
    if (v) u.voice = v;
    u.onend = resolve;
    u.onerror = resolve;
    speechSynthesis.speak(u);
    setTimeout(resolve, 8000); // never hang if the speech engine stays silent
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
