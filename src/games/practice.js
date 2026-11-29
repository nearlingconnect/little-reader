// The Words, Numbers and "I can read" categories: free play, 5 questions a round, then a star.
// Free play doesn't change his levels or the progress page; the daily "Let's play!" session does that.

import { h, show, speak, stopSpeaking, praise, wait } from '../ui.js';
import { choiceScreen, mathsQuestion, storyTitle, storyPage, storyQuestion } from './session.js';
import { rhymeQuestion } from '../wordplay.js';
import { readableStories } from '../stories.js';
import { dotsSvg } from '../art.js';
import * as P from '../practice.js';

const ROUND = 5;

const WORD_GAMES = [
  { id: 'find', name: 'Find the word', emoji: '👂', make: (k, r) => P.findWord(k, r) },
  { id: 'match', name: 'Word and picture', emoji: '🖼️', make: (k, r) => P.matchPicture(k, r) },
  { id: 'sentence', name: 'Read a sentence', emoji: '📝', make: (k, r) => P.sentencePicture(k, r) },
  { id: 'build', name: 'Build the word', emoji: '🧱', make: (k, r) => P.buildWord(k, r) },
  { id: 'first', name: 'First sounds', emoji: '🔤', make: (k, r) => P.firstSoundQuestion(k, r) },
  { id: 'rhyme', name: 'Rhymes', emoji: '🎵', make: (k) => { const q = rhymeQuestion(k); return q && { ...q, type: 'rhyme' }; } },
  { id: 'tricky', name: 'Tricky words', emoji: '⭐', make: (k) => P.trickyWord(k) },
];

const NUMBER_GAMES = [
  { id: 'race', name: 'Car race to 20', emoji: '🏁', rounds: 1, make: () => ({ type: 'race' }) },
  { id: 'quick', name: 'Quick look', emoji: '👀', make: (lvl) => P.quickLook(P.ALL_LEVEL_IDS.indexOf(lvl) >= 5 ? 10 : 5) },
  { id: 'count', name: 'Count and tap', emoji: '👆', make: (lvl) => P.countAndTap(P.ALL_LEVEL_IDS.indexOf(lvl) >= 1 ? 15 : 10) },
  ...P.TOPICS.map((t) => ({ id: t.id, name: t.name, emoji: t.emoji, make: (lvl) => ({ type: 'maths', q: P.topicQuestion(t, lvl) }) })),
];

// Graphemes taught most recently, so free play practises what the daily session is teaching.
function recentGraphemes(st) {
  return Object.entries(st.reading.items).filter(([id]) => id.startsWith('g:'))
    .sort((a, b) => (b[1].last ?? 0) - (a[1].last ?? 0)).slice(0, 6).map(([id]) => id.slice(2));
}

function menu(title, games, onPick, onHome, say) {
  show(h('div', { class: 'stage shelf' },
    h('div', { class: 'shelf-top' },
      h('button', { class: 'btn soft', onclick: () => { stopSpeaking(); onHome(); } }, '🏠 Home'),
      h('h1', {}, title)),
    h('div', { class: 'game-grid' }, games.map((g) => h('button', { class: 'game-tile', onclick: () => onPick(g) },
      h('span', { class: 'emoji' }, g.emoji), h('span', { class: 'game-name' }, g.name))))));
  speak(say, { rate: 0.95 });
}

export function wordsMenu(ctx, onHome) {
  const k = ctx.knowledge();
  const recent = recentGraphemes(ctx.state);
  const games = WORD_GAMES.filter((g) => g.make(k, recent));
  menu('Words', games, (g) => playRound(() => g.make(k, recent), () => wordsMenu(ctx, onHome), ctx), onHome, 'Choose a word game.');
}

export function numbersMenu(ctx, onHome) {
  const lvl = ctx.state.maths.level;
  menu('Numbers', NUMBER_GAMES, (g) => playRound(() => g.make(lvl), () => numbersMenu(ctx, onHome), ctx, g.rounds), onHome, 'Choose a number game.');
}

export function storiesMenu(ctx, onHome) {
  const st = ctx.state;
  const stories = readableStories({ stage: Math.min(st.reading.stage, 3), introduced: Object.keys(st.reading.items), profile: ctx.profile });
  menu('I can read', stories.map((s) => ({ id: s.id, name: s.title, emoji: '📖', story: s })),
    (g) => readAlone(ctx, g.story, () => storiesMenu(ctx, onHome)), onHome, 'Which story will you read?');
}

async function readAlone(ctx, story, back) {
  let quit = false;
  const exitBtn = () => h('button', { class: 'exit', 'aria-label': 'Back', onclick: () => { quit = true; stopSpeaking(); back(); } }, '✕');
  await storyTitle(story, ctx, exitBtn);
  for (let i = 0; i < story.pages.length; i++) {
    if (quit) return;
    await storyPage(story, i, ctx, exitBtn);
  }
  for (const q of story.questions) {
    if (quit) return;
    await storyQuestion(q, story, ctx, exitBtn);
  }
  if (!quit) await star(back);
}

async function playRound(make, back, ctx, rounds = ROUND) {
  let quit = false;
  const exitBtn = () => h('button', { class: 'exit', 'aria-label': 'Back', onclick: () => { quit = true; stopSpeaking(); back(); } }, '✕');
  for (let i = 0; i < rounds; i++) {
    if (quit) return;
    const q = make();
    if (!q) break;
    await ask(q, exitBtn, ctx);
  }
  if (!quit) await star(back);
}

async function star(back) {
  show(h('div', { class: 'stage done' }, h('div', { class: 'emoji huge' }, '⭐'), h('h1', {}, 'Well done!'),
    h('button', { class: 'btn big go', onclick: back }, 'Play again')));
  await speak('Well done!', { rate: 0.95 });
}

const bigText = (text, cls = 'big-word') => `<div class="${cls}">${text.replace(/[<>&]/g, '')}</div>`;

function ask(q, exitBtn, ctx) {
  switch (q.type) {
    case 'find':
    case 'tricky':
      return choiceScreen({ prompt: 'Find the word you hear', say: q.say, hidePrompt: true, exitBtn, answer: q.answer,
        choices: q.choices.map((w) => ({ value: w, label: w })) });
    case 'match':
      return choiceScreen({ prompt: 'Read the word. Which picture is it?', say: 'Read the word. Which picture is it?', visual: bigText(q.word), exitBtn,
        answer: q.answer, choices: q.choices.map((c) => ({ ...c, label: '' })) });
    case 'sentence':
      return choiceScreen({ prompt: 'Read the sentence. Which picture is it?', say: 'Read the sentence. Which picture is it?', visual: bigText(q.sentence, 'big-sentence'),
        exitBtn, answer: q.answer, choices: q.choices.map((c) => ({ ...c, label: '' })) });
    case 'first':
      return choiceScreen({ prompt: 'Which picture starts with this sound?', say: 'Which picture starts with this sound?', visual: bigText(q.grapheme, 'big-word sound'),
        exitBtn, answer: q.answer, choices: q.choices.map((c) => ({ ...c, label: '' })) });
    case 'rhyme':
      return choiceScreen({ prompt: q.prompt, say: q.prompt, exitBtn, answer: q.answer, speakChoice: true, choices: q.choices.map((w) => ({ value: w, label: w })) });
    case 'build':
      return buildScreen(q, exitBtn);
    case 'quick':
      return quickScreen(q, exitBtn);
    case 'count':
      return countScreen(q, exitBtn);
    case 'maths':
      return mathsQuestion(q.q, exitBtn);
    case 'race':
      return raceScreen(exitBtn);
    default:
      return Promise.resolve(false);
  }
}

// Build the word: hear it, see its picture, tap the sound tiles in order.
function buildScreen(q, exitBtn) {
  return new Promise((resolve) => {
    let at = 0;
    let misses = 0;
    const slots = h('div', { class: 'build-slots' }, q.tiles.map(() => h('span', { class: 'build-slot' })));
    const tiles = q.choices.map((g) => h('button', {
      class: 'build-tile',
      onclick: async (e) => {
        const el = e.currentTarget;
        if (el.disabled) return;
        if (g === q.tiles[at]) {
          slots.children[at].textContent = g.replace('-e', '_e');
          slots.children[at].classList.add('filled');
          el.disabled = true;
          at++;
          if (at === q.tiles.length) { await praise(slots); await speak(q.word); await wait(300); resolve(misses === 0); }
        } else {
          misses++;
          el.classList.add('shake');
          setTimeout(() => el.classList.remove('shake'), 500);
          // After two misses, show which tile comes next.
          if (misses >= 2) tiles.forEach((t, i) => t.classList.toggle('glow', q.choices[i] === q.tiles[at] && !t.disabled));
        }
      },
    }, g.replace('-e', '_e')));
    show(exitBtn(), h('div', { class: 'stage q' },
      h('button', { class: 'prompt', onclick: () => speak(q.word) }, 'Build the word', h('span', { class: 'spk' }, ' 🔊')),
      h('div', { class: 'emoji huge' }, q.emoji), slots, h('div', { class: 'build-tiles' }, tiles)));
    speak('Build the word.').then(() => speak(q.word));
  });
}

// Quick look: dots for a moment, then hidden, then how many?
async function quickScreen(q, exitBtn) {
  const p = choiceScreen({ prompt: 'Quick! How many dots?', say: 'Quick! How many dots?', visual: dotsSvg(q.n, { size: 220 }), exitBtn,
    answer: q.answer, choices: q.choices.map((n) => ({ value: n, label: n })) });
  const vis = document.querySelector('.q-visual');
  setTimeout(() => { if (vis?.isConnected) vis.style.visibility = 'hidden'; }, 1600);
  return p;
}

// Count and tap: each tap counts one aloud and numbers it; then how many altogether?
function countScreen(q, exitBtn) {
  return new Promise((resolve) => {
    let counted = 0;
    const things = Array.from({ length: q.n }, () => h('button', {
      class: 'count-thing',
      onclick: (e) => {
        const el = e.currentTarget;
        if (el.classList.contains('counted')) return;
        counted++;
        el.classList.add('counted');
        el.append(h('span', { class: 'count-n' }, String(counted)));
        speak(String(counted), { rate: 1 });
        if (counted === q.n) {
          setTimeout(async () => {
            const ok = await choiceScreen({ prompt: 'How many are there?', say: 'How many are there?', exitBtn, answer: q.answer,
              visual: `<div class="count-row">${q.emoji.repeat(q.n)}</div>`, choices: q.choices.map((n) => ({ value: n, label: n })) });
            resolve(ok);
          }, 900);
        }
      },
    }, q.emoji));
    show(exitBtn(), h('div', { class: 'stage q' },
      h('button', { class: 'prompt', onclick: () => speak('Tap each one to count them.') }, 'Tap each one to count them.', h('span', { class: 'spk' }, ' 🔊')),
      h('div', { class: 'count-field' }, things)));
    speak('Tap each one to count them.');
  });
}

// Car race to 20: a number-track board game. Roll the dots, then move one numbered space per tap, saying each number.
// Linear number board games are one of the EEF's recommended ways to build number sense.
function raceScreen(exitBtn) {
  return new Promise((resolve) => {
    let pos = 0;
    let steps = 0;
    const cells = Array.from({ length: 20 }, (_, i) => h('button', { class: 'race-cell', onclick: () => move(i + 1) }, h('span', { class: 'race-n' }, String(i + 1))));
    const car = h('span', { class: 'race-car' }, '🚗');
    const dice = h('div', { class: 'race-dice' });
    const roll = h('button', { class: 'btn big go', onclick: () => {
      steps = 1 + Math.floor(Math.random() * 3);
      dice.innerHTML = dotsSvg(steps, { size: 110 });
      roll.disabled = true;
      cells.forEach((c, i) => c.classList.toggle('next', i === pos));
      speak('Move the car one space at a time.');
    } }, '🎲 Roll');
    const start = h('div', { class: 'race-start' }, car);
    const move = async (n) => {
      if (!steps || n !== pos + 1) return;
      pos = n;
      steps--;
      cells[n - 1].append(car);
      cells.forEach((c, i) => c.classList.toggle('next', steps > 0 && i === pos && pos < 20));
      speak(String(n), { rate: 1 });
      if (pos >= 20) { await wait(600); await praise(cells[19]); resolve(true); return; }
      if (!steps) { roll.disabled = false; dice.innerHTML = ''; }
    };
    show(exitBtn(), h('div', { class: 'stage q' },
      h('button', { class: 'prompt', onclick: () => speak('Roll the dice!') }, 'Race to 20!', h('span', { class: 'spk' }, ' 🔊')),
      h('div', { class: 'race-track' }, start, cells),
      h('div', { class: 'race-bar' }, roll, dice)));
    speak('Roll the dice!');
  });
}
