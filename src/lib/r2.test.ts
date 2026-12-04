import assert from 'node:assert/strict';
import test from 'node:test';
import { STORY_ARCS } from '../data/monogatari-catalog.ts';
import { isAssSubtitleLocation, resolveEpisodeStream, sanitizeMediaLocation } from './r2.ts';

test('subtitle locations accept ASS object keys and public URLs', () => {
  assert.equal(isAssSubtitleLocation('monogatari/subs/bake-01.vi.ass'), true);
  assert.equal(isAssSubtitleLocation('https://cdn.example/subs/bake%2D01.vi.ass?token=abc'), true);
});

test('resolveEpisodeStream returns pasted direct R2 https:// MP4 URL and sets mp4 transport when no HLS URL is provided', async () => {
  const sampleEp = STORY_ARCS[0].episodes[0];
  const payload = await resolveEpisodeStream(sampleEp, {
    r2VideoKey: 'https://pub-5fd55fd100b645499c0a2e594415ff25.r2.dev/bakemonogatari/1.mp4',
    r2HlsKey: 'monogatari/bakemonogatari/ep01/master.m3u8',
    r2Subtitles: [
      {
        lang: 'vi',
        label: 'Tiếng Việt (ASS)',
        format: 'ass',
        r2Key: 'https://pub-5fd55fd100b645499c0a2e594415ff25.r2.dev/bakemonogatari/1.vi.ass',
      },
    ],
  });

  assert.equal(payload.deliveryMode, 'r2-direct-url');
  assert.equal(payload.preferredTransport, 'mp4');
  assert.equal(
    payload.mp4Url,
    'https://pub-5fd55fd100b645499c0a2e594415ff25.r2.dev/bakemonogatari/1.mp4'
  );
  assert.equal(
    payload.subtitles[0].url,
    'https://pub-5fd55fd100b645499c0a2e594415ff25.r2.dev/bakemonogatari/1.vi.ass'
  );
});

test('resolveEpisodeStream rejects an episode without a configured video source', async () => {
  const pendingEpisode = STORY_ARCS.flatMap((arc) => arc.episodes).find(
    (episode) => !episode.r2VideoKey && !episode.r2HlsKey
  );
  assert.ok(pendingEpisode);
  await assert.rejects(
    resolveEpisodeStream(pendingEpisode),
    /No video source is configured for this episode/
  );
});

test('sanitizeMediaLocation permits https URLs and workspace src paths while rejecting unsafe schemes or traversal', () => {
  assert.equal(
    sanitizeMediaLocation('https://pub-123.r2.dev/cover.png'),
    'https://pub-123.r2.dev/cover.png'
  );
  assert.equal(
    sanitizeMediaLocation('/src/assets/images/hero_bakemonogatari_staircase_1796281353794.jpg'),
    '/src/assets/images/hero_bakemonogatari_staircase_1796281353794.jpg'
  );
  assert.equal(
    sanitizeMediaLocation('/assets/covers/bake.jpg'),
    '/assets/covers/bake.jpg'
  );
  assert.throws(() => sanitizeMediaLocation('javascript:alert(1)'));
  assert.throws(() => sanitizeMediaLocation('/src/assets/../../../etc/passwd'));
});
