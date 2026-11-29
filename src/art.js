// Simple SVG art as strings: vehicles, dots, shapes, clocks. Pure module (works in Node tests).
// Thick dark outlines so everything still reads when printed in black and white.

const S = 'stroke="#1d2433" stroke-width="3" stroke-linejoin="round"';

const wheel = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1d2433"/><circle cx="${x}" cy="${y}" r="${r / 2.6}" fill="#fff"/>`;

const BODIES = {
  car: (c) => `<path d="M8 40 L14 26 Q18 18 30 18 L62 18 Q72 18 78 28 L92 32 Q96 34 96 40 L96 46 L8 46 Z" fill="${c}" ${S}/>
    <path d="M24 28 L30 22 L46 22 L46 30 L24 30 Z M52 22 L64 22 L72 30 L52 30 Z" fill="#dff1ff" ${S}/>${wheel(26, 47)}${wheel(78, 47)}`,
  bus: (c) => `<rect x="6" y="12" width="88" height="34" rx="6" fill="${c}" ${S}/>
    ${[14, 32, 50, 68].map((x) => `<rect x="${x}" y="18" width="14" height="11" rx="2" fill="#dff1ff" ${S}/>`).join('')}
    <rect x="84" y="18" width="8" height="20" fill="#dff1ff" ${S}/>${wheel(24, 47)}${wheel(76, 47)}`,
  train: (c) => `<rect x="30" y="14" width="64" height="30" rx="4" fill="${c}" ${S}/><rect x="6" y="24" width="28" height="20" rx="4" fill="${c}" ${S}/>
    <rect x="12" y="10" width="10" height="14" fill="#1d2433"/><rect x="40" y="20" width="16" height="12" fill="#dff1ff" ${S}/><rect x="66" y="20" width="16" height="12" fill="#dff1ff" ${S}/>
    ${wheel(18, 47, 6)}${wheel(44, 47, 6)}${wheel(66, 47, 6)}${wheel(86, 47, 6)}`,
  truck: (c) => `<rect x="6" y="12" width="56" height="32" rx="3" fill="${c}" ${S}/><path d="M62 22 L80 22 L92 34 L92 44 L62 44 Z" fill="${c}" ${S}/>
    <path d="M68 26 L78 26 L86 34 L68 34 Z" fill="#dff1ff" ${S}/>${wheel(22, 46)}${wheel(44, 46)}${wheel(80, 46)}`,
  digger: (c) => `<rect x="10" y="38" width="56" height="12" rx="6" fill="#1d2433"/><rect x="14" y="18" width="40" height="20" rx="3" fill="${c}" ${S}/>
    <rect x="18" y="8" width="18" height="12" fill="#dff1ff" ${S}/><path d="M52 24 L74 8 L90 26" fill="none" stroke="#1d2433" stroke-width="6" stroke-linecap="round"/>
    <path d="M84 24 L96 30 L90 42 L80 36 Z" fill="${c}" ${S}/>`,
  tractor: (c) => `<rect x="8" y="22" width="58" height="18" rx="3" fill="${c}" ${S}/><rect x="40" y="6" width="24" height="18" fill="#dff1ff" ${S}/>
    <rect x="16" y="12" width="6" height="12" fill="#1d2433"/><circle cx="56" cy="42" r="14" fill="#1d2433"/><circle cx="56" cy="42" r="6" fill="#fff"/>${wheel(18, 46, 8)}`,
  plane: (c) => `<path d="M6 30 Q10 22 22 22 L84 22 Q96 24 96 30 Q96 36 84 38 L22 38 Q10 38 6 30 Z" fill="${c}" ${S}/>
    <path d="M40 30 L58 4 L66 4 L58 30 Z M40 30 L58 56 L66 56 L58 30 Z" fill="${c}" ${S}/><path d="M8 28 L4 12 L14 12 L22 24" fill="${c}" ${S}/>
    ${[66, 74, 82].map((x) => `<circle cx="${x}" cy="28" r="3" fill="#dff1ff" stroke="#1d2433" stroke-width="2"/>`).join('')}`,
  boat: (c) => `<path d="M6 36 L94 36 L82 52 L18 52 Z" fill="${c}" ${S}/><rect x="30" y="20" width="36" height="16" fill="#fff" ${S}/>
    <rect x="36" y="24" width="8" height="7" fill="#dff1ff"/><rect x="52" y="24" width="8" height="7" fill="#dff1ff"/><rect x="44" y="8" width="8" height="12" fill="${c}" ${S}/>`,
};

export const VEHICLE_KINDS = Object.keys(BODIES);
export const COLOURS = { red: '#e94b3c', blue: '#3b7dd8', green: '#3aa655', yellow: '#f5c518', orange: '#f28c28', pink: '#ef7fb0', black: '#40465a', white: '#ffffff' };

export function vehicleSvg(kind = 'car', colour = 'red', size = 100) {
  const c = COLOURS[colour] ?? colour;
  const body = (BODIES[kind] ?? BODIES.car)(c);
  return `<svg viewBox="0 0 100 60" width="${size}" height="${size * 0.6}" role="img" aria-label="${colour} ${kind}">${body}</svg>`;
}

// Guess a drawing for a vehicle word the parent typed ("big red bus" -> bus).
export function kindForWord(word) {
  const w = word.toLowerCase();
  const map = [['bus', 'bus'], ['train', 'train'], ['truck', 'truck'], ['lorry', 'truck'], ['dig', 'digger'], ['excavator', 'digger'],
    ['tractor', 'tractor'], ['plane', 'plane'], ['aeroplane', 'plane'], ['jet', 'plane'], ['boat', 'boat'], ['ship', 'boat'], ['ferry', 'boat']];
  return map.find(([k]) => w.includes(k))?.[1] ?? 'car';
}

// Dice-style dot patterns for quick recognition; bigger numbers use rows of five.
export function dotsSvg(n, { size = 140, fill = '#3b7dd8' } = {}) {
  const pos = {
    1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[25, 25], [50, 50], [75, 75]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[30, 22], [70, 22], [30, 50], [70, 50], [30, 78], [70, 78]],
  };
  if (pos[n]) {
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${n} dots"><rect x="3" y="3" width="94" height="94" rx="14" fill="#fff" ${S}/>${pos[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${fill}" stroke="#1d2433" stroke-width="2"/>`).join('')}</svg>`;
  }
  return tenFrameSvg(n, { size });
}

// Ten-frames: rows of 5, best for seeing bonds to 10 and numbers up to 20.
export function tenFrameSvg(n, { size = 200, fill = '#3b7dd8', ghost = 0 } = {}) {
  const frames = Math.max(1, Math.ceil((n + ghost) / 10));
  const w = 110, h = 48;
  let out = '';
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < 10; i++) {
      const x = 5 + (i % 5) * 20, y = 4 + f * (h + 6) + Math.floor(i / 5) * 20;
      const idx = f * 10 + i;
      out += `<rect x="${x}" y="${y}" width="20" height="20" fill="#fff" stroke="#1d2433" stroke-width="1.5"/>`;
      if (idx < n) out += `<circle cx="${x + 10}" cy="${y + 10}" r="7" fill="${fill}" stroke="#1d2433" stroke-width="1.5"/>`;
      else if (idx < n + ghost) out += `<circle cx="${x + 10}" cy="${y + 10}" r="7" fill="none" stroke="#1d2433" stroke-width="1.5" stroke-dasharray="3 2"/>`;
    }
  }
  const H = frames * (h + 6);
  return `<svg viewBox="0 0 ${w} ${H}" width="${size}" height="${(size * H) / w}" role="img" aria-label="${n} counters">${out}</svg>`;
}

export function shapeSvg(shape, size = 110) {
  const fill = '#f5c518';
  const shapes = {
    circle: `<circle cx="50" cy="50" r="40" fill="${fill}" ${S}/>`,
    square: `<rect x="12" y="12" width="76" height="76" fill="${fill}" ${S}/>`,
    triangle: `<path d="M50 10 L92 88 L8 88 Z" fill="${fill}" ${S}/>`,
    rectangle: `<rect x="6" y="26" width="88" height="48" fill="${fill}" ${S}/>`,
    star: `<path d="M50 6 L62 38 L96 38 L68 58 L78 92 L50 72 L22 92 L32 58 L4 38 L38 38 Z" fill="${fill}" ${S}/>`,
    oval: `<ellipse cx="50" cy="50" rx="44" ry="28" fill="${fill}" ${S}/>`,
    cube: `<path d="M20 34 L54 34 L54 86 L20 86 Z" fill="${fill}" ${S}/><path d="M20 34 L40 16 L74 16 L54 34 Z" fill="#fbe38a" ${S}/><path d="M54 34 L74 16 L74 68 L54 86 Z" fill="#d9a90f" ${S}/>`,
    cylinder: `<path d="M22 22 L22 80 A28 10 0 0 0 78 80 L78 22" fill="${fill}" ${S}/><ellipse cx="50" cy="22" rx="28" ry="10" fill="#fbe38a" ${S}/>`,
    sphere: `<circle cx="50" cy="50" r="40" fill="${fill}" ${S}/><ellipse cx="50" cy="50" rx="40" ry="12" fill="none" stroke="#1d2433" stroke-width="2" stroke-dasharray="4 3"/><circle cx="36" cy="34" r="8" fill="#fff" opacity=".6"/>`,
    cone: `<path d="M50 8 L80 80 A30 10 0 0 1 20 80 Z" fill="${fill}" ${S}/>`,
  };
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${shape}">${shapes[shape]}</svg>`;
}

export function clockSvg(hour, size = 200) {
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i + 1) * 30 * Math.PI / 180;
    return `<text x="${50 + 36 * Math.sin(a)}" y="${54 + -36 * Math.cos(a)}" font-size="10" text-anchor="middle" font-family="Andika, sans-serif" fill="#1d2433">${i + 1}</text>`;
  }).join('');
  const ha = (hour % 12) * 30;
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${hour} o'clock">
    <circle cx="50" cy="50" r="46" fill="#fff" ${S}/>${ticks}
    <line x1="50" y1="50" x2="50" y2="14" stroke="#3b7dd8" stroke-width="3" stroke-linecap="round"/>
    <line x1="50" y1="50" x2="${50 + 22 * Math.sin(ha * Math.PI / 180)}" y2="${50 - 22 * Math.cos(ha * Math.PI / 180)}" stroke="#1d2433" stroke-width="5" stroke-linecap="round"/>
    <circle cx="50" cy="50" r="3" fill="#1d2433"/></svg>`;
}

export function iconSvg(size = 512) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}">
    <rect width="100" height="100" rx="22" fill="#3b7dd8"/>
    <text x="50" y="52" font-family="Andika, sans-serif" font-size="34" font-weight="700" text-anchor="middle" fill="#fff">Aa</text>
    <text x="50" y="84" font-family="Andika, sans-serif" font-size="24" font-weight="700" text-anchor="middle" fill="#f5c518">1 2 3</text></svg>`;
}
