// Full illustrated backgrounds, all drawn here from plain shapes. Original art only.
const maker = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const range = (n) => [...Array(n).keys()];
const spark = (x, y, r, fill, more = '') =>
  `<path transform="translate(${x} ${y}) scale(${r})" fill="${fill}" ${more} d="M0-1Q.12-.12 1 0 .12.12 0 1-.12.12-1 0-.12-.12 0-1Z"/>`;
const grad = (id, stops, way = 'x2="0" y2="1"') =>
  `<linearGradient id="${id}" x1="0" y1="0" ${way}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const glow = (id, stops) =>
  `<radialGradient id="${id}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const box = (fill) => `<rect width="1080" height="1350" fill="${fill}"/>`;
const grain = '<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 -.2"/></filter>';
const grained = (o = 0.18) => `<rect width="1080" height="1350" filter="url(#grain)" opacity="${o}" style="mix-blend-mode:soft-light"/>`;

function stars(n, seed, bottom, fill = '#fff') {
  const r = maker(seed);
  return range(n).map(() => `<circle cx="${r() * 1080}" cy="${r() * bottom}" r="${0.8 + r() * 2}" fill="${fill}" opacity="${0.25 + r() * 0.65}"/>`).join('');
}

function castle() {
  const r = maker(11);
  const tower = (x, w, top, roof, fill, lit = 0) => {
    const left = x - w / 2;
    let out = `<rect x="${left}" y="${top}" width="${w}" height="${1150 - top}" fill="${fill}"/>
      <rect x="${left - 7}" y="${top - 4}" width="${w + 14}" height="16" fill="${fill}"/>
      <path d="M${left - 13} ${top}Q${x - 5} ${top - roof * 0.45} ${x} ${top - roof}Q${x + 5} ${top - roof * 0.45} ${left + w + 13} ${top}Z" fill="${fill}"/>
      <path d="M${x} ${top - roof + 4}v-34l26 10-26 10" fill="${fill}" stroke="${fill}" stroke-width="3"/>`;
    for (let i = 0; i < lit; i++) {
      const wx = x + (w > 60 && i % 2 ? 15 : w > 60 ? -15 : 0), wy = top + 44 + i * 40;
      if (r() < 0.8 && wy < 940 + Math.abs(x - 540) * 0.12) out += `<path d="M${wx - 6} ${wy + 20}v-14a6 6 0 0 1 12 0v14Z" fill="#ffd873" style="filter:drop-shadow(0 0 9px #ffb83d)"/>`;
    }
    return out;
  };
  const wall = (x, w, y, fill) =>
    `<path d="M${x} 1150V${y}${range(Math.floor(w / 24)).map((i) => `h12v${i % 2 ? 0 : 0}v-14h12v14`).join('')}V1150Z" fill="${fill}"/>`;
  const far = '#4a2f74', near = '#140b2e';
  const build = [
    tower(365, 44, 790, 120, far), tower(720, 48, 750, 130, far), tower(610, 40, 690, 120, far), tower(470, 46, 730, 130, far),
    wall(300, 480, 900, near),
    tower(300, 70, 850, 130, near, 5), tower(415, 54, 800, 130, near, 6), tower(540, 92, 660, 200, near, 8),
    tower(655, 52, 790, 130, near, 6), tower(775, 74, 840, 140, near, 5), tower(860, 42, 930, 90, near, 2), tower(222, 42, 940, 90, near, 2),
  ].join('');
  return `<defs>${grad('sky', [[0, '#0d0a2c'], [0.42, '#35206e'], [0.66, '#a44c86'], [0.8, '#ffab6b']])}${glow('halo', [[0, '#ffe9b0', 0.9], [0.5, '#ffb97a', 0.35], [1, '#ffb97a', 0]])}
    ${grad('moon', [[0, '#fff6d6'], [1, '#ffcf87']])}${grad('lake', [[0, '#c0607f'], [0.35, '#3a2168'], [1, '#0f0a2a']])}${grain}<filter id="soft" x="-1" y="-6" width="3" height="13"><feGaussianBlur stdDeviation="16"/></filter></defs>
  ${box('url(#sky)')}${stars(130, 5, 700)}<circle cx="540" cy="780" r="470" fill="url(#halo)"/><circle cx="540" cy="780" r="272" fill="url(#moon)"/>
  <g fill="#f0b873" opacity=".35"><circle cx="440" cy="690" r="40"/><circle cx="660" cy="640" r="24"/><circle cx="700" cy="720" r="13"/><circle cx="400" cy="800" r="20"/></g>
  ${build}
  <path d="M0 1100C130 1040 210 1010 330 1004C460 990 640 990 780 1006C890 1020 980 1060 1080 1090V1160H0Z" fill="${near}"/>
  <rect y="1140" width="1080" height="210" fill="url(#lake)"/>
  <g fill="#ffd89a">${range(7).map((i) => `<rect x="${540 - 170 + i * 10 + r() * 40}" y="${1150 + i * 9}" width="${220 - i * 10 + r() * 60}" height="3" rx="2" opacity="${0.6 - i * 0.035}"/>`).join('')}</g>
  <g filter="url(#soft)" fill="#ffc9b0" opacity=".4"><ellipse cx="180" cy="1130" rx="280" ry="18"/><ellipse cx="860" cy="1136" rx="320" ry="16"/></g>
  <path d="M96 640Q260 480 430 590T760 560T990 520" fill="none" stroke="#ffe7a8" stroke-width="3" stroke-dasharray="1 15" stroke-linecap="round" opacity=".9"/>
  ${spark(990, 520, 40, '#ffe7a8', 'style="filter:drop-shadow(0 0 18px #ffd05a)"')}${grained()}`;
}

function potions() {
  const r = maker(23);
  const bottle = (x, outline, y0, colour, light, name, neckY, id) => {
    const bubbles = range(16).map(() => `<circle cx="${x - 100 + r() * 200}" cy="${y0 + 30 + r() * (1050 - y0)}" r="${3 + r() * 11}" fill="#fff" opacity="${0.15 + r() * 0.35}"/>`).join('');
    return `<ellipse cx="${x}" cy="930" rx="250" ry="280" fill="${colour}" opacity=".26" filter="url(#blur)"/>
    <clipPath id="${id}"><path d="${outline}"/></clipPath><path d="${outline}" fill="#ffffff" fill-opacity=".09"/>
    <g clip-path="url(#${id})"><path d="M${x - 170} ${y0}q42-22 85 0t85 0 85 0 85 0V1100H${x - 170}Z" fill="${colour}"/><path d="M${x - 170} ${y0 + 110}q42-26 85 0t85 0 85 0 85 0V1100H${x - 170}Z" fill="${light}" opacity=".35"/>${bubbles}
    <rect x="${x + 52}" y="600" width="110" height="520" fill="#04121a" opacity=".2"/></g>
    <path d="${outline}" fill="none" stroke="#eafcff" stroke-opacity=".75" stroke-width="5"/>
    <rect x="${x - 36}" y="${neckY - 52}" width="72" height="60" rx="10" fill="#b57b4b"/><rect x="${x - 36}" y="${neckY - 52}" width="24" height="60" rx="10" fill="#d59f6b"/>
    <rect x="${x - 46}" y="${neckY}" width="92" height="20" rx="10" fill="#dff6fa" opacity=".9"/>
    <g transform="rotate(-3 ${x} 960)"><rect x="${x - 88}" y="918" width="176" height="78" rx="8" fill="#f8ecd0"/><rect x="${x - 80}" y="926" width="160" height="62" rx="5" fill="none" stroke="#8d6a3b" stroke-width="2"/>
    <text x="${x}" y="969" text-anchor="middle" font-family="C" font-weight="800" font-size="33" fill="#3b2412">${name}</text></g>`;
  };
  const round = (x, n) => `M${x - 34} ${n}V${n + 90}C${x - 170} ${n + 140} ${x - 165} 1100 ${x - 70} 1100H${x + 70}C${x + 165} 1100 ${x + 170} ${n + 140} ${x + 34} ${n + 90}V${n}Z`;
  const cone = (x, n) => `M${x - 34} ${n}V${n + 130}L${x - 150} 1060Q${x - 160} 1100 ${x - 120} 1100H${x + 120}Q${x + 160} 1100 ${x + 150} 1060L${x + 34} ${n + 130}V${n}Z`;
  const tall = (x, n) => `M${x - 34} ${n}V${n + 60}Q${x - 125} ${n + 90} ${x - 125} ${n + 170}V1070Q${x - 125} 1100 ${x - 95} 1100H${x + 95}Q${x + 125} 1100 ${x + 125} 1070V${n + 170}Q${x + 125} ${n + 90} ${x + 34} ${n + 60}V${n}Z`;
  return `<defs>${grad('room', [[0, '#052328'], [0.6, '#0c4246'], [1, '#03181c']])}<filter id="blur" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="55"/></filter>${grad('wood', [[0, '#6d4326'], [1, '#2a170d']])}${grain}</defs>
  ${box('url(#room)')}
  ${bottle(208, round(208, 690), 840, '#1fc3f0', '#b5f4ff', 'WATER', 690, 'b1')}${bottle(540, cone(540, 590), 800, '#9a5cff', '#f3b7ff', 'SLEEP', 590, 'b2')}${bottle(872, tall(872, 670), 850, '#ffb02e', '#fff0a0', 'STEPS', 670, 'b3')}
  <rect y="1096" width="1080" height="46" fill="url(#wood)"/><rect y="1096" width="1080" height="5" fill="#c58a55"/><rect y="1142" width="1080" height="208" fill="#031417" opacity=".75"/>
  ${range(26).map(() => spark(60 + r() * 960, 500 + r() * 330, 3 + r() * 13, ['#8ff0ff', '#dcb4ff', '#ffe08a'][Math.floor(r() * 3)], `opacity="${0.35 + r() * 0.6}"`)).join('')}${grained()}`;
}

function candles() {
  const spots = [[130, 760, 170], [268, 650, 210], [404, 810, 150], [540, 600, 240], [676, 790, 170], [812, 660, 210], [950, 770, 170]];
  const arch = (x, w, top) => `<path d="M${x} 1210V${top + w / 2}Q${x} ${top + 20} ${x + w / 2} ${top - 30}Q${x + w} ${top + 20} ${x + w} ${top + w / 2}V1210Z" fill="url(#pane)" stroke="#5c3520" stroke-width="10"/><path d="M${x + w / 2} ${top - 30}V1210M${x} ${top + 210}H${x + w}M${x} ${top + 400}H${x + w}" stroke="#5c3520" stroke-width="6"/>`;
  return `<defs>${grad('hall', [[0, '#160a10'], [0.55, '#43201c'], [1, '#160a10']])}${grad('pane', [[0, '#1c2a5e'], [1, '#6b3b57']])}${glow('fire', [[0, '#ffdf8a', 0.75], [0.3, '#ff9d3c', 0.32], [1, '#ff7a1c', 0]])}
   ${grad('wax', [[0, '#fff3cf'], [0.35, '#f2d6a0'], [1, '#a9754e']])}${grad('cold', [[0, '#b9a493'], [1, '#6a5044']])}${grad('flame', [[0, '#fff'], [0.5, '#ffe37a'], [1, '#ff8a1f']])}${grain}</defs>
  ${box('url(#hall)')}<g opacity=".55">${arch(70, 230, 640)}${arch(425, 230, 560)}${arch(780, 230, 640)}</g>
  ${spots.map(([x, y, h], i) => {
    const lit = i < 6;
    return `${lit ? `<circle cx="${x}" cy="${y - 30}" r="250" fill="url(#fire)"/>` : ''}
    <path d="M${x - 27} ${y}Q${x} ${y - 14} ${x + 27} ${y}V${y + h}Q${x} ${y + h + 14} ${x - 27} ${y + h}Z" fill="url(#${lit ? 'wax' : 'cold'})"/>
    ${lit ? `<path d="M${x - 27} ${y}v52q7 18 13 0v-26q6-8 10 0v14q6 10 9 0V${y - 4}Z" fill="#fffaf0" opacity=".85"/>` : ''}
    <path d="M${x} ${y - 4}v-18" stroke="#2a1512" stroke-width="5" stroke-linecap="round"/>
    ${lit ? `<path d="M${x} ${y - 92}C${x + 34} ${y - 48} ${x + 24} ${y - 14} ${x} ${y - 12}C${x - 24} ${y - 14} ${x - 30} ${y - 48} ${x} ${y - 92}Z" fill="url(#flame)" style="filter:drop-shadow(0 0 16px #ffae3d)"/>`
      : `<path d="M${x} ${y - 92}C${x + 34} ${y - 48} ${x + 24} ${y - 14} ${x} ${y - 12}C${x - 24} ${y - 14} ${x - 30} ${y - 48} ${x} ${y - 92}Z" fill="none" stroke="#ffd98a" stroke-width="4" stroke-dasharray="9 8"/>`}
    <text x="${x}" y="1100" text-anchor="middle" font-family="C" font-weight="800" font-size="40" fill="${lit ? '#ffd98a' : '#fff'}">${'MTWTFSS'[i]}</text>`;
  }).join('')}${stars(60, 9, 1200, '#ffd58a')}${grained()}`;
}

const dots = (id, colour, size, r) => `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="${colour}"/></pattern>`;
const rays = (x, y, n, fill) => range(n).map((i) => {
  const a = (i / n) * Math.PI * 2, b = a + Math.PI / n;
  return `<path d="M${x} ${y}L${x + 1700 * Math.cos(a)} ${y + 1700 * Math.sin(a)}L${x + 1700 * Math.cos(b)} ${y + 1700 * Math.sin(b)}Z" fill="${fill}"/>`;
}).join('');

function rooftop() {
  const r = maker(31);
  const city = (y, fill, win, seed) => {
    let x = -20, out = '';
    while (x < 1080) {
      const w = 60 + r() * 90, h = y + r() * 170;
      out += `<rect x="${x}" y="${h}" width="${w + 1}" height="${1350 - h}" fill="${fill}"/>`;
      if (win) for (let wy = h + 22; wy < 1130; wy += 34) for (let wx = x + 14; wx < x + w - 18; wx += 26) if (r() < 0.32) out += `<rect x="${wx}" y="${wy}" width="11" height="17" fill="${win}"/>`;
      x += w;
    }
    return out;
  };
  return `<defs>${grad('dawn', [[0, '#e5202e'], [0.5, '#ff5a2c'], [0.85, '#ffc53d']])}${dots('dot', '#8f0f2c', 20, 5.5)}${grad('fade', [[0, '#fff'], [0.55, '#fff', 0]])}<mask id="m"><rect width="1080" height="1350" fill="url(#fade)"/></mask>${grad('calm', [[0, '#160a26', 0], [0.42, '#160a26'], [1, '#160a26']])}${grad('cape', [[0, '#ffd23f'], [1, '#ff9a1f']], 'x2="1" y2="1"')}</defs>
  ${box('url(#dawn)')}<g opacity=".28">${rays(540, 800, 18, '#ffe27a')}</g><rect width="1080" height="1350" fill="url(#dot)" mask="url(#m)" opacity=".5"/>
  <circle cx="540" cy="800" r="265" fill="#fff0b8"/>${city(850, '#b3263a')}${city(960, '#4b1440', '#ffc53d')}
  <path d="M250 1350V1150H830V1350Z" fill="#160a26"/><rect x="230" y="1128" width="620" height="30" fill="#160a26"/>
  <g>
   <path d="M500 742C470 800 430 900 330 985C300 1010 240 1022 196 1012C250 1052 330 1062 384 1046C420 1080 480 1088 520 1070C566 1090 610 1078 640 1050L598 742Z" fill="url(#cape)" stroke="#160a26" stroke-width="8" stroke-linejoin="round"/>
   <path d="M522 800C500 900 440 990 384 1046M556 800C560 900 540 1000 520 1070" fill="none" stroke="#c9650f" stroke-width="6" stroke-linecap="round"/>
   <path d="M512 1040L496 1130H540L556 1062L580 1130H626L600 1030Z" fill="#160a26"/>
   <circle cx="549" cy="684" r="43" fill="#160a26"/><path d="M528 715h42v36h-42Z" fill="#160a26"/>
   <path d="M470 768Q480 738 528 736H572Q620 738 630 768L634 806Q550 830 466 806Z" fill="#160a26"/>
   <path d="M622 752C680 800 690 850 640 902" fill="none" stroke="#160a26" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/>
   <path d="M520 742Q549 768 580 742" fill="none" stroke="#ffd23f" stroke-width="9"/>
  </g><rect y="1090" width="1080" height="260" fill="url(#calm)"/>`;
}

function squad() {
  const white = '#fff', ink = '#0b1030';
  const icons = [
    `<g transform="rotate(-28)"><rect x="-90" y="-11" width="180" height="22" rx="8" fill="${white}"/><g fill="${white}"><rect x="-84" y="-58" width="30" height="116" rx="9"/><rect x="54" y="-58" width="30" height="116" rx="9"/><rect x="-116" y="-38" width="25" height="76" rx="8"/><rect x="91" y="-38" width="25" height="76" rx="8"/></g></g>`,
    `<path d="M0-104C48-34 74 4 74 42A74 74 0 0 1-74 42C-74 4-48-34 0-104Z" fill="${white}"/><path d="M-40 46A42 42 0 0 0 0 86" fill="none" stroke="#1b9cf2" stroke-width="13" stroke-linecap="round"/>`,
    `<path d="M0-56C-34-84-82-84-108-74V66C-82 56-34 56 0 84C34 56 82 56 108 66V-74C82-84 34-84 0-56Z" fill="${white}"/><path d="M0-50V80M-82-38Q-50-42-26-26M-82-4Q-50-8-26 8M82-38Q50-42 26-26M82-4Q50-8 26 8" stroke="#ffab1a" stroke-width="9" stroke-linecap="round" fill="none"/>`,
    `<path d="M30-98A100 100 0 1 0 98 42A82 82 0 0 1 30-98Z" fill="${white}"/>${spark(62, -40, 32, white)}`,
    `<g fill="${white}"><g transform="translate(-38 26) rotate(-10)"><ellipse cy="-30" rx="33" ry="49"/><ellipse cy="50" rx="24" ry="27"/></g><g transform="translate(46 -30) rotate(12)"><ellipse cy="-30" rx="33" ry="49"/><ellipse cy="50" rx="24" ry="27"/></g></g>`,
  ];
  const names = ['LIFT', 'DRINK', 'READ', 'SLEEP', 'WALK'];
  const tones = [['#ff3b4e', '#b10f38'], ['#29b6ff', '#1157d6'], ['#ffc52e', '#f07d10'], ['#8a5bff', '#4320b8'], ['#23d6a0', '#067a72']];
  return `<defs>${grad('night', [[0, '#101a52'], [1, '#080b24']])}${dots('dot', '#ffffff', 17, 4.2)}${grad('fade', [[0, '#fff', 0], [0.45, '#fff', 0], [1, '#fff']])}<mask id="m"><rect width="1080" height="1350" fill="url(#fade)"/></mask>${tones.map(([a, b], i) => grad('t' + i, [[0, a], [1, b]])).join('')}</defs>
  ${box('url(#night)')}<g opacity=".07">${rays(540, 880, 22, '#fff')}</g>
  ${tones.map((_, i) => {
    const x = 24 + i * 197, d = [40, 0, -34, 0, 40][i], top = 520 + d, low = 1150 + d * 0.4;
    const shape = `M${x + 60} ${top}H${x + 244}L${x + 184} ${low}H${x}Z`;
    const cx = x + 122, cy = (top + low) / 2 - 20;
    return `<path d="${shape}" fill="url(#t${i})" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="${shape}" fill="url(#dot)" mask="url(#m)" opacity=".28"/>
    <g transform="translate(${cx + 6} ${cy + 8}) scale(.72)" opacity=".35" style="filter:brightness(0)">${icons[i]}</g><g transform="translate(${cx} ${cy}) scale(.72)">${icons[i]}</g>
    <text x="${x + 98}" y="${low - 40}" text-anchor="middle" font-family="A" font-size="50" fill="#fff" stroke="${ink}" stroke-width="9" paint-order="stroke" letter-spacing="1">${names[i]}</text>`;
  }).join('')}`;
}

function origin() {
  const burst = (n, a, b, cx, cy) => 'M' + range(n * 2).map((i) => {
    const t = (i / (n * 2)) * Math.PI * 2 - 1.5, q = i % 2 ? b : a * (1 + 0.13 * Math.sin(i * 2.4));
    return `${(cx + q * 1.5 * Math.cos(t)).toFixed(1)} ${(cy + q * Math.sin(t)).toFixed(1)}`;
  }).join('L') + 'Z';
  const deep = range(26).map((i) => `<text x="${540 + 26 - i}" y="${962 + 26 - i}" text-anchor="middle" font-family="A" font-size="270" fill="#11123a" stroke="#11123a" stroke-width="12">DAY 1</text>`).join('');
  return `<defs>${dots('dot', '#0aa5c9', 24, 7)}${dots('dot2', '#ff8a00', 16, 4)}${grad('fade', [[0, '#fff'], [0.7, '#fff', 0]])}${grad('num', [[0, '#fff'], [1, '#d6f7ff']])}<mask id="m"><rect width="1080" height="1350" fill="url(#fade)"/></mask></defs>
  ${box('#5fe0f2')}<g opacity=".5">${rays(540, 860, 20, '#a8f3fb')}</g><rect width="1080" height="1350" fill="url(#dot)" mask="url(#m)" opacity=".55"/>
  <path d="${burst(17, 312, 232, 551, 868)}" fill="#11123a"/><path d="${burst(17, 312, 232, 540, 856)}" fill="#ff2e63" stroke="#11123a" stroke-width="9" stroke-linejoin="round"/><path d="${burst(17, 258, 196, 540, 856)}" fill="#ffd21f" stroke="#11123a" stroke-width="7" stroke-linejoin="round"/><path d="${burst(17, 258, 196, 540, 856)}" fill="url(#dot2)" opacity=".55"/>
  <g transform="rotate(-6 540 880)">${deep}<text x="540" y="962" text-anchor="middle" font-family="A" font-size="270" fill="url(#num)" stroke="#11123a" stroke-width="12" paint-order="stroke">DAY 1</text></g>`;
}

function pixel() {
  const u = 15;
  const sprite = (rows, x, y, map, s = u) => rows.map((row, j) => [...row].map((k, i) => (map[k] ? `<rect x="${x + i * s}" y="${y + j * s}" width="${s + 0.5}" height="${s + 0.5}" fill="${map[k]}"/>` : '')).join('')).join('');
  const bell = [
    '...kkkk..............kkkk...', '...kPpk..............kPpk...', '.kkkPpkkk..........kkkPpkkk.', '.kPkPppkPk........kPkPppkPk.',
    'kkPkPppkPkkkkkkkkkkPkPppkPkk', 'kWPkPppkPkWWWWWWWWkPkPppkPWk', 'kwPkPppkPkwwwwwwwwkPkPppkPwk', 'kkPkPppkPkkkkkkkkkkPkPppkPkk',
    '.kPkPppkPk........kPkPppkPk.', '.kkkPpkkk..........kkkPpkkk.', '...kPpk..............kPpk...', '...kkkk..............kkkk...',
  ];
  const heart = ['.kk.kk.', 'krrkrrk', 'krwrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'];
  const cloud = ['...wwww....', '.wwwwwwww..', 'wwwwwwwwwww', 'vvvvvvvvvvv'];
  const map = { k: '#1c0f3f', P: '#ff9ae0', p: '#f43ea8', W: '#ffffff', w: '#b9c2ea' };
  const r = maker(3);
  return `<defs>${grad('sky', [[0, '#2b1a78'], [0.5, '#7a3fd0'], [0.86, '#ff8fb5']])}</defs>${box('url(#sky)')}
  ${range(46).map(() => { const s = r() < 0.3 ? 9 : 5; return `<rect x="${Math.round(r() * 72) * 15}" y="${Math.round(r() * 52) * 15}" width="${s}" height="${s}" fill="#fff" opacity="${0.4 + r() * 0.6}"/>`; }).join('')}
  ${range(24).map((i) => { const h = [3, 5, 6, 8, 7, 5, 4, 6, 9, 10, 8, 6][i % 12] * 15; return `<rect x="${i * 45}" y="${1125 - h}" width="46" height="${h}" fill="#5a2bb0"/>`; }).join('')}
  <g opacity=".9">${sprite(cloud, 60, 600, { w: '#ffe3f4', v: '#e5a6e0' }, 15)}${sprite(cloud, 855, 540, { w: '#ffe3f4', v: '#e5a6e0' }, 12)}</g>
  ${sprite(heart, 393, 560, { k: '#1c0f3f', r: '#ff3b5c', w: '#fff' }, 12)}${sprite(heart, 498, 560, { k: '#1c0f3f', r: '#ff3b5c', w: '#fff' }, 12)}${sprite(heart, 603, 560, { k: '#1c0f3f', r: '#ff3b5c', w: '#fff' }, 12)}
  <rect x="300" y="1000" width="480" height="15" fill="#1c0f3f" opacity=".35"/>${sprite(bell, 120, 710, map, 30)}
  <rect y="1125" width="1080" height="225" fill="#1c0f3f"/><rect y="1125" width="1080" height="15" fill="#7dffb2"/><rect y="1140" width="1080" height="15" fill="#23c483"/>
  ${range(36).map((i) => (i % 3 ? '' : `<rect x="${i * 30}" y="1155" width="30" height="15" fill="#23c483"/>`)).join('')}`;
}

function orbit() {
  const ring = (rx, ry, w, o) => `<ellipse cx="540" cy="850" rx="${rx}" ry="${ry}" fill="none" stroke="#fff" stroke-width="${w}" opacity="${o}"/>`;
  const rings = ring(400, 104, 3, 0.85) + ring(480, 134, 2, 0.5) + ring(570, 168, 2, 0.28);
  return `<defs>${grad('space', [[0, '#07070f'], [1, '#17102e']])}<radialGradient id="ball" cx=".32" cy=".26" r=".85"><stop offset="0" stop-color="#ffe2b8"/><stop offset=".28" stop-color="#ff8a5c"/><stop offset=".55" stop-color="#d9318f"/><stop offset=".8" stop-color="#4b1d9e"/><stop offset="1" stop-color="#130a3a"/></radialGradient>
  ${glow('halo', [[0, '#ff5aa5', 0.55], [0.55, '#7a37ff', 0.22], [1, '#7a37ff', 0]])}<clipPath id="front"><rect y="850" width="1080" height="500"/></clipPath>
  <filter id="noise" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 .05 0 0 0 1.5 -.62"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
  ${box('url(#space)')}${stars(170, 17, 1350)}<circle cx="540" cy="850" r="560" fill="url(#halo)"/><g transform="rotate(-16 540 850)">${rings}</g>
  <circle cx="540" cy="850" r="262" fill="url(#ball)"/><circle cx="540" cy="850" r="262" fill="#000" filter="url(#noise)" opacity=".5"/>
  <g transform="rotate(-16 540 850)"><g clip-path="url(#front)">${rings}</g>
  <circle cx="860" cy="912" r="34" fill="#ffd36b" style="filter:drop-shadow(0 0 26px #ffb52e)"/><circle cx="300" cy="967" r="17" fill="#8ff5e2" style="filter:drop-shadow(0 0 16px #8ff5e2)"/><circle cx="110" cy="760" r="13" fill="#fff"/></g>`;
}

function glass() {
  const row = (y, label, note, done, x) => `<div class="pill" style="top:${y}px;left:${x}px"><i class="${done ? 'on' : ''}">${done ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</i><b>${label}</b><u>${note}</u></div>`;
  return { svg: `<defs>${grad('base', [[0, '#fff0e6'], [1, '#e6e0ff']])}<filter id="b"><feGaussianBlur stdDeviation="60"/></filter>${grain}</defs>${box('url(#base)')}
   <g filter="url(#b)"><circle cx="230" cy="640" r="230" fill="#ff7a59"/><circle cx="860" cy="620" r="240" fill="#ff4fa3"/><circle cx="520" cy="860" r="260" fill="#7b5cff"/><circle cx="930" cy="1050" r="220" fill="#23b8ff"/><circle cx="130" cy="1060" r="210" fill="#ffc34d"/></g>${grained(0.35)}`,
  html: `<style>.pill{position:absolute;width:800px;height:142px;border-radius:71px;display:flex;align-items:center;gap:30px;padding:0 48px 0 30px;color:#1d1433;background:linear-gradient(120deg,#ffffff9c,#ffffff3d);backdrop-filter:blur(26px) saturate(1.5);border:2px solid #ffffffb8;box-shadow:0 26px 60px #3a14643d,inset 0 2px 10px #ffffffb0}
  .pill i{width:84px;height:84px;border-radius:50%;border:5px solid #1d143366;display:grid;place-items:center}.pill i.on{background:#1d1433;border-color:#1d1433}.pill svg{width:56px}.pill b{font-size:44px;font-weight:800;letter-spacing:-.02em}.pill u{margin-left:auto;text-decoration:none;font-size:30px;font-weight:700;opacity:.72}</style>
  ${row(532, 'Drank water', 'one glass', 1, 90)}${row(704, 'Took the stairs', 'two floors', 1, 190)}${row(876, 'Read a page', 'just one', 1, 90)}${row(1048, 'Slept on time', 'tonight', 0, 190)}` };
}

function sunrise() {
  const floor = 1010;
  const cuts = range(7).map((i) => `<rect x="200" y="${820 + i * 30}" width="680" height="${5 + i * 3.2}" fill="#000"/>`).join('');
  return `<defs>${grad('dusk', [[0, '#12052f'], [0.42, '#5b1377'], [0.76, '#ff4f8b']])}${grad('sun', [[0, '#fff27a'], [0.5, '#ff9d3f'], [1, '#ff2e88']])}${grad('ground', [[0, '#3a0d63'], [1, '#0d0424']])}${grad('calm', [[0, '#0d0424', 0], [0.42, '#0d0424'], [1, '#0d0424']])}${glow('halo', [[0, '#ff8a5c', 0.7], [1, '#ff4f8b', 0]])}<mask id="s"><rect width="1080" height="1350" fill="#fff"/>${cuts}</mask></defs>
  ${box('url(#dusk)')}${stars(110, 41, 640)}<circle cx="540" cy="800" r="520" fill="url(#halo)"/><circle cx="540" cy="800" r="262" fill="url(#sun)" mask="url(#s)"/>
  <path d="M0 ${floor}V900L110 830L190 890L290 800L380 905L440 940L520 ${floor}Z" fill="#2a0a52"/><path d="M1080 ${floor}V880L980 800L900 880L800 830L700 930L640 950L580 ${floor}Z" fill="#2a0a52"/>
  <path d="M0 900L110 830L190 890L290 800L380 905L440 940L520 ${floor}M1080 880L980 800L900 880L800 830L700 930L640 950L580 ${floor}" fill="none" stroke="#ff9ad5" stroke-width="3"/>
  <rect y="${floor}" width="1080" height="${1350 - floor}" fill="url(#ground)"/>
  <g stroke="#ff5fc0" stroke-width="2.5" opacity=".75">${range(31).map((i) => `<path d="M${540 + (i - 15) * 40} ${floor}L${540 + (i - 15) * 230} 1350"/>`).join('')}${range(9).map((i) => `<path d="M0 ${floor + 3 + i * i * 5.2}H1080"/>`).join('')}</g>
  <path d="M526 ${floor}H554L760 1350H320Z" fill="#12052f"/><g fill="#ffe27a">${range(5).map((i) => { const a = floor + 14 + i * i * 15 + i * 12, w = 2 + i * 3, h = 10 + i * 11; return `<path d="M${540 - w} ${a}H${540 + w}L${540 + w * 1.35} ${a + h}H${540 - w * 1.35}Z"/>`; }).join('')}</g><rect y="${floor - 2}" width="1080" height="4" fill="#ffd0ea"/><rect y="1090" width="1080" height="260" fill="url(#calm)"/>`;
}

const dark = { ink: '#ffffff', soft: '#e7e2ff' };
/** Each scene: its picture, colours and headline style. `size` is the largest headline. */
export const scenes = {
  castle: { art: castle, font: 'C', look: { ...dark, ink: '#fff6df', pop: '#ffd873', bg2: '#0f0a2a' } },
  potions: { art: potions, font: 'C', look: { ...dark, ink: '#f4fffb', soft: '#bfe9e4', pop: '#ffd873', bg2: '#031417' } },
  candles: { art: candles, font: 'C', look: { ...dark, ink: '#fff3d8', soft: '#f3cfa0', pop: '#ffb84a', bg2: '#160a10' } },
  rooftop: { art: rooftop, font: 'A', look: { ...dark, soft: '#fff3d6', pop: '#ffe14a', bg2: '#160a26' } },
  squad: { art: squad, font: 'A', look: { ...dark, pop: '#ffc52e', bg2: '#080b24' } },
  origin: { art: origin, font: 'A', look: { ink: '#11123a', soft: '#11123a', pop: '#e0124a', bg2: '#5fe0f2' } },
  pixel: { art: pixel, font: 'P', look: { ...dark, pop: '#7dffb2', bg2: '#1c0f3f' } },
  orbit: { art: orbit, font: 'J', look: { ...dark, soft: '#cfc6ee', pop: '#ffb46b', bg2: '#17102e' } },
  glass: { art: glass, font: 'J', look: { ink: '#1d1433', soft: '#47396b', pop: '#c81e6f', bg2: '#e6e0ff' } },
  sunrise: { art: sunrise, font: 'A', look: { ...dark, soft: '#ffd9ef', pop: '#ffe27a', bg2: '#0d0424' } },
};
