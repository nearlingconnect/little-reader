// Collects every line and word the app can say, for tools/voice.py to voice.
// Usage: node tools/voice-texts.mjs > texts.json
// Personal slots ({child}, {p1} ...) are never voiced here: lines are split at them, and names come from the
// parent's recordings or the device voice at runtime. The repo is public, so nothing personal goes in.

import { TEMPLATES, FEELINGS } from '../src/stories.js';
import { BOOKS } from '../src/books.js';
import { EXAMPLES, CLUSTER_WORDS, TRICKY } from '../src/phonics.js';
import { RHYME_FAMILIES, CHAINS, BROADER } from '../src/wordplay.js';
import { LEVELS, question } from '../src/maths.js';
import { MATHS_PROBES, SENTENCE_PROBES } from '../src/placement.js';
import { WORD_PICS } from '../src/practice.js';
import { tvLines } from '../src/tv/data.js';
import { FIXED_LINES, EXTRA_WORDS, voiceKey, voiceWords } from '../src/voicekeys.js';

const lines = new Set();
const words = new Set();
const addLine = (t) => { if (t && voiceKey(t)) lines.add(t.trim()); };
const addWords = (t) => voiceWords(t).forEach((w) => words.add(w));
// Split a template at its slots; each piece is voiced on its own and the names are slotted in between.
const addTemplate = (t) => t.split(/\{\w+\}/).forEach((piece) => addLine(piece));

for (const b of BOOKS) {
  addLine(b.title);
  b.pages.forEach((p) => addLine(p.text));
  (b.talk ?? []).forEach(addLine);
}
for (const t of TEMPLATES) {
  addTemplate(t.title);
  t.pages.forEach(addTemplate);
  for (const q of t.questions) {
    addTemplate(q.ask);
    (q.choices ?? []).forEach(addLine);
  }
}
FEELINGS.forEach((f) => addLine(f.label));
for (const fam of RHYME_FAMILIES) for (const w of fam) addLine(`Which word rhymes with ${w}?`);
CHAINS.flat().forEach(addWords);
for (const b of BROADER) { addLine(b.ask); b.choices.forEach(([, label]) => addLine(label)); }
FIXED_LINES.forEach(addLine);
tvLines().forEach(addLine);
SENTENCE_PROBES.forEach((s) => addLine(typeof s === 'string' ? s : s.text ?? s.sentence));
for (const p of MATHS_PROBES) { addLine(p.prompt); addLine(p.say); }

// Maths prompts carry numbers, so sample each level until no new prompts turn up.
let seed = 1;
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (const level of LEVELS) {
  let dry = 0;
  while (dry < 400) {
    const before = lines.size;
    const q = question(level.id, rng);
    for (const x of [q, q.easier?.()].filter(Boolean)) {
      addLine(x.prompt);
      addLine(x.say);
      (x.choices ?? []).forEach((c) => c.label && addLine(String(c.label)));
    }
    dry = lines.size === before ? dry + 1 : 0;
  }
}

for (const l of lines) addWords(l);
Object.values(EXAMPLES).flat().forEach(addWords);
CLUSTER_WORDS.forEach(addWords);
Object.values(TRICKY).flat().forEach(addWords);
EXTRA_WORDS.forEach(addWords);
Object.keys(WORD_PICS).forEach(addWords);

process.stdout.write(JSON.stringify({ lines: [...lines].sort(), words: [...words].sort() }, null, 1));
