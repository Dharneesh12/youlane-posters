import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { captionFor, nextPoster, problems, read, root, today } from './lib.mjs';
import { publish, remember } from './publish.mjs';
import { accept, firstGood, titles } from './trends.mjs';

const queue = read('queue.json');
const config = read('config.json');

test('every poster is valid, unique, drawn and short enough', () => {
  assert.equal(new Set(queue.map((p) => p.id)).size, queue.length);
  for (const p of queue) {
    assert.deepEqual(problems(p), [], p.id);
    assert.ok(existsSync(`${root}posters/${p.id}.jpg`), p.id);
    assert.ok(existsSync(`${root}stories/${p.id}.jpg`), p.id);
    const caption = captionFor(p, config);
    assert.ok(caption.length <= 2200 && (caption.match(/#/g) ?? []).length <= 30);
  }
});

test('refuses unknown scenes and other people\'s characters', () => {
  const good = queue.find((p) => p.layout === 'scene');
  assert.deepEqual(problems({ ...good, scene: 'nope' }), ['unknown scene']);
  for (const word of ['Harry Potter', 'harrypotter', 'Avengers', 'Iron Man'])
    assert.equal(problems({ ...good, sub: word }).length, 1, word);
});

test('posts in order, with dated posters on their day only', () => {
  const posted = {}, order = [];
  for (let d = 27; d < 27 + 120; d++) {
    const day = new Date(Date.UTC(2026, 11, d)).toISOString().slice(0, 10);
    const p = nextPoster(queue, posted, day);
    if (!p) break;
    posted[p.id] = 1;
    order.push(`${day} ${p.id}`);
  }
  assert.ok(order.includes('2027-01-01 05-new-year'));
  assert.ok(order.includes('2027-01-07 08-come-back'));
  assert.equal(order.length, queue.length);
  assert.equal(nextPoster(queue, {}, '2027-03-01').id, '01-hello');
  assert.ok(!['02-keep-one', '05-new-year'].includes(nextPoster(queue, { '01-hello': 1 }, '2027-03-01').id));
});

test('the day follows the brand time zone', () => {
  assert.equal(today('Asia/Kolkata', new Date('2026-12-31T19:00:00Z')), '2027-01-01');
});

const noon = new Date('2027-02-01T06:30:00Z');
const later = (minutes) => new Date(noon.getTime() + minutes * 60000);

function fake({ recent = [], stories = [], used = 0, image = true, status = ['IN_PROGRESS', 'FINISHED'], fail, posted = {}, now = noon } = {}) {
  const calls = [];
  const reply = (json, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => json });
  const fetch = async (url, options = {}) => {
    calls.push([options.method, url, options.body && JSON.parse(options.body)]);
    if (options.method === 'HEAD') return reply({}, image);
    if (fail) return reply({ error: { message: fail } }, false);
    if (url.includes('/me?')) return reply({ data: [{ user_id: '7' }] });
    if (url.includes('/7/media?')) return reply({ data: recent });
    if (url.includes('/7/stories?')) return reply({ data: stories });
    if (url.includes('/7/content_publishing_limit')) return reply({ data: [{ quota_usage: used, config: { quota_total: 50 } }] });
    if (url.endsWith('/7/media')) return reply({ id: 'box' });
    if (url.includes('/box?')) return reply({ status_code: status.shift() });
    if (url.endsWith('/7/media_publish')) return reply({ id: 'post' });
    throw new Error('unexpected ' + url);
  };
  return { calls, args: { token: 't', imageBase: 'https://x.test/', queue, posted, config, now, fetch, wait: async () => {} } };
}
const sent = (calls) => calls.some((c) => c[1].endsWith('media_publish'));

test('publishes a poster with caption and alt text', async () => {
  const { calls, args } = fake();
  const result = await publish(args);
  assert.deepEqual([result.kind, result.media], ['post', 'post']);
  const box = calls.find((c) => c[1].endsWith('/7/media'))[2];
  assert.equal(box.image_url, 'https://x.test/posters/01-hello.jpg');
  assert.equal(box.alt_text, queue[0].alt);
  assert.equal(calls.at(-1)[2].creation_id, 'box');
});

test('then the same poster as a story, half an hour later', async () => {
  const { calls, args } = fake({ posted: { '01-hello': { day: '2027-02-01', at: noon.toISOString(), media: 'm' } }, now: later(30) });
  const result = await publish(args);
  assert.equal(result.kind, 'story');
  assert.deepEqual(calls.find((c) => c[1].endsWith('/7/media'))[2], { image_url: 'https://x.test/stories/01-hello.jpg', media_type: 'STORIES' });
});

test('a full day alternates, keeps its distance and never repeats', async () => {
  const posted = { '01-hello': { day: '2026-12-26', media: 'by hand' } };
  const out = [];
  let final;
  for (let m = 0; m < 48 * 60; m += 10) { // Tries far more often than it may post.
    const { args } = fake({ posted, now: later(m) });
    const result = await publish(args);
    if (result.skipped) { final = result.skipped; continue; }
    remember(posted, result, later(m), config.timezone);
    out.push({ m, what: `${result.kind} ${result.poster.id}`, kind: result.kind });
  }
  assert.equal(new Set(out.map((o) => o.what)).size, out.length);
  for (const [i, o] of out.entries()) if (i) {
    assert.ok(o.m - out[i - 1].m >= 18);
    assert.notEqual(o.kind, out[i - 1].kind);
  }
  assert.match(final, /No posters left/);
});

test('never posts twice', async () => {
  const again = fake({ recent: [{ id: 'old', caption: captionFor(queue[0], config) }] });
  assert.equal((await publish(again.args)).found, true);
  assert.ok(!sent(again.calls));
  const posted = { '01-hello': { day: '2027-02-01', at: noon.toISOString(), media: 'm' } };
  const soon = fake({ posted, now: later(5) });
  assert.ok((await publish(soon.args)).skipped);
  assert.equal(soon.calls.length, 0);
  const story = fake({ posted, now: later(60), stories: [{ id: 's', timestamp: later(30).toISOString() }] });
  assert.equal((await publish(story.args)).found, true);
  assert.ok(!sent(story.calls));
});

test('waits when the daily limit is used up', async () => {
  const { calls, args } = fake({ used: 50 });
  assert.match((await publish(args)).skipped, /limit/);
  assert.ok(!sent(calls));
});

test('stops on errors without publishing', async () => {
  for (const [options, message] of [
    [{ fail: 'Token expired' }, /Token expired/],
    [{ image: false }, /not public/],
    [{ status: ['ERROR'] }, /could not use/],
  ]) {
    const { calls, args } = fake(options);
    await assert.rejects(publish(args), message);
    assert.ok(!sent(calls));
  }
});

test('new posters are checked before they join the queue', () => {
  const good = { trend: 'walking', layout: 'type', skin: 'aurora', headline: 'Walk *more.*', sub: 'Even round the block.', caption: 'Where do you walk?', tags: ['#Walking', 'daily steps'], alt: 'Text poster: Walk more.' };
  const { added, refused } = accept(
    'Sure!\n```json\n' + JSON.stringify([
      good, good,
      { ...good, headline: 'The *best* app' },
      { ...good, headline: 'Lift like a wizard', caption: 'As in Harry Potter?' },
      { ...good, headline: 'Bad skin', skin: 'neon' },
      { ...good, headline: 'See https://x.test' },
      { ...good, headline: 'Second *good* one', layout: 'phone', screen: 'gym' },
    ]) + '\n```', queue);
  const first = Math.max(...queue.map((p) => parseInt(p.id))) + 1;
  assert.deepEqual(added.map((p) => p.id), [`${first}-walk-more`, `${first + 1}-second-good-one`]);
  assert.deepEqual(added[0].tags, ['walking', 'dailysteps']);
  assert.equal(refused.length, 5);
  assert.throws(() => accept('Sorry, no.', queue), /list/);
});

test('reads headlines from a news feed', () => {
  assert.deepEqual(titles('<title>Feed</title><item><title>Walk &amp; talk - The Paper</title></item>'), ['Walk & talk']);
});

test('a busy model hands over to the next', async () => {
  const good = { added: [1], refused: [] };
  const answers = { a: () => { throw new Error('busy'); }, b: () => ({ added: [], refused: ['x'] }), c: () => good };
  assert.equal(await firstGood(['a', 'b', 'c'], async (n) => answers[n]()), good);
  await assert.rejects(firstGood(['a', 'b'], async (n) => answers[n]()), /No free model/);
});

function buffer({ posts = [], atLimit = false, states = ['sent'], refuse, posted = {}, now = noon } = {}) {
  const sent = [];
  const fetch = async (url, { body, headers }) => {
    assert.equal(headers.Authorization, 'Bearer k');
    const reply = (json) => ({ ok: true, status: 200, json: async () => json });
    if (url.includes('uploads.')) {
      sent.push(['file', headers['Upload-Metadata'].split(',').map((p) => atob(p.split(' ')[1]))]);
      return reply({ id: 'pic', status: 'ready' });
    }
    const { query, variables } = JSON.parse(body);
    if (query.includes('createPost')) {
      sent.push(['post', variables.input]);
      return reply({ data: { createPost: refuse ? { message: refuse } : { post: { id: 'b1', status: 'sending' } } } });
    }
    if (query.includes('dailyPostingLimits'))
      return reply({ data: { dailyPostingLimits: [{ isAtLimit: atLimit, limit: 50 }], posts: { edges: posts.map((node) => ({ node })) } } });
    const status = states.shift();
    return reply({ data: { post: { id: 'b1', status, externalLink: 'https://x.test/p', error: status === 'error' ? { message: 'bad picture' } : null } } });
  };
  return { sent, args: { buffer: { key: 'k', org: 'o', channel: 'c' }, queue, posted, config, now, fetch, wait: async () => {} } };
}
const once = { '01-hello': { day: '2027-02-01', at: noon.toISOString(), media: 'm' } };

test('Buffer publishes a poster, then its story', async () => {
  const a = buffer();
  const first = await publish(a.args);
  assert.deepEqual([first.kind, first.media, first.url], ['post', 'b1', 'https://x.test/p']);
  assert.deepEqual(a.sent[0], ['file', ['01-hello.jpg', 'o']]);
  const input = a.sent[1][1];
  assert.equal(input.text, captionFor(queue[0], config));
  assert.deepEqual(input.metadata.instagram, { type: 'post', shouldShareToFeed: true });
  assert.deepEqual([input.mode, input.schedulingType, input.assets[0].image.id], ['shareNow', 'automatic', 'pic']);
  const b = buffer({ posted: once, now: later(30) });
  assert.equal((await publish(b.args)).kind, 'story');
  assert.equal(b.sent[1][1].metadata.instagram.type, 'story');
  assert.ok(!('text' in b.sent[1][1]));
});

test('Buffer never posts twice, and stops at the limit', async () => {
  const createdAt = later(-60).toISOString();
  const twin = buffer({ posts: [{ id: 'x', text: captionFor(queue[0], config), status: 'sent', createdAt }] });
  assert.equal((await publish(twin.args)).found, true);
  const story = buffer({ posted: once, now: later(60), posts: [{ id: 'x', text: '', status: 'sent', createdAt: later(30).toISOString() }] });
  assert.equal((await publish(story.args)).found, true);
  const full = buffer({ atLimit: true });
  assert.match((await publish(full.args)).skipped, /limit/);
  for (const x of [twin, story, full]) assert.equal(x.sent.length, 0);
});

test('Buffer problems are reported, and a refused poster is tried again', async () => {
  await assert.rejects(publish(buffer({ refuse: 'No such channel' }).args), /No such channel/);
  await assert.rejects(publish(buffer({ states: ['error'] }).args), /bad picture/);
  const again = buffer({ posts: [{ id: 'x', text: captionFor(queue[0], config), status: 'error', createdAt: noon.toISOString() }] });
  assert.equal((await publish(again.args)).media, 'b1');
});
