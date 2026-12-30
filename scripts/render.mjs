// Draws every poster in queue.json to posters/ (1080 by 1350) and stories/ (1080 by 1920).
// Give ids to draw only those: npm run render -- 01-hello
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { problems, read, root } from './lib.mjs';
import { scenes } from './scenes.mjs';

const data = (path, type) =>
  `data:${type};base64,${readFileSync(root + path).toString('base64')}`;
const escape = (s) =>
  s.replace(/'/g, '’').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const looks = {
  spell: { bg: '#1b1040', bg2: '#33206f', ink: '#f7efdc', soft: '#c9bdf0', pop: '#e8c264', on: '#1b1040' },
  track: { bg: '#2433c9', bg2: '#2433c9', ink: '#ffffff', soft: '#d5daff', pop: '#ffb938', on: '#12173a' },
  iron: { bg: '#15171b', bg2: '#15171b', ink: '#ffffff', soft: '#b9bec8', pop: '#ff7a33', on: '#15171b' },
  aurora: { bg: '#07282e', bg2: '#0f4a50', ink: '#eafff6', soft: '#a9d6cc', pop: '#86ecc4', on: '#07282e' },
  bloom: { bg: '#ffc2a6', bg2: '#ffc2a6', ink: '#43102b', soft: '#6d2a49', pop: '#b3215c', on: '#ffffff' },
};

const star = (x, y, r, fill, glow = 0) =>
  `<path transform="translate(${x} ${y}) scale(${r})" fill="${fill}" d="M0-1Q.12-.12 1 0 .12.12 0 1-.12.12-1 0-.12-.12 0-1Z"${
    glow ? ` style="filter:drop-shadow(0 0 ${glow}px ${fill})"` : ''}/>`;

function art(p, c) {
  if (p.layout === 'sky') {
    const pts = [[170, 640], [360, 520], [560, 640], [770, 500], [920, 690], [700, 840]];
    return `<polyline points="${pts.join(' ')}" fill="none" stroke="${c.soft}" stroke-width="3" opacity=".45"/>` +
      pts.map(([x, y], i) => (i === 3 ? star(x, y, 130, c.pop, 40) : star(x, y, 26, c.soft))).join('') +
      dust(c, [70, 440]);
  }
  if (p.skin === 'spell') return dust(c, p.layout === 'type' ? [180, 1000] : [70, 440]);
  if (p.skin === 'track' || p.skin === 'aurora')
    return [0, 1, 2, 3].map((i) => {
      const r = 470 - i * 82;
      return `<path d="M${540 - r} 0V800A${r} ${r} 0 0 0 ${540 + r} 800V0" fill="none" stroke="${c.ink}" stroke-width="46" opacity=".07"/>`;
    }).join('');
  if (p.skin === 'iron')
    return [0, 1, 2, 3, 4, 5].map((i) =>
      `<path d="M${-200 + i * 300} 1400L${300 + i * 300} -50" stroke="${c.ink}" stroke-width="70" opacity=".035"/>`).join('');
  return [0, 72, 144, 216, 288].map((a) =>
    `<ellipse cx="0" cy="-230" rx="150" ry="240" fill="#fff" opacity=".2" transform="translate(900 1060) rotate(${a})"/>`).join('');
}
function dust(c, clear) {
  let out = '';
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    const x = random() * 1080, y = random() * 1350;
    if (x > 50 && x < 1030 && y > clear[0] && y < clear[1]) continue; // Behind the words.
    out += star(x, y, 4 + random() * 10, i % 4 ? c.soft : c.pop).replace('<path', '<path opacity=".45"');
  }
  return out;
}

// A loose marker line, so the emphasis looks drawn by hand.
const marker = (c) =>
  `<svg class="mark" viewBox="0 0 300 24" preserveAspectRatio="none"><path d="M4 15C70 5 150 6 296 10M22 21C110 13 190 14 262 18" fill="none" stroke="${c.pop}" stroke-width="6" stroke-linecap="round"/></svg>`;

const phone = (screen, cls = '') =>
  `<div class="device ${cls} ${screen}"><img src="${data(`assets/screens/${screen}.png`, 'image/png')}"></div>`;

function page(p, config) {
  const scene = p.layout === 'scene' && scenes[p.scene];
  const c = scene ? { ...scene.look, bg: scene.look.bg2 } : looks[p.skin];
  const drawn = scene ? scene.art() : art(p, c);
  const font = scene ? scene.font : p.skin === 'spell' ? 'C' : 'J';
  const [size, line, gap] = { C: [112, 1.14, '0'], J: [124, 1.02, '-.04em'], A: [168, 1.12, '0'], P: [150, 0.98, '-.01em'] }[font];
  const head = escape(p.headline).replace(/\*(.+?)\*/g, (_, w) => `<em>${w}${scene ? '' : marker(c)}</em>`);
  const phones = p.layout === 'phone' ? phone(p.screen, 'solo')
    : p.layout === 'trio' ? p.screens.map((s, i) => phone(s, 't' + i)).join('') : '';
  return `<!doctype html><style>
@font-face{font-family:J;src:url(${data('assets/fonts/PlusJakartaSans.ttf', 'font/ttf')});font-weight:200 800}
@font-face{font-family:A;src:url(${data('assets/fonts/Anton.ttf', 'font/ttf')})}
@font-face{font-family:P;src:url(${data('assets/fonts/PixelifySans.ttf', 'font/ttf')});font-weight:400 700}
@font-face{font-family:C;src:url(${data('assets/fonts/Cinzel.ttf', 'font/ttf')});font-weight:400 900}
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1350px;overflow:hidden;position:relative;font-family:J;color:${c.ink};background:linear-gradient(${c.bg},${c.bg2})}
svg.art{position:absolute;inset:0}
.copy{position:absolute;left:76px;right:76px;top:84px}
.type .copy{top:84px;height:1000px;display:flex;flex-direction:column;justify-content:center}
h1{font:800 ${p.layout === 'type' ? 190 : 112}px/${p.skin === 'spell' ? 1.14 : 1.03} ${p.skin === 'spell' ? 'C' : 'J'};letter-spacing:${p.skin === 'spell' ? 0 : '-.035em'};text-wrap:balance}
${scene ? `.scene .copy{text-align:center;top:70px}.scene h1{font:${{ A: 400, P: 700 }[font] ?? 800} ${size}px/${line} ${font};letter-spacing:${gap}${font === 'A' ? ';text-transform:uppercase' : ''}}.scene p{margin-top:22px}` : ''}
em{font-style:normal;color:${c.pop};position:relative;white-space:nowrap}
.mark{position:absolute;left:0;bottom:${p.skin === 'spell' ? '-.02em' : '-.13em'};width:100%;height:.17em;overflow:visible}
p{font-weight:600;font-size:${p.layout === 'type' ? 46 : 40}px;line-height:1.3;color:${c.soft};margin-top:${p.layout === 'type' ? 56 : 34}px;text-wrap:balance}
.device{position:absolute;border-radius:74px;padding:14px;background:#08080c;box-shadow:0 40px 90px #0008,0 0 0 2px #ffffff2e}
.device img{display:block;width:100%;border-radius:60px}
.solo.plates img{height:640px;object-fit:cover;object-position:bottom}
.solo{width:600px;left:240px;top:520px;transform:rotate(-3deg)}
.t0,.t2{width:430px;top:620px}.t0{left:20px;transform:rotate(-7deg)}.t2{right:20px;transform:rotate(7deg)}
.t1{width:470px;left:305px;top:540px;z-index:1}
footer{position:absolute;z-index:2;left:0;right:0;bottom:0;padding:${phones ? 120 : 40}px 76px 58px;display:flex;align-items:center;gap:22px;font-weight:700;font-size:31px;
 background:${phones ? `linear-gradient(${c.bg2}00,${c.bg2} 46%)` : 'none'}}
footer img{width:72px;border-radius:18px;box-shadow:0 0 0 3px #ffffff40}footer b{font-weight:800;font-size:38px}footer span{margin-left:auto;color:${c.soft}}
</style><body class="${p.layout}"><svg class="art" width="1080" height="1350">${drawn.svg ?? drawn}</svg>${drawn.html ?? ''}
<div class="copy"><h1>${head}</h1><p>${escape(p.sub)}</p></div>${phones}
<footer><img src="${data('assets/icon.png', 'image/png')}"><b>${escape(config.name)}</b><span>${escape(config.footer)}</span></footer>`;
}

const config = read('config.json');
const only = process.argv.slice(2);
const queue = read('queue.json').filter((p) => !only.length || only.includes(p.id));
for (const folder of ['posters', 'stories']) mkdirSync(root + folder, { recursive: true });

// The poster over a soft, enlarged copy of itself. Instagram covers the top and
// bottom of a story with its own buttons, so nothing important goes there.
const story = (id) => `<!doctype html><style>
*{margin:0}body{width:1080px;height:1920px;overflow:hidden;position:relative;background:#111}
img{position:absolute}.back{inset:-120px;width:1320px;height:2160px;object-fit:cover;filter:blur(60px) brightness(.8)}
.front{left:60px;top:360px;width:960px;border-radius:44px;box-shadow:0 30px 90px #0007}
</style><img class="back" src="${data(`posters/${id}.jpg`, 'image/jpeg')}"><img class="front" src="${data(`posters/${id}.jpg`, 'image/jpeg')}">`;

const browser = await chromium.launch();
try {
  const tab = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const p of queue) {
    const wrong = problems(p);
    if (wrong.length) throw new Error(`${p.id}: ${wrong.join(', ')}`);
    await tab.setViewportSize({ width: 1080, height: 1350 });
    await tab.setContent(page(p, config));
    // Shrinks the headline until the words fit their space.
    const fits = await tab.evaluate(async ({ room }) => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
      const h = document.querySelector('h1');
      const copy = document.querySelector('.copy');
      const used = () => h.offsetHeight + copy.querySelector('p').offsetHeight + 60;
      let size = parseFloat(getComputedStyle(h).fontSize);
      const bad = () => h.scrollWidth > h.clientWidth || used() > room;
      while (bad() && size > 60) h.style.fontSize = (size -= 4) + 'px';
      return !bad();
    }, { room: p.layout === 'type' ? 980 : 410 });
    if (!fits) throw new Error(`${p.id}: the text does not fit`);
    await tab.screenshot({ path: `${root}posters/${p.id}.jpg`, type: 'jpeg', quality: 92 });
    await tab.setViewportSize({ width: 1080, height: 1920 });
    await tab.setContent(story(p.id));
    await tab.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    await tab.screenshot({ path: `${root}stories/${p.id}.jpg`, type: 'jpeg', quality: 90 });
    console.log('drew', p.id);
  }
} finally {
  await browser.close();
}
