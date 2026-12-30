import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { scenes } from './scenes.mjs';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const read = (name) => JSON.parse(readFileSync(root + name, 'utf8'));
export const write = (name, data) =>
  writeFileSync(root + name, JSON.stringify(data, null, 2) + '\n');

export const layouts = ['phone', 'type', 'sky', 'trio', 'scene'];
export const skins = ['spell', 'track', 'iron', 'aurora', 'bloom'];
export const screens = [
  'today', 'track', 'iron', 'aurora', 'bloom', 'gym', 'workout', 'plates', 'plans',
  'move', 'run', 'heatmap', 'notes', 'breathe', 'awards', 'ideas',
];

/** Today's date, such as 2027-01-01, in the brand's time zone. */
export const today = (zone, now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(now);

/** Dated posters go first while their dates last, then the rest in order. */
export function nextPoster(queue, posted, day) {
  const ready = queue.filter(
    (p) => !posted[p.id] && (!p.from || p.from <= day) && (!p.until || p.until >= day),
  );
  return ready.find((p) => p.from) ?? ready[0];
}

/** What goes out next: the latest poster as a story, or else a new poster. */
export function nextTurn(queue, posted, day) {
  const waiting = queue.find((p) => posted[p.id] && !posted[p.id].story);
  if (waiting) return { kind: 'story', poster: waiting };
  const poster = nextPoster(queue, posted, day);
  return poster && { kind: 'post', poster };
}

/** Notes a finished turn in what posted.json holds. */
export function remember(posted, { kind, poster, media }, now, zone) {
  posted[poster.id] = kind === 'post'
    ? { day: today(zone, now), at: now.toISOString(), media }
    : { ...posted[poster.id], storyAt: now.toISOString(), story: media };
}

export function captionFor(poster, config) {
  const tags = [...new Set([...config.hashtags, ...poster.tags])].map((t) => '#' + t);
  return `${poster.caption}\n\n${config.captionEnd}\n\n${tags.join(' ')}`;
}

// Claims we cannot support, other people's brands, and links or mentions.
const banned =
  /\b(free|best|guarantee\w*|cure\w*|lose weight|weight loss|fat|clinically|proven|doctor|download now|available now|harry ?potter|hogwarts|gryffindor|slytherin|wizarding world|muggle|disney|marvel|avengers?|iron ?man|spider-?man|captain america|hyrox|strava|fitbod|hevy|nike|adidas)\b|number one|#1|https?:|www\.|@|%/i;

/** Returns what is wrong with a poster, or an empty list. */
export function problems(p) {
  const out = [];
  const text = (key, max) => {
    if (typeof p[key] !== 'string' || !p[key].trim()) out.push(`${key} is missing`);
    else if (p[key].length > max) out.push(`${key} is over ${max} characters`);
  };
  text('headline', 50);
  text('sub', 70);
  text('caption', 700);
  text('alt', 300);
  if (!/^[a-z0-9-]+$/.test(p.id ?? '')) out.push('id is not valid');
  if (!layouts.includes(p.layout)) out.push('unknown layout');
  if (p.layout === 'scene' ? !Object.hasOwn(scenes, p.scene) : !skins.includes(p.skin)) out.push(p.layout === 'scene' ? 'unknown scene' : 'unknown skin');
  if (p.layout === 'phone' && !screens.includes(p.screen)) out.push('unknown screen');
  if (p.layout === 'trio' && !(p.screens?.length === 3 && p.screens.every((s) => screens.includes(s))))
    out.push('trio needs three known screens');
  if (!Array.isArray(p.tags) || p.tags.length > 6 || !p.tags.every((t) => /^[a-z0-9]{2,30}$/.test(t)))
    out.push('tags are not valid');
  const hit = [p.headline, p.sub, p.caption, ...(p.tags ?? [])].join(' ').match(banned);
  if (hit) out.push(`not allowed: ${hit[0]}`);
  return out;
}
