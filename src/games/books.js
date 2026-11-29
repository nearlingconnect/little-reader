// Story books: a shelf of read-to-me picture books. Each page is read aloud with the words lighting up,
// and he can tap any word to hear it on its own.

import { h, show, speak, stopSpeaking } from '../ui.js';
import { BOOKS, pictureUrl, coverUrl } from '../books.js';
import { voiceWords } from '../voicekeys.js';

const EMOJI = { pip: '🏗️', rosie: '🚌', tug: '⛴️', nell: '🚆', ruby: '🚒', bramble: '🚜' };

// A picture that falls back to the book's cover, then to a coloured panel, while pictures are still being made.
// precache.js (loaded by index.html) lists the files that exist, so missing pictures are never requested.
const HAVE = new Set((globalThis.ASSETS ?? []).map((a) => a.replace(/^\.\//, '')));
const exists = (url) => !HAVE.size || HAVE.has(url.replace(/^\.\//, ''));

function picture(book, src, cls) {
  const url = [src, coverUrl(book)].find(exists);
  if (!url) return h('div', { class: `${cls} book-panel`, style: { background: book.colour } }, h('span', { class: 'emoji' }, EMOJI[book.id] ?? '📖'));
  return h('img', { class: cls, src: url, alt: '', draggable: false });
}

export function bookShelf(onExit) {
  pageToken = null;
  show(h('div', { class: 'stage shelf' },
    h('div', { class: 'shelf-top' },
      h('button', { class: 'btn soft', onclick: () => { stopSpeaking(); onExit(); } }, '🏠 Home'),
      h('h1', {}, 'Story books')),
    h('div', { class: 'shelf-grid' }, BOOKS.map((b) => h('button', {
      class: 'book-tile', style: { borderColor: b.colour }, onclick: () => readBook(b, 0, onExit),
    }, picture(b, coverUrl(b), 'book-cover'), h('span', { class: 'book-title' }, b.title))))));
  speak('Which book shall we read?', { rate: 0.95 });
}

// The words of a page as tappable spans; returns the element and a highlighter for voice word i.
function pageText(text) {
  const spans = [];
  let at = 0;
  const p = h('p', { class: 'book-text' }, text.split(/(\s+)/).map((tok) => {
    if (/^\s*$/.test(tok)) return tok;
    const n = voiceWords(tok).length;
    if (!n) return tok;
    const el = h('span', { class: 'w', onclick: (e) => { e.stopPropagation(); speak(tok); } }, tok);
    spans.push({ el, from: at, to: at + n });
    at += n;
    return el;
  }));
  const mark = (i) => spans.forEach((s) => s.el.classList.toggle('hl', i >= s.from && i < s.to));
  return { p, mark };
}

let pageToken = null;
function readBook(book, i, onExit) {
  const me = (pageToken = {});
  if (i >= book.pages.length) return theEnd(book, onExit);
  const page = book.pages[i];
  const { p, mark } = pageText(page.text);
  const read = async () => { if (pageToken !== me) return; await speak(page.text, { rate: 0.9, onWord: mark }); mark(-1); };
  const go = (n) => { stopSpeaking(); readBook(book, n, onExit); };
  show(h('div', { class: 'stage reader' },
    h('div', { class: 'reader-top' },
      h('button', { class: 'btn soft', onclick: () => { stopSpeaking(); bookShelf(onExit); } }, '📚 Books'),
      h('span', { class: 'page-no' }, `${i + 1} / ${book.pages.length}`)),
    picture(book, pictureUrl(book, i), 'book-pic'),
    p,
    h('div', { class: 'reader-nav' },
      h('button', { class: 'btn nav', disabled: i === 0, onclick: () => go(i - 1), 'aria-label': 'Back a page' }, '◀'),
      h('button', { class: 'btn nav listen', onclick: read, 'aria-label': 'Read it again' }, '🔊'),
      h('button', { class: 'btn nav go', onclick: () => go(i + 1), 'aria-label': 'Next page' }, '▶'))));
  if (i === 0) speak(book.title, { rate: 0.9 }).then(read);
  else read();
}

function theEnd(book, onExit) {
  show(h('div', { class: 'stage story' },
    picture(book, coverUrl(book), 'book-cover big'),
    h('h1', { class: 'story-title' }, 'The End'),
    h('div', { class: 'parent-row' },
      h('button', { class: 'btn big', onclick: () => talkAbout(book, 0, onExit) }, '💬 Talk about it'),
      h('button', { class: 'btn big go', onclick: () => readBook(book, 0, onExit) }, '🔁 Read again'),
      h('button', { class: 'btn big', onclick: () => bookShelf(onExit) }, '📚 Another book'))));
  speak('The End', { rate: 0.9 });
}

// Questions to talk over together after the story: talking about books builds words and understanding.
function talkAbout(book, i, onExit) {
  if (i >= book.talk.length) return theEnd(book, onExit);
  const q = book.talk[i];
  show(h('div', { class: 'stage story' },
    h('div', { class: 'story-kicker' }, 'Talk about it'),
    h('button', { class: 'prompt talk', onclick: () => speak(q) }, q, h('span', { class: 'spk' }, ' 🔊')),
    h('p', { class: 'tip' }, 'Grown-up: chat about it together. There is no wrong answer.'),
    h('button', { class: 'btn big go', onclick: () => talkAbout(book, i + 1, onExit) }, i + 1 < book.talk.length ? 'Next question ▶' : 'Done')));
  speak(q, { rate: 0.9 });
}
