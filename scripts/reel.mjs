// Posts one reel through Buffer straight away, then waits for its Instagram link.
//   node scripts/reel.mjs 01-first-star [cover in milliseconds]
// Reads reels/<name>.mp4 and reels/<name>.txt. Never posts the same caption twice.
import { readFileSync } from 'node:fs';
import { ask, upload } from './buffer.mjs';
import { root } from './lib.mjs';

const [name, cover = '0'] = process.argv.slice(2);
if (!/^[\w-]+$/.test(name ?? '') || !/^\d+$/.test(cover)) throw new Error('Usage: reel.mjs <name> [cover ms]');
const { BUFFER_KEY: key, BUFFER_ORG: org, BUFFER_CHANNEL: channel } = process.env;
const link = { key, org, fetch }, text = readFileSync(`${root}reels/${name}.txt`, 'utf8').trim();

const { posts } = await ask(link, `query($org: OrganizationId!, $channel: ChannelId!) {
  posts(first: 50, input: { organizationId: $org, filter: { channelIds: [$channel] },
    sort: [{ field: createdAt, direction: desc }] }) { edges { node { id text status } } } }`, { org, channel });
let id = posts.edges.map((e) => e.node).find((p) => p.status !== 'error' && p.text.trim() === text)?.id;
if (id) console.log('Already sent to Buffer, checking on it.');
else {
  const video = await upload(link, `reels/${name}.mp4`);
  const { createPost } = await ask(link, `mutation($input: CreatePostInput!) {
    createPost(input: $input) { ... on PostActionSuccess { post { id status } } ... on MutationError { message } } }`, {
    input: {
      channelId: channel, mode: 'shareNow', schedulingType: 'automatic', text,
      assets: [{ video: { id: video, metadata: { thumbnailOffset: Number(cover) } } }],
      metadata: { instagram: { type: 'reel', shouldShareToFeed: true, isAiGenerated: true } }, // The voice is AI.
    },
  });
  if (!createPost.post) throw new Error(`Buffer: ${createPost.message ?? 'did not take the reel'}`);
  id = createPost.post.id;
}
for (let i = 0; i < 40; i++) {
  const { post } = await ask(link, 'query($id: PostId!) { post(input: { id: $id }) { status externalLink error { message } } }', { id });
  if (post.status === 'error') throw new Error(`Instagram refused the reel: ${post.error?.message ?? 'no reason given'}`);
  if (post.status === 'sent') { console.log('Published:', post.externalLink); process.exit(0); }
  await new Promise((done) => setTimeout(done, 10000));
}
throw new Error(`Still not published. Buffer post ${id}`);
