// First-run placement check, done together with a grown-up (about 5 minutes).

import { h, show, speak } from '../ui.js';
import { kvSet } from '../db.js';
import { DIGRAPH_PROBES, SENTENCE_PROBES, MATHS_PROBES, readingPlacement, mathsPlacement } from '../placement.js';
import { STAGES } from '../phonics.js';
import { LEVELS } from '../maths.js';
import { tenFrameSvg } from '../art.js';
import { choiceScreen } from './session.js';

function readProbe(text, big = true) {
  return new Promise((resolve) => {
    show(h('div', { class: 'stage card-screen' },
      h('p', { class: 'tip' }, 'Grown-up: ask him to read this aloud. Tap whether he read it on his own.'),
      h('div', { class: big ? 'card-big' : 'story-text probe-sentence' }, text),
      h('div', { class: 'parent-row' },
        h('button', { class: 'btn ok', onclick: () => resolve(true) }, '✓ Read it'),
        h('button', { class: 'btn soft', onclick: () => resolve(false) }, 'Not yet'))));
  });
}

export async function runPlacement(ctx, goHome) {
  await new Promise((resolve) => show(h('div', { class: 'stage parent-page' },
    h('h1', {}, 'Placement check'),
    h('p', {}, 'Sit with him for about 5 minutes. He reads some words and sentences aloud, then answers a few number questions.'),
    h('p', {}, 'This sets where the app starts, so it is never too easy. You can change the levels later in Progress.'),
    h('button', { class: 'btn big go', onclick: resolve }, 'Start'))));

  const words = {};
  for (const p of DIGRAPH_PROBES) words[p.word] = await readProbe(p.word);
  const sentences = {};
  for (const s of SENTENCE_PROBES) {
    sentences[s.key] = await readProbe(s.text, false);
    if (!sentences[s.key]) break; // stop at the first sentence he can't read yet
  }
  const reading = readingPlacement(words, sentences);

  const answers = {};
  const noExit = () => null;
  for (const p of MATHS_PROBES) {
    const ok = await choiceScreen({
      prompt: p.say ? 'Find the number you hear' : p.prompt, say: p.say ?? p.prompt,
      visual: p.frame ? tenFrameSvg(p.frame.n, { size: 220, fill: '#e94b3c', ghost: p.frame.ghost }) : '',
      choices: p.choices.map((c) => ({ label: c, value: c })), answer: p.answer, exitBtn: noExit,
    });
    answers[p.level] = ok;
    if (!ok) break;
  }
  const level = mathsPlacement(answers);

  const st = ctx.state;
  st.reading.stage = reading.stage;
  for (const id of reading.known) st.reading.items[id] = { box: 3, last: st.sessionNo };
  st.maths.level = level;
  st.placementDone = true;
  await Promise.all([kvSet('reading', st.reading), kvSet('maths', st.maths), kvSet('placementDone', true)]);

  show(h('div', { class: 'stage parent-page' },
    h('h1', {}, 'All set'),
    h('p', {}, h('strong', {}, 'Reading: '), STAGES.find((s) => s.id === reading.stage).name),
    h('p', {}, h('strong', {}, 'Maths: '), LEVELS.find((l) => l.id === level).name),
    h('p', {}, 'The app moves him up as he gets things right, and back a step if something is too hard.'),
    h('button', { class: 'btn big go', onclick: goHome }, 'Done')));
  speak('All set!');
}
