// Printables for a black-and-white A4 printer: story books, sound and word cards, number bonds, 1-100 grid.

import { h, show, blobUrl, svg } from '../ui.js';
import { readableStories } from '../stories.js';
import { stageQueue } from '../phonics.js';
import { tenFrameSvg } from '../art.js';
import { buildContext, cardContent } from '../context.js';
import { parentHome } from './parent.js';

export function printables(app) {
  const ctx = buildContext(app.state);
  const stories = readableStories({ stage: Math.min(app.state.reading.stage, 3), introduced: Object.keys(app.state.reading.items), profile: ctx.profile });
  show(h('div', { class: 'stage parent-page' },
    h('div', { class: 'parent-top' }, h('h1', {}, 'Printables'), h('button', { class: 'btn soft', onclick: () => parentHome(app) }, '← Grown-ups')),
    h('p', { class: 'hint' }, 'Everything prints on A4 and is designed for a black-and-white printer. In the print screen, choose your printer and keep the paper size A4.'),
    h('h2', {}, 'Story books'),
    h('p', { class: 'hint' }, 'Prints on 4 landscape sheets. Cut each sheet in half, stack the pages in order and staple on the left.'),
    h('div', { class: 'tiles' }, stories.map((s) => h('button', { class: 'tile', onclick: () => preview(app, `Story book: ${s.title}`, storyBook(s, ctx), 'book') }, h('strong', {}, s.title), h('span', {}, `${s.pages.length} pages`)))),
    h('h2', {}, 'Cards'),
    h('div', { class: 'tiles' },
      h('button', { class: 'tile', onclick: () => preview(app, 'Sound and word cards', soundCards(app.state, ctx), 'cards') }, h('strong', {}, 'Sound and word cards'), h('span', {}, 'What he is learning now')),
      h('button', { class: 'tile', onclick: () => preview(app, 'Number bond cards', bondCards(), 'cards') }, h('strong', {}, 'Number bond cards'), h('span', {}, 'Ways to make 5 and 10')),
      h('button', { class: 'tile', onclick: () => preview(app, '1 to 100 grid', grid100(), 'grid') }, h('strong', {}, '1 to 100 grid'), h('span', {}, 'For counting and spotting patterns')))));
}

function preview(app, title, sheets, kind) {
  show(
    h('div', { class: 'no-print print-bar' },
      h('button', { class: 'btn soft', onclick: () => printables(app) }, '← Printables'),
      h('strong', {}, title),
      h('button', { class: 'btn go', onclick: () => window.print() }, 'Print')),
    h('div', { class: `print-root ${kind}` }, sheets));
}

function picture(text, ctx) {
  const pic = ctx.pictureFor(text);
  if (!pic) return null;
  return pic.photo ? h('img', { class: 'pb-photo', src: blobUrl(pic.photo), alt: '' }) : svg(pic.svg, 'pb-art');
}

function storyBook(story, ctx) {
  const halves = [
    h('div', { class: 'half cover' }, h('h1', {}, story.title), h('p', {}, `A story about ${story.cast.child}`), picture(story.cast.child, ctx)),
    ...story.pages.map((p, i) => h('div', { class: 'half' }, picture(p, ctx), h('p', { class: 'pb-text' }, p), h('span', { class: 'pb-no' }, i + 1))),
    h('div', { class: 'half questions' }, h('h2', {}, 'Talk about it'),
      h('ol', {}, story.questions.filter((q) => q.type !== 'order').map((q) => h('li', {}, q.ask))),
      h('p', { class: 'small' }, 'Ask him, then let him find the page that shows the answer.')),
  ];
  const sheets = [];
  for (let i = 0; i < halves.length; i += 2) sheets.push(h('section', { class: 'sheet landscape' }, halves[i], halves[i + 1] ?? h('div', { class: 'half' })));
  return sheets;
}

function chunk(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

function soundCards(st, ctx) {
  const k = ctx.knowledge();
  const queue = stageQueue(st.reading.stage);
  const ids = [...queue.filter((id) => st.reading.items[id]), ...queue.filter((id) => !st.reading.items[id]).slice(0, 4)];
  const cards = ids.map((id) => {
    const c = cardContent(id, k);
    return h('div', { class: 'pcard' }, h('div', { class: 'pc-big' }, c.big), c.word ? h('div', { class: 'pc-word' }, c.word) : null);
  });
  if (!cards.length) cards.push(h('div', { class: 'pcard' }, h('div', { class: 'pc-word' }, 'All sounds learned!')));
  return chunk(cards, 12).map((c) => h('section', { class: 'sheet portrait' }, h('div', { class: 'card-grid' }, c)));
}

function bondCards() {
  const cards = [];
  for (const total of [5, 10]) {
    for (let a = 0; a <= total; a++) {
      cards.push(h('div', { class: 'pcard bond' },
        svg(tenFrameSvg(a, { size: 180, fill: '#555', ghost: total - a }), 'pc-art'),
        h('div', { class: 'pc-sum' }, `${a} + ☐ = ${total}`)));
    }
  }
  return chunk(cards, 12).map((c) => h('section', { class: 'sheet portrait' }, h('div', { class: 'card-grid' }, c)));
}

function grid100() {
  const rows = chunk(Array.from({ length: 100 }, (_, i) => i + 1), 10);
  return [h('section', { class: 'sheet portrait' },
    h('h1', { class: 'grid-title' }, '1 to 100'),
    h('table', { class: 'grid100' }, rows.map((r) => h('tr', {}, r.map((n) => h('td', { class: n % 10 === 0 ? 'ten' : '' }, n))))))];
}
