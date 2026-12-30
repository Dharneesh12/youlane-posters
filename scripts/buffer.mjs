// Publishes through Buffer (buffer.com), which has its own approved connection
// to Instagram, so no Meta developer account is needed.
// Run with "whoami" to list the Instagram accounts a key can post to.
import { readFileSync } from 'node:fs';
import { captionFor, root } from './lib.mjs';

const minute = 60000;

/** One request to Buffer. Its errors can arrive with a normal 200 answer. */
async function ask({ key, fetch }, query, variables) {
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

async function upload({ key, org, fetch }, path) {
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

/** Sends one turn, or finds that an earlier run already did. */
export async function sendWithBuffer({ link, turn, last, config, wait }) {
  const { kind, poster } = turn;
  const { posts, dailyPostingLimits: [limit] } = await ask(link, `query($org: OrganizationId!, $channel: ChannelId!) {
    dailyPostingLimits(input: { channelIds: [$channel] }) { isAtLimit limit }
    posts(first: 50, input: { organizationId: $org, filter: { channelIds: [$channel] },
      sort: [{ field: createdAt, direction: desc }] }) { edges { node { id text status createdAt } } } }`,
  { org: link.org, channel: link.channel });

  const caption = captionFor(poster, config);
  const twin = posts.edges.map((e) => e.node).find((p) => p.status !== 'error' && (kind === 'post'
    ? p.text.trim() === caption.trim()
    : last && !p.text.trim() && Date.parse(p.createdAt) > last + minute)); // Stories have no words.
  if (twin) return { ...turn, media: twin.id, found: true };
  if (limit?.isAtLimit) return { skipped: `The limit of ${limit.limit} a day is used up. Trying again later.` };

  const asset = await upload(link, `${kind === 'post' ? 'posters' : 'stories'}/${poster.id}.jpg`);
  const { createPost } = await ask(link, `mutation($input: CreatePostInput!) {
    createPost(input: $input) { ... on PostActionSuccess { post { id status } } ... on MutationError { message } } }`, {
    input: {
      channelId: link.channel,
      mode: 'shareNow',
      schedulingType: 'automatic',
      ...(kind === 'post' && { text: caption }),
      assets: [{ image: { id: asset, metadata: { altText: poster.alt } } }],
      metadata: { instagram: { type: kind, shouldShareToFeed: kind === 'post' } },
    },
  });
  if (!createPost.post) throw new Error(`Buffer: ${createPost.message ?? 'did not take the post'}`);

  // Few checks on purpose: the free plan allows about 1000 requests a month.
  let post = createPost.post;
  for (const seconds of [30, 90]) {
    if (['sent', 'error'].includes(post.status)) break;
    await wait(seconds * 1000);
    ({ post } = await ask(link, 'query($id: PostId!) { post(input: { id: $id }) { id status externalLink error { message } } }', { id: post.id }));
  }
  if (post.status === 'error') throw new Error(`Instagram refused it: ${post.error?.message ?? 'no reason given'}`);
  return { ...turn, media: post.id, url: post.externalLink, status: post.status };
}

if (process.argv[1]?.endsWith('buffer.mjs') && process.argv[2] === 'whoami') {
  // Tab separated, for connect.sh.
  for (const c of await accounts({ key: process.env.BUFFER_KEY, fetch }))
    console.log([c.org, c.id, c.name, c.type, c.isDisconnected || c.isLocked ? 'off' : 'on'].join('\t'));
}
