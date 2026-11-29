// Joins the stored state into what the games need: names for stories, and photos/recordings for words.

import { kindForWord, vehicleSvg } from './art.js';
import { PHASE2, PHASE3, PHASE5, TRICKY, CLUSTER_WORDS, EXAMPLES, knowledge, canRead, stageQueue } from './phonics.js';

export function buildContext(state) {
  const profile = {
    childName: state.profile.childName || '',
    people: state.people.map((p) => p.name),
    vehicles: state.vehicles.map((v) => v.name),
    sight: state.words.map((w) => w.name),
  };
  const records = [...state.people, ...state.vehicles.map((v) => ({ ...v, vehicle: true })), ...state.words];
  if (profile.childName) records.push({ name: profile.childName, photo: state.profile.photo, audio: state.profile.audio, child: true });
  const byName = new Map(records.map((r) => [r.name.toLowerCase(), r]));

  return {
    state,
    profile,
    name: profile.childName || 'you',
    record: (name) => byName.get(String(name).toLowerCase()) ?? null,
    // The first person or vehicle named in a sentence, for the picture on a story page.
    pictureFor(text) {
      const lower = text.toLowerCase();
      let best = null, at = Infinity;
      for (const r of records) {
        const i = lower.search(new RegExp(`\\b${escapeRe(r.name.toLowerCase())}\\b`));
        if (i >= 0 && i < at && (r.photo || r.vehicle)) { best = r; at = i; }
      }
      if (!best) return null;
      if (best.photo) return { photo: best.photo, alt: best.name };
      return { svg: vehicleSvg(kindForWord(best.name), best.colour || 'red', 260), alt: best.name };
    },
    knowledge() {
      const r = state.reading;
      return knowledge(r.stage, Object.keys(r.items), [profile.childName, ...profile.people, ...profile.vehicles, ...profile.sight]);
    },
  };
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Known items from earlier stages, used as warm-up cards.
export function fillerFor(stage) {
  if (stage === 1) return [...PHASE2.map((g) => `g:${g}`), ...TRICKY[2].map((t) => `t:${t}`)];
  if (stage === 2) return [...PHASE3.map((g) => `g:${g}`), ...TRICKY[3].map((t) => `t:${t}`)];
  if (stage === 3) return [...CLUSTER_WORDS.map((w) => `w:${w}`), ...TRICKY[4].map((t) => `t:${t}`)];
  return [...PHASE5.map((g) => `g:${g}`), ...TRICKY[5].map((t) => `t:${t}`), ...PHASE3.map((g) => `g:${g}`)];
}

export function queueFor(stage) {
  return stageQueue(stage);
}

// What a card shows: the sound or word, plus an example word he can read with it.
export function cardContent(id, k) {
  const kind = id[0], val = id.slice(2);
  if (kind !== 'g') return { big: val, word: null, say: val };
  const withThis = { ...k, graphemes: new Set([...k.graphemes, val]) };
  const ex = (EXAMPLES[val] ?? []).find((w) => canRead(w, withThis)) ?? EXAMPLES[val]?.[0] ?? null;
  return { big: val.replace('-e', '_e'), word: ex, say: ex ?? val };
}
