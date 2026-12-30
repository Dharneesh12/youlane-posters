// Writes schedule.html: every waiting poster with its date and a caption to copy.
import { writeFileSync } from 'node:fs';
import { captionFor, nextPoster, read, root, today } from './lib.mjs';

const config = read('config.json'), queue = read('queue.json'), posted = read('posted.json');
const escape = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const day = new Date(today(config.timezone) + 'T00:00:00Z');
const taken = new Set(Object.values(posted).map((p) => p.day));
const plan = [];
for (let i = 0; i < 75; i++, day.setUTCDate(day.getUTCDate() + 1)) {
  const date = day.toISOString().slice(0, 10);
  if (taken.has(date)) continue;
  const p = nextPoster(queue, posted, date);
  if (!p) continue;
  posted[p.id] = { day: date };
  plan.push({ p, date, label: day.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) });
}
writeFileSync(root + 'schedule.html', `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Youlane posting plan</title><style>
body{font:17px/1.5 system-ui;margin:0 auto;padding:32px 20px;max-width:860px;background:#f5ead6;color:#231942}
section{display:grid;grid-template-columns:220px 1fr;gap:24px;background:#fffaf0;border-radius:20px;padding:20px;margin:18px 0}
section.done{opacity:.45}img{width:100%;border-radius:12px}h1{margin:0}h2{margin:0}pre{white-space:pre-wrap;font:inherit;font-size:15px}
button{font:inherit;font-weight:700;border:0;border-radius:12px;padding:10px 18px;background:#5b2e91;color:#fff;cursor:pointer}label{margin-left:16px}code{font-size:15px}
@media(max-width:600px){section{grid-template-columns:1fr}}</style>
<h1>Youlane posting plan</h1><p>Schedule each poster for 7:00 pm on its date. Tick it when it is scheduled.</p>
${plan.map(({ p, label }) => `<section data-id="${p.id}"><img src="posters/${p.id}.jpg" alt="${escape(p.alt)}"><div><h2>${label}, 7:00 pm</h2><code>${p.id}.jpg</code><pre>${escape(captionFor(p, config))}</pre><button>Copy caption</button><label><input type="checkbox"> Scheduled</label></div></section>`).join('\n')}
<script>
for (const s of document.querySelectorAll('section')) {
  const box = s.querySelector('input'), button = s.querySelector('button'), key = 'youlane-' + s.dataset.id;
  const show = () => s.classList.toggle('done', box.checked);
  box.checked = localStorage.getItem(key) === '1'; show();
  box.onchange = () => { localStorage.setItem(key, box.checked ? '1' : ''); show(); };
  button.onclick = async () => {
    const text = s.querySelector('pre').textContent;
    try { await navigator.clipboard.writeText(text); }
    catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    button.textContent = 'Copied'; setTimeout(() => (button.textContent = 'Copy caption'), 1500);
  };
}
</script></html>`);
for (const { p, label } of plan) console.log(label.padEnd(24), p.id);
