// One daily session: reading cards, a story with questions, maths, word play, then "All done!".

import { h, show, speak, svg, blobUrl, praise, wait, stopSpeaking } from '../ui.js';
import { kvSet } from '../db.js';
import { planCards, recordResult, readingPace, stageMastered, shuffle } from '../scheduler.js';
import { pickStory, FEELINGS } from '../stories.js';
import { voiceWords } from '../voicekeys.js';
import { roundFor, adjustMathsLevel } from '../maths.js';
import { rhymeQuestion, chainQuestion, BROADER } from '../wordplay.js';
import { fillerFor, queueFor, cardContent } from '../context.js';

export async function runSession(ctx, goHome) {
  const st = ctx.state;
  const session = st.sessionNo + 1;
  const tally = { cards: [0, 0], story: [0, 0], questions: [0, 0], maths: [0, 0], play: [0, 0] };
  let quit = false;
  let story = null;
  const exitBtn = () => h('button', { class: 'exit', 'aria-label': 'Stop for today', onclick: () => { quit = true; stopSpeaking(); finish(true); } }, '✕');

  // ---------- 1. reading cards ----------
  const k = ctx.knowledge();
  const cards = planCards({
    queue: queueFor(st.reading.stage), items: st.reading.items, session,
    filler: fillerFor(st.reading.stage), newLimit: readingPace(st.reading.history),
  });
  for (const card of cards) {
    if (quit) return;
    const correct = await readingCard(card, k, exitBtn);
    if (quit) return;
    tally.cards[1]++;
    if (correct) tally.cards[0]++;
    if (queueFor(st.reading.stage).includes(card.id)) recordResult(st.reading.items, card.id, correct, session);
  }

  // His own words (added by a grown-up), with photo and recorded voice: up to 2 a session.
  for (const w of shuffle(st.words).slice(0, 2)) {
    if (quit) return;
    await hisWordCard(w, exitBtn);
  }

  // ---------- 2. story ----------
  story = pickStory({ stage: Math.min(st.reading.stage, 3), introduced: Object.keys(st.reading.items), profile: ctx.profile, lastId: st.reading.lastStory });
  if (story) {
    await storyTitle(story, ctx, exitBtn);
    for (let i = 0; i < story.pages.length; i++) {
      if (quit) return;
      const ok = await storyPage(story, i, ctx, exitBtn);
      tally.story[1]++;
      if (ok) tally.story[0]++;
    }
    const qs = story.questions;
    const picked = [qs.find((q) => q.type === 'choice'), qs.find((q) => q.type === 'order'), qs.find((q) => q.type === (session % 2 ? 'who' : 'feel'))].filter(Boolean);
    for (const q of picked) {
      if (quit) return;
      const ok = await storyQuestion(q, story, ctx, exitBtn);
      tally.questions[1]++;
      if (ok) tally.questions[0]++;
    }
    st.reading.lastStory = story.id;
  }

  // ---------- 3. maths ----------
  if (quit) return;
  await interlude('Number time!', '🔢');
  for (const q of roundFor(st.maths.level, 6)) {
    if (quit) return;
    const ok = await mathsQuestion(q, exitBtn);
    tally.maths[1]++;
    if (ok) tally.maths[0]++;
  }

  // ---------- 4. word play or a song ----------
  if (quit) return;
  await interlude('Word play!', '🎵');
  const songs = st.songs.filter((s) => s.audio);
  if (songs.length && session % 3 === 0) {
    await songTime(songs[session % songs.length], exitBtn);
  } else {
    for (let i = 0; i < 2; i++) {
      const rq = rhymeQuestion(k);
      if (!rq || quit) break;
      const ok = await choiceScreen({ prompt: rq.prompt, say: rq.prompt, choices: rq.choices.map((c) => ({ label: c, value: c })), answer: rq.answer, exitBtn, speakChoice: true });
      tally.play[1]++;
      if (ok) tally.play[0]++;
    }
    const cq = chainQuestion(k);
    if (cq && !quit) await chainScreen(cq, exitBtn);
  }
  if (!quit) {
    const b = BROADER[session % BROADER.length];
    const ok = await choiceScreen({ prompt: b.ask, say: b.ask, exitBtn, answer: b.answer,
      choices: shuffle(b.choices).map(([emoji, label]) => ({ value: label, label, emoji })) });
    tally.play[1]++;
    if (ok) tally.play[0]++;
  }
  if (!quit) finish(false);

  async function finish(early) {
    const readTotal = tally.cards[1] + tally.story[1];
    if (readTotal) st.reading.history = [...st.reading.history, (tally.cards[0] + tally.story[0]) / readTotal].slice(-30);
    if (st.reading.stage < 4 && stageMastered(queueFor(st.reading.stage), st.reading.items)) st.reading.stage++;
    if (tally.maths[1] >= 4) {
      st.maths.history = [...st.maths.history, { level: st.maths.level, correct: tally.maths[0], total: tally.maths[1] }].slice(-60);
      st.maths.level = adjustMathsLevel(st.maths.level, st.maths.history);
    }
    st.sessionNo = session;
    st.sessions = [...st.sessions, { n: session, date: new Date().toISOString(), early, ...tally, story: story?.id ?? null, stage: st.reading.stage, level: st.maths.level }].slice(-200);
    await Promise.all([kvSet('reading', st.reading), kvSet('maths', st.maths), kvSet('sessionNo', st.sessionNo), kvSet('sessions', st.sessions)]);
    if (early) return goHome();
    doneScreen(ctx, goHome);
  }
}

// ---------- screens ----------

function parentButtons(onRead, onHelp) {
  return h('div', { class: 'parent-row' },
    h('button', { class: 'btn ok', onclick: onRead }, '✓ Read it'),
    h('button', { class: 'btn soft', onclick: onHelp }, 'Help me'));
}

function readingCard(card, k, exitBtn) {
  return new Promise((resolve) => {
    const c = cardContent(card.id, k);
    const isSound = card.id[0] === 'g';
    const wordEl = c.word ? h('button', { class: 'card-word', onclick: () => speak(c.word) }, c.word) : null;
    show(
      exitBtn(),
      h('div', { class: 'stage card-screen' },
        card.isNew ? h('div', { class: 'badge' }, 'New!') : null,
        h('button', { class: `card-big ${isSound ? 'sound' : ''}`, onclick: () => speak(c.say) }, c.big),
        wordEl,
        card.isNew ? h('p', { class: 'tip' }, isSound ? 'Grown-up: say the sound together, then read the word.' : 'Grown-up: read it together, then let him try.') : null,
        parentButtons(() => resolve(true), async () => { await speak(c.say); resolve(false); })));
  });
}

function hisWordCard(w, exitBtn) {
  return new Promise((resolve) => {
    show(exitBtn(), h('div', { class: 'stage card-screen' },
      h('div', { class: 'badge' }, 'Your word'),
      w.photo ? h('img', { class: 'story-photo', src: blobUrl(w.photo), alt: '' }) : null,
      h('button', { class: 'card-word', onclick: () => speak(w.name, { audio: w.audio }) }, w.name),
      h('div', { class: 'parent-row' }, h('button', { class: 'btn ok', onclick: () => resolve(true) }, '✓ Read it'),
        h('button', { class: 'btn soft', onclick: async () => { await speak(w.name, { audio: w.audio }); resolve(false); } }, 'Help me'))));
  });
}

function storyTitle(story, ctx, exitBtn) {
  return new Promise((resolve) => {
    show(exitBtn(), h('div', { class: 'stage story' },
      h('div', { class: 'story-kicker' }, 'Story time'),
      h('h1', { class: 'story-title' }, story.title),
      h('p', { class: 'story-star' }, `A story about ${ctx.profile.childName || 'you'}`),
      h('button', { class: 'btn big go', onclick: resolve }, 'Open the book ▶')));
  });
}

function pictureEl(pic) {
  if (!pic) return null;
  if (pic.photo) return h('img', { class: 'story-photo', src: blobUrl(pic.photo), alt: pic.alt });
  return svg(pic.svg, 'story-art');
}

function tappableSentence(text, ctx) {
  const spans = [];
  let at = 0;
  const p = h('p', { class: 'story-text' }, text.split(/(\s+)/).map((tok) => {
    if (/^\s*$/.test(tok)) return tok;
    const clean = tok.replace(/[^A-Za-z'’]/g, '');
    const n = voiceWords(tok).length;
    const el = h('span', { class: 'w', onclick: () => speak(clean, { audio: ctx.record(clean)?.audio }) }, tok);
    spans.push({ el, from: at, to: at + n });
    at += n;
    return el;
  }));
  // Light up word i while it is read aloud (-1 clears).
  p.mark = (i) => spans.forEach((s) => s.el.classList.toggle('hl', i >= s.from && i < s.to));
  return p;
}

function storyPage(story, i, ctx, exitBtn) {
  return new Promise((resolve) => {
    const text = story.pages[i];
    const sentence = tappableSentence(text, ctx);
    show(exitBtn(), h('div', { class: 'stage story' },
      h('div', { class: 'page-no' }, `${i + 1} / ${story.pages.length}`),
      pictureEl(ctx.pictureFor(text)),
      sentence,
      parentButtons(() => resolve(true), async () => { await speak(text, { onWord: sentence.mark }); sentence.mark(-1); resolve(false); })));
  });
}

async function storyQuestion(q, story, ctx, exitBtn) {
  if (q.type === 'order') return orderScreen(q, story, ctx, exitBtn);
  if (q.type === 'feel') {
    return choiceScreen({ prompt: q.ask, say: q.ask, exitBtn, answer: q.answer,
      choices: FEELINGS.map((f) => ({ value: f.value, label: f.label, emoji: f.emoji })) });
  }
  if (q.type === 'who') {
    return choiceScreen({ prompt: q.ask, say: q.ask, exitBtn, answer: q.answer,
      choices: shuffle(q.choices).map((n) => ({ value: n, label: n, photo: ctx.record(n)?.photo })) });
  }
  return choiceScreen({ prompt: q.ask, say: q.ask, exitBtn, answer: q.answer, choices: shuffle(q.choices).map((c) => ({ value: c, label: c })) });
}

// Generic tap-the-answer screen. A miss shows the right answer kindly; no "wrong" sound.
function choiceScreen({ prompt, say, visual = '', choices, answer, exitBtn, speakChoice = false, hidePrompt = false }) {
  return new Promise((resolve) => {
    let tries = 0;
    const btns = choices.map((c) => h('button', {
      class: `choice ${c.svg || c.photo || c.emoji ? 'pic' : ''}`,
      onclick: async (e) => {
        const btn = e.currentTarget;
        if (btns.some((b) => b.disabled)) return;
        tries++;
        if (speakChoice) await speak(c.label);
        if (c.value === answer) {
          btns.forEach((b) => (b.disabled = true));
          await praise(btn);
          await wait(300);
          resolve(tries === 1);
        } else {
          btn.classList.add('dim');
          if (tries >= 2) {
            btns.forEach((b) => (b.disabled = true));
            const right = btns[choices.findIndex((x) => x.value === answer)];
            right.classList.add('right');
            await speak(`It's ${choices.find((x) => x.value === answer).label || 'this one'}.`);
            await wait(600);
            resolve(false);
          }
        }
      },
    },
    c.photo ? h('img', { src: blobUrl(c.photo), alt: '' }) : null,
    c.emoji ? h('span', { class: 'emoji' }, c.emoji) : null,
    c.svg ? svg(c.svg, 'choice-art') : null,
    c.label ? h('span', { class: 'choice-label' }, c.label) : null));
    show(exitBtn(), h('div', { class: 'stage q' },
      h('button', { class: 'prompt', onclick: () => speak(say) }, hidePrompt ? '🔊 Listen' : prompt, hidePrompt ? null : h('span', { class: 'spk' }, ' 🔊')),
      visual ? svg(visual, 'q-visual') : null,
      h('div', { class: 'choices' }, btns)));
    speak(say);
  });
}

// Put three moments of the story in order. Each card has its own 🔊 so listening never counts as a wrong pick.
// After a miss, the card that comes next glows.
function orderScreen(q, story, ctx, exitBtn) {
  return new Promise((resolve) => {
    const correct = q.pages.map((p) => story.pages[p]);
    let picked = [];
    let mistakes = 0;
    const slots = h('div', { class: 'order-slots' }, [1, 2, 3].map((n) => h('div', { class: 'slot' }, h('span', { class: 'slot-n' }, n))));
    const cards = [];
    const hint = () => cards.forEach((c) => c.classList.toggle('glow', c.dataset.text === correct[picked.length]));
    for (const text of shuffle(correct)) {
      const pic = ctx.pictureFor(text);
      const card = h('div', { class: 'order-card', 'data-text': text },
        h('button', {
          class: 'order-pick',
          onclick: async () => {
            if (card.classList.contains('used')) return;
            if (text === correct[picked.length]) {
              picked.push(text);
              card.classList.add('used');
              cards.forEach((c) => c.classList.remove('glow'));
              slots.children[picked.length - 1].append(h('span', { class: 'slot-text' }, text));
              if (picked.length === 3) { await praise(slots); await wait(400); resolve(mistakes === 0); }
            } else {
              mistakes++;
              card.classList.add('shake');
              setTimeout(() => card.classList.remove('shake'), 500);
              hint();
              speak('Hmm, what happened before that?');
            }
          },
        }, pic ? pictureEl(pic) : null, h('span', {}, text)),
        h('button', { class: 'order-say', 'aria-label': 'Hear it', onclick: () => speak(text) }, '🔊'));
      cards.push(card);
    }
    show(exitBtn(), h('div', { class: 'stage q' },
      h('button', { class: 'prompt', onclick: () => speak(q.ask) }, q.ask, h('span', { class: 'spk' }, ' 🔊')),
      slots, h('div', { class: 'order-cards' }, cards)));
    speak(q.ask);
  });
}

async function mathsQuestion(q, exitBtn) {
  const hide = Boolean(q.say);
  const first = await choiceScreen({ prompt: hide ? 'Find the number you hear' : q.prompt, say: q.say ?? q.prompt, visual: q.visual, choices: q.choices, answer: q.answer, exitBtn });
  if (first) return true;
  if (q.easier) {
    const e = q.easier();
    await interlude("Let's try this one.", '👍', 900);
    await choiceScreen({ prompt: e.say ? 'Find the number you hear' : e.prompt, say: e.say ?? e.prompt, visual: e.visual, choices: e.choices, answer: e.answer, exitBtn });
  }
  return false;
}

function chainScreen(cq, exitBtn) {
  return new Promise((resolve) => {
    let i = 0;
    const word = h('div', { class: 'card-big chain' });
    const render = () => {
      const prev = cq.words[i - 1], cur = cq.words[i];
      word.replaceChildren(...cur.split('').map((ch, j) => h('span', { class: prev && prev[j] !== ch ? 'changed' : '' }, ch)));
    };
    const next = () => {
      i++;
      if (i >= cq.words.length) return resolve();
      render();
    };
    render();
    show(exitBtn(), h('div', { class: 'stage card-screen' },
      h('button', { class: 'prompt', onclick: () => speak(cq.prompt) }, cq.prompt, h('span', { class: 'spk' }, ' 🔊')),
      word,
      h('div', { class: 'parent-row' },
        h('button', { class: 'btn ok', onclick: next }, '✓ Read it'),
        h('button', { class: 'btn soft', onclick: async () => { await speak(cq.words[i]); next(); } }, 'Help me'))));
    speak(cq.prompt);
  });
}

function songTime(song, exitBtn) {
  return new Promise((resolve) => {
    show(exitBtn(), h('div', { class: 'stage story' },
      h('div', { class: 'story-kicker' }, 'Sing along!'),
      h('h1', { class: 'story-title' }, song.name),
      h('button', { class: 'btn big go', onclick: () => speak('', { audio: song.audio }) }, '▶ Play the song'),
      h('button', { class: 'btn soft', onclick: resolve }, 'Finished')));
  });
}

function interlude(text, emoji, ms = 1400) {
  show(h('div', { class: 'stage interlude' }, h('div', { class: 'emoji huge' }, emoji), h('h1', {}, text)));
  speak(text, { rate: 1 });
  return wait(ms);
}

function doneScreen(ctx, goHome) {
  const photo = ctx.state.profile.photo;
  show(h('div', { class: 'stage done' },
    photo ? h('img', { class: 'done-photo', src: blobUrl(photo), alt: '' }) : h('div', { class: 'emoji huge' }, '⭐'),
    h('h1', {}, 'All done!'),
    h('p', { class: 'done-sub' }, `Well done, ${ctx.profile.childName || 'superstar'}. See you tomorrow!`),
    h('button', { class: 'btn big', onclick: goHome }, 'Home')));
  speak(`All done! Well done, ${ctx.profile.childName || 'superstar'}!`, { rate: 0.95 });
}

export { choiceScreen, mathsQuestion, storyTitle, storyPage, storyQuestion, interlude };
