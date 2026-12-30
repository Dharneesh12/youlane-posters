// Takes one turn on Instagram: a new poster in the feed, or the last poster as
// a story. Turns alternate, at least `everyMinutes` (config.json) apart.
//   npm run post -- --dry   shows what would go out, without posting
// Needs BUFFER_KEY, BUFFER_ORG and BUFFER_CHANNEL, or else IG_TOKEN and
// IMAGE_BASE (the public address of this folder) to use Instagram directly.
import { existsSync } from 'node:fs';
import { planWithBuffer } from './buffer.mjs';
import { captionFor, nextTurn, problems, read, remember, root, today, write } from './lib.mjs';

const api = 'https://graph.instagram.com/v27.0';
const minute = 60000;

export async function publish({ token, imageBase, queue, posted, config, now, fetch, wait }) {
  const last = Math.max(0, ...Object.values(posted).flatMap((p) => [p.at, p.storyAt]).filter(Boolean).map(Date.parse));
  // GitHub starts runs a little early or late, so allow some slack.
  if (now - last < (config.everyMinutes - 12) * minute) return { skipped: 'Too soon after the last one.' };
  const turn = nextTurn(queue, posted, today(config.timezone, now));
  if (!turn) return { skipped: 'No posters left. Add some to queue.json.' };
  const { kind, poster } = turn;
  const wrong = problems(poster);
  if (wrong.length) throw new Error(`${poster.id}: ${wrong.join(', ')}`);

  const call = async (path, body) => {
    const response = await fetch(`${api}/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok || json.error)
      throw new Error(`Instagram: ${json.error?.message ?? 'error ' + response.status}`);
    return json;
  };

  const me = await call('me?fields=user_id,username');
  const user = (me.data?.[0] ?? me).user_id;

  // If an earlier run posted but could not save that, do not post it twice.
  const caption = captionFor(poster, config);
  if (kind === 'post') {
    const recent = await call(`${user}/media?fields=id,caption&limit=50`);
    const twin = recent.data?.find((m) => m.caption?.trim() === caption.trim());
    if (twin) return { ...turn, media: twin.id, found: true };
  } else {
    // Stories have no caption to compare, so go by time.
    const since = Math.max(last, Date.parse(posted[poster.id].at ?? 0));
    const recent = last ? await call(`${user}/stories?fields=id,timestamp`) : {};
    const twin = recent.data?.find((m) => Date.parse(m.timestamp) > since + minute);
    if (twin) return { ...turn, media: twin.id, found: true };
  }

  const quota = (await call(`${user}/content_publishing_limit?fields=quota_usage,config`)).data?.[0];
  if (quota?.config && quota.quota_usage >= quota.config.quota_total)
    return { skipped: `Instagram's limit of ${quota.config.quota_total} a day is used up. Trying again later.` };

  const image = `${imageBase.replace(/\/$/, '')}/${kind === 'post' ? 'posters' : 'stories'}/${poster.id}.jpg`;
  const check = await fetch(image, { method: 'HEAD' });
  if (!check.ok) throw new Error(`The image is not public: ${image}`);

  const { id } = await call(`${user}/media`, kind === 'post'
    ? { image_url: image, caption, alt_text: poster.alt }
    : { image_url: image, media_type: 'STORIES' });
  let status;
  for (let i = 0; i < 20; i++) {
    status = (await call(`${id}?fields=status_code`)).status_code;
    if (status !== 'IN_PROGRESS') break;
    await wait(15000);
  }
  if (status !== 'FINISHED') throw new Error(`Instagram could not use the image: ${status}`);
  const media = await call(`${user}/media_publish`, { creation_id: id });
  return { ...turn, media: media.id };
}

if (process.argv[1]?.endsWith('publish.mjs')) {
  const config = read('config.json');
  const queue = read('queue.json');
  const posted = read('posted.json');
  if (process.argv.includes('--dry')) {
    const turn = nextTurn(queue, posted, today(config.timezone));
    if (!turn) console.log('No posters left.');
    else {
      const file = `${turn.kind === 'post' ? 'posters' : 'stories'}/${turn.poster.id}.jpg`;
      console.log(`Next ${turn.kind}: ${file}${existsSync(root + file) ? '' : ' (not drawn yet)'}`);
      if (turn.kind === 'post') console.log(`\n${captionFor(turn.poster, config)}`);
    }
  } else {
    const { IG_TOKEN: token, IMAGE_BASE: imageBase, BUFFER_KEY: key, BUFFER_ORG: org, BUFFER_CHANNEL: channel } = process.env;
    const buffer = key && org && channel ? { key, org, channel } : undefined;
    if (!buffer && (!token || !imageBase)) throw new Error('Nothing is connected yet. Run ./connect.sh.');
    if (buffer) {
      const { done, failed } = await planWithBuffer({
        link: { ...buffer, fetch }, queue, posted, config, now: new Date(), save: () => write('posted.json', posted),
      });
      for (const d of done) console.log(d.found ? 'Was already lined up:' : 'Lined up:', d.kind, d.poster.id, d.at.toLocaleString('en-IN', { timeZone: config.timezone }));
      if (!done.length) console.log('Nothing to add: enough is waiting, or no posters are left.');
      if (failed.length) throw new Error(`Instagram refused ${failed.join('; ')}`);
      process.exit(0);
    }
    const result = await publish({
      token, imageBase, queue, posted, config, now: new Date(), fetch,
      wait: (ms) => new Promise((done) => setTimeout(done, ms)),
    });
    if (result.skipped) console.log(result.skipped);
    else {
      remember(posted, result, new Date(), config.timezone);
      write('posted.json', posted);
      console.log(result.found ? 'Was already up:' : 'Published:', result.kind, result.poster.id);
    }
  }
}
