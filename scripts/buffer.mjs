// Publishes through Buffer (buffer.com), which has its own approved connection
// to Instagram, so no Meta developer account is needed.
// Run with "whoami" to list the Instagram accounts a key can post to.
import { readFileSync } from 'node:fs';
import { captionFor, nextTurn, problems, remember, root, today } from './lib.mjs';

const minute = 60000;

/** One request to Buffer. Its errors can arrive with a normal 200 answer. */
export async function ask({ key, fetch }, query, variables) {
  const response = await fetch('https://api.buffer.com', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await response.json().catch(() => ({}));
  const wrong = json.errors?.[0]?.message ?? (response.ok ? undefined : json.message ?? `error ${response.status}`);
  if (wrong || !json.data) throw new Error(`Buffer: ${wrong ?? 'empty answer'}`);
  return json.data;
}

export async function accounts(link) {
  const { account } = await ask(link, '{ account { organizations { id } } }');
  const found = [];
  for (const { id } of account.organizations) {
    const { channels } = await ask(link, `query($org: OrganizationId!) {
      channels(input: { organizationId: $org }) { id name service type isDisconnected isLocked } }`, { org: id });
    for (const c of channels) if (c.service === 'instagram') found.push({ ...c, org: id });
  }
  return found;
}

export async function upload({ key, org, fetch }, path) {
  const file = readFileSync(root + path);
  const base64 = (text) => Buffer.from(text).toString('base64');
  const response = await fetch('https://uploads.buffer.com/uploads', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Tus-Resumable': '1.0.0',
      'Content-Type': 'application/offset+octet-stream',
      'Upload-Length': String(file.length),
      'Upload-Metadata': `filename ${base64(path.split('/').pop())},organizationId ${base64(org)}`,
    },
    body: file,
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || !json.id) throw new Error(`Buffer upload: ${json.error ?? 'error ' + response.status}`);
  return json.id;
}

const times = (posted) => Object.values(posted).flatMap((p) => [p.at, p.storyAt]).filter(Boolean).map(Date.parse);

/**
 * Lines up the coming hours in Buffer, which then posts on the minute, however
 * late GitHub starts this. Changes `posted` and calls `save` after every one.
 */
export async function planWithBuffer({ link, queue, posted, config, now, save }) {
  const { posts } = await ask(link, `query($org: OrganizationId!, $channel: ChannelId!) {
    posts(first: 50, input: { organizationId: $org, filter: { channelIds: [$channel] },
      sort: [{ field: createdAt, direction: desc }] }) { edges { node { id text status createdAt dueAt error { message } } } } }`,
  { org: link.org, channel: link.channel });
  const known = posts.edges.map((e) => e.node), gap = config.everyMinutes * minute;
  const done = [], seen = new Set(Object.values(posted).flatMap((p) => [p.media, p.story]));

  for (;;) {
    const last = Math.max(0, ...times(posted));
    const ahead = times(posted).filter((t) => t > now.getTime()).length;
    const slot = new Date(Math.max(now.getTime() + 2 * minute, last + gap));
    // The free plan holds 10 waiting posts.
    if (ahead >= 8 || slot - now > 4 * 60 * minute) break;
    const turn = nextTurn(queue, posted, today(config.timezone, slot));
    if (!turn) break;
    const { kind, poster } = turn, caption = captionFor(poster, config);
    const wrong = problems(poster);
    if (wrong.length) throw new Error(`${poster.id}: ${wrong.join(', ')}`);

    // If an earlier run could not save what it did, take that over.
    const when = (p) => Date.parse(p.dueAt ?? p.createdAt);
    const twin = known.find((p) => p.status !== 'error' && !seen.has(p.id) && (kind === 'post'
      ? p.text.trim() === caption.trim()
      : last && !p.text.trim() && when(p) > last + minute)); // Stories have no words.
    let id = twin?.id;
    if (!twin) {
      const asset = await upload(link, `${kind === 'post' ? 'posters' : 'stories'}/${poster.id}.jpg`);
      const { createPost } = await ask(link, `mutation($input: CreatePostInput!) {
        createPost(input: $input) { ... on PostActionSuccess { post { id status } } ... on MutationError { message } } }`, {
        input: {
          channelId: link.channel,
          mode: 'customScheduled',
          dueAt: slot.toISOString(),
          schedulingType: 'automatic',
          ...(kind === 'post' && { text: caption }),
          assets: [{ image: { id: asset, metadata: { altText: poster.alt } } }],
          metadata: { instagram: { type: kind, shouldShareToFeed: kind === 'post' } },
        },
      });
      if (!createPost.post) throw new Error(`Buffer: ${createPost.message ?? 'did not take the post'}`);
      id = createPost.post.id;
    }
    seen.add(id);
    const at = twin ? new Date(when(twin)) : slot;
    remember(posted, { ...turn, media: id }, at, config.timezone);
    save();
    done.push({ ...turn, at, found: Boolean(twin) });
  }

  // Say once when Instagram refused something that was lined up earlier.
  const failed = known.filter((p) => p.status === 'error').flatMap((p) => Object.entries(posted)
    .filter(([, was]) => [was.media, was.story].includes(p.id) && !was.failed?.includes(p.id)).map(([name]) => ({ name, p })));
  for (const { name, p } of failed) posted[name].failed = [...(posted[name].failed ?? []), p.id];
  if (failed.length) save();
  return { done, failed: failed.map(({ name, p }) => `${name}: ${p.error?.message ?? 'no reason given'}`) };
}

if (process.argv[1]?.endsWith('buffer.mjs') && process.argv[2] === 'whoami') {
  // Tab separated, for connect.sh.
  for (const c of await accounts({ key: process.env.BUFFER_KEY, fetch }))
    console.log([c.org, c.id, c.name, c.type, c.isDisconnected || c.isLocked ? 'off' : 'on'].join('\t'));
}
