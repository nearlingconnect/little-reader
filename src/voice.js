// Plays the pre-recorded neural voice (assets/voice, made by tools/voice.py).
// A line is matched to recorded pieces, longest first. Words with no piece (his name, family names) come from the
// parent's recording, then a single-word clip. Returns false when the line can't be voiced well this way,
// so the caller falls back to the device's own voice.

import { voiceKey, voiceWords } from './voicekeys.js';

const BASE = './assets/voice/';
let indexP = null;
let nameAudio = () => null; // word -> Blob of the parent's recording, set by the app
let current = null; // { audio, cancelled }

export function setNameAudio(fn) { nameAudio = fn; }

export function loadVoiceIndex() {
  if (!indexP) {
    indexP = fetch(`${BASE}index.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  }
  return indexP;
}

export function stopVoice() {
  if (current) { current.cancelled = true; current.audio?.pause(); current.end?.(); current = null; }
}

// One audio element for every clip: iPhones only allow sound from an element that a tap has already played.
let player = null;

// A tenth of a second of silence, as a WAV file.
function silence() {
  const n = 800;
  const le = (v, size) => Array.from({ length: size }, (_, i) => String.fromCharCode((v >> (8 * i)) & 255)).join('');
  const head = `RIFF${le(36 + n, 4)}WAVEfmt ${le(16, 4)}${le(1, 2)}${le(1, 2)}${le(8000, 4)}${le(8000, 4)}${le(1, 2)}${le(8, 2)}data${le(n, 4)}`;
  return `data:audio/wav;base64,${btoa(head + String.fromCharCode(128).repeat(n))}`;
}

// Call directly from a tap, before anything is awaited: iPhones only let sound start that way.
export function unlockAudio() {
  player ??= new Audio();
  player.src = silence();
  player.play().catch(() => {});
  window.speechSynthesis?.speak(new SpeechSynthesisUtterance(''));
}

// Split a line into recorded pieces. Exported for tests.
export function planLine(text, index) {
  const words = voiceWords(text);
  const pieces = [];
  let i = 0;
  while (i < words.length) {
    let found = null;
    for (let j = words.length; j > i; j--) {
      const k = words.slice(i, j).join(' ');
      if (index.lines[k]) { found = { kind: 'line', key: k, from: i, count: j - i }; break; }
    }
    if (found) { pieces.push(found); i += found.count; continue; }
    pieces.push({ kind: 'word', key: words[i], from: i, count: 1 });
    i++;
  }
  return pieces;
}

function playUrl(url, run, onTime) {
  return new Promise((resolve) => {
    if (run.cancelled) return resolve(false);
    const a = (player ??= new Audio());
    run.audio = a;
    let raf = 0;
    let done = false;
    const tick = () => { onTime?.(a.currentTime * 1000); raf = requestAnimationFrame(tick); };
    const end = (ok) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      onTime?.(Infinity);
      resolve(ok);
    };
    run.end = () => end(false);
    a.onended = () => end(true);
    a.onerror = () => end(false);
    a.src = url;
    a.play().then(() => { if (onTime && !done) tick(); }).catch(() => end(false));
  });
}

// Speak a line from clips. onWord(i) is called with the index of each word (in voiceWords order) as it's spoken.
export async function speakClips(text, { onWord } = {}) {
  const index = await loadVoiceIndex();
  if (!index || !voiceKey(text)) return false;
  const pieces = planLine(text, index);
  // Each piece needs a source; a gap-filling word must be a name we have audio for or a recorded word.
  const sources = pieces.map((p) => {
    if (p.kind === 'line') return { ...p, url: BASE + 'l/' + index.lines[p.key][0], marks: index.lines[p.key][1] };
    const blob = nameAudio(p.key);
    if (blob) return { ...p, url: URL.createObjectURL(blob), temp: true };
    if (index.words[p.key]) return { ...p, url: BASE + 'w/' + index.words[p.key] };
    return null;
  });
  // Too stitched together (or a word we can't say): let the device read the whole line in one voice.
  const loose = pieces.filter((p) => p.kind === 'word').length;
  if (sources.some((s) => !s) || (pieces.length > 1 && loose > 3)) return false;

  stopVoice();
  const run = { cancelled: false, audio: null };
  current = run;
  for (const s of sources) {
    let next = 0;
    const words = voiceWords(text).slice(s.from, s.from + s.count);
    const onTime = onWord && ((ms) => {
      if (s.kind !== 'line') { if (next === 0) { onWord(s.from); next = 1; } return; }
      // Align the service's word timings to our words in order; extra timings (e.g. split numbers) are skipped.
      while (next < words.length) {
        const m = s.marks.find((mk, n) => n >= next && mk[1] === words[next]) ?? s.marks[next];
        if (!m || m[0] > ms) break;
        onWord(s.from + next);
        next++;
      }
    });
    const ok = await playUrl(s.url, run, onTime);
    if (s.temp) URL.revokeObjectURL(s.url);
    if (!ok) return !run.cancelled ? false : true;
  }
  if (current === run) current = null;
  return true;
}
