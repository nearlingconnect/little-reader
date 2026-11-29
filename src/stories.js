// Personal stories built from his family and vehicles. Pure module.
// Slots: {child} {p1} {p2} (family members), {v1} {v2} (his vehicles). Slot words count as sight words.
// Each template is checked by tests to decode at its stage, and the picker re-checks against what he knows today.

import { canReadSentence, knowledge } from './phonics.js';

export const FEELINGS = [
  { value: 'happy', label: 'happy', emoji: '😀' },
  { value: 'sad', label: 'sad', emoji: '😢' },
  { value: 'sleepy', label: 'sleepy', emoji: '😴' },
  { value: 'cross', label: 'cross', emoji: '😠' },
];

export const TEMPLATES = [
  {
    id: 'hill', stage: 1, title: 'Up the hill',
    pages: [
      '{child} and {p1} get in the {v1}.',
      'Up, up, up the big hill!',
      'At the top, {child} had a hot bun.',
      '{p1} and {child} sit on a big rug.',
      'The sun is hot. {child} has a hat on.',
      'Back in the {v1}. {child} is in bed. Nap!',
    ],
    questions: [
      { type: 'who', ask: 'Who went up the hill with {child}?', answer: '{p1}' },
      { type: 'choice', ask: 'What did {child} have at the top?', choices: ['a hot bun', 'a big egg', 'a red pen'], answer: 'a hot bun' },
      { type: 'order', ask: 'What happened first, next and last?', pages: [1, 2, 5] },
      { type: 'feel', ask: 'How did {child} feel at the end?', answer: 'sleepy' },
    ],
  },
  {
    id: 'rain', stage: 1, title: 'Rain!',
    pages: [
      '{child} and {p1} got on the {v1}.',
      'Zoom! The {v1} is quick.',
      'Then it began to rain.',
      '{child} got wet feet. Yuck!',
      '{p1} had a coat. {p1} put the coat on {child}.',
      'At the park it got hot. {child} had a hot dog. Yum!',
    ],
    questions: [
      { type: 'who', ask: 'Who had a coat?', answer: '{p1}' },
      { type: 'choice', ask: 'What did the rain do to {child}?', choices: ['wet feet', 'a red hat', 'a big bag'], answer: 'wet feet' },
      { type: 'order', ask: 'What happened first, next and last?', pages: [2, 3, 5] },
      { type: 'feel', ask: 'How did {child} feel with wet feet?', answer: 'sad' },
    ],
  },
  {
    id: 'night', stage: 1, title: 'The night trip',
    pages: [
      'It is night. {child} and {p1} wait for the {v2}.',
      'Toot toot! The {v2} is near.',
      '{child} and {p1} sit in the {v2}.',
      'The moon is high and the light is dim.',
      '{child} has a nap on {p1}.',
      'Get up, {child}! We are back.',
    ],
    questions: [
      { type: 'choice', ask: 'When did they wait?', choices: ['at night', 'in the rain', 'at the park'], answer: 'at night' },
      { type: 'who', ask: 'Who did {child} have a nap on?', answer: '{p1}' },
      { type: 'order', ask: 'What happened first, next and last?', pages: [0, 2, 4] },
      { type: 'feel', ask: 'How did {child} feel on the trip?', answer: 'sleepy' },
    ],
  },
  {
    id: 'frog', stage: 2, title: 'The frog in the pond',
    pages: [
      '{child} and {p1} went to the pond in the {v1}.',
      'A green frog sat on a log.',
      'Jump! Splash! The frog swam off.',
      '{child} said, "Look at the frog!"',
      'Then {child} and {p1} had lunch on the grass.',
      '{child} slept in the {v1} on the trip back.',
    ],
    questions: [
      { type: 'choice', ask: 'Where did the frog sit?', choices: ['on a log', 'in a cup', 'on a bus'], answer: 'on a log' },
      { type: 'who', ask: 'Who went to the pond with {child}?', answer: '{p1}' },
      { type: 'order', ask: 'What happened first, next and last?', pages: [1, 2, 4] },
      { type: 'feel', ask: 'How did {child} feel when the frog jumped?', answer: 'happy' },
    ],
  },
  {
    id: 'truck', stage: 2, title: 'Stuck in the mud',
    pages: [
      'A big truck is stuck in the mud.',
      'Help! The truck can not get out.',
      '{p1} and {child} went to get the {v2}.',
      'The {v2} is strong. It can pull the truck.',
      'Crash! Bang! The truck is out of the mud!',
      '"Thank you, {v2}!" said {child}.',
    ],
    questions: [
      { type: 'choice', ask: 'What got stuck in the mud?', choices: ['a truck', 'a frog', 'a hat'], answer: 'a truck' },
      { type: 'who', ask: 'Who went to get help with {child}?', answer: '{p1}' },
      { type: 'order', ask: 'What happened first, next and last?', pages: [0, 3, 4] },
      { type: 'feel', ask: 'How did {child} feel at the end?', answer: 'happy' },
    ],
  },
  {
    id: 'seaside', stage: 3, title: 'A day at the seaside',
    pages: [
      'One day, {child} and {p1} came to the seaside in the {v1}.',
      'The sea was blue and the sand was hot.',
      '{child} made a huge pile of sand.',
      'A boy came to play. He had a red kite.',
      'The kite flew up high in the sky.',
      'Then it was time to go home.',
    ],
    questions: [
      { type: 'choice', ask: 'What did the boy have?', choices: ['a red kite', 'a blue boat', 'a toy train'], answer: 'a red kite' },
      { type: 'who', ask: 'Who went to the seaside with {child}?', answer: '{p1}' },
      { type: 'order', ask: 'What happened first, next and last?', pages: [2, 4, 5] },
      { type: 'feel', ask: 'How did {child} feel at the seaside?', answer: 'happy' },
    ],
  },
  {
    id: 'birthday', stage: 3, title: 'The birthday cake',
    pages: [
      "It is {p2}'s birthday today!",
      '{child} made a cake with {p1}.',
      'They put six lights on the cake.',
      '{child} sang Happy Birthday!',
      '{p2} blew out the lights.',
      'Then they all had cake. Yum!',
    ],
    questions: [
      { type: 'who', ask: 'Whose birthday was it?', answer: '{p2}' },
      { type: 'choice', ask: 'What did {child} make?', choices: ['a cake', 'a kite', 'a boat'], answer: 'a cake' },
      { type: 'order', ask: 'What happened first, next and last?', pages: [1, 3, 4] },
      { type: 'feel', ask: 'How did {p2} feel?', answer: 'happy' },
    ],
  },
];

const DEFAULT_PEOPLE = ['Mum', 'Dad'];
const DEFAULT_VEHICLES = ['bus', 'van'];

// Fill the slots from his profile. people/vehicles are arrays of names.
export function castFor(profile, rng = Math.random) {
  const people = (profile.people?.length ? profile.people : DEFAULT_PEOPLE).slice();
  const vehicles = (profile.vehicles?.length ? profile.vehicles : DEFAULT_VEHICLES).slice();
  const pick = (arr, avoid) => {
    const opts = arr.filter((x) => x !== avoid);
    return (opts.length ? opts : arr)[Math.floor(rng() * (opts.length || arr.length))];
  };
  const p1 = pick(people);
  const p2 = pick(people.length > 1 ? people : [...people, ...DEFAULT_PEOPLE], p1);
  const v1 = pick(vehicles);
  const v2 = pick(vehicles.length > 1 ? vehicles : [...vehicles, ...DEFAULT_VEHICLES], v1);
  return { child: profile.childName || 'Sam', p1, p2, v1, v2 };
}

export function fill(text, cast) {
  return text.replace(/\{(\w+)\}/g, (_, k) => cast[k] ?? '');
}

export function sightWordsFor(cast) {
  return [cast.child, cast.p1, cast.p2, cast.v1, cast.v2];
}

// Build a story object with filled pages and questions.
export function buildStory(template, cast) {
  return {
    id: template.id,
    title: template.title,
    cast,
    pages: template.pages.map((p) => fill(p, cast)),
    questions: template.questions.map((q) => ({
      ...q,
      ask: fill(q.ask, cast),
      answer: q.answer ? fill(q.answer, cast) : undefined,
      choices: q.type === 'who'
        ? whoChoices(cast, fill(q.answer, cast))
        : q.type === 'feel' ? FEELINGS.map((f) => f.value) : q.choices,
    })),
  };
}

function whoChoices(cast, answer) {
  const names = [...new Set([cast.child, cast.p1, cast.p2, ...DEFAULT_PEOPLE])];
  const others = names.filter((n) => n !== answer).slice(0, 2);
  return [answer, ...others];
}

// Every story whose pages (and text choices) he can read today.
export function readableStories({ stage, introduced, profile, rng = Math.random }) {
  const out = [];
  for (const t of TEMPLATES) {
    if (t.stage > stage) continue;
    const cast = castFor(profile, rng);
    const k = knowledge(stage, introduced, [...sightWordsFor(cast), ...(profile.sight ?? [])]);
    const story = buildStory(t, cast);
    const texts = [...story.pages, ...story.questions.filter((q) => q.type === 'choice').flatMap((q) => q.choices)];
    if (texts.every((s) => canReadSentence(s, k))) out.push(story);
  }
  return out;
}

// Prefer the hardest story he can read, avoiding the last one he had.
export function pickStory({ stage, introduced, profile, lastId, rng = Math.random }) {
  const ok = readableStories({ stage, introduced, profile, rng });
  if (!ok.length) return null;
  const fresh = ok.filter((s) => s.id !== lastId);
  const pool = fresh.length ? fresh : ok;
  const top = Math.max(...pool.map((s) => TEMPLATES.find((t) => t.id === s.id).stage));
  const best = pool.filter((s) => TEMPLATES.find((t) => t.id === s.id).stage === top);
  return best[Math.floor(rng() * best.length)];
}
