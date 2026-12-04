import test from 'node:test';
import assert from 'node:assert/strict';
import { INSTALLMENTS, STORY_ARCS } from '../data/monogatari-catalog';
import {
  getOrderedArcs,
  getOrderedEpisodes,
  getNextEpisode,
  getPreviousEpisode,
  stepFrame,
  formatTimecode,
  parseAssSubtitles,
  getActiveSubtitleCues,
} from './watch-order';

test('installment groups match the requested folder order and contain assigned episodes', () => {
  const expectedInstallments = [
    'bakemonogatari',
    'kizumonogatari',
    'nisemonogatari',
    'nekomonogatari-black',
    'nekomonogatari-white',
    'kabukimonogatari',
    'hanamonogatari',
    'otorimonogatari',
    'onimonogatari',
    'koimonogatari',
    'tsukimonogatari',
    'koyomimonogatari',
    'owarimonogatari-1',
    'owarimonogatari-2',
    'zoku-owarimonogatari',
    'off-monster-season',
  ];
  const episodes = getOrderedEpisodes('light-novel');
  const installmentIds = new Set(INSTALLMENTS.map((installment) => installment.id));
  const allEpisodes = STORY_ARCS.flatMap((arc) => arc.episodes);
  const expectedInstallmentCounts: Record<string, number> = {
    bakemonogatari: 16,
    kizumonogatari: 3,
    nisemonogatari: 11,
    'nekomonogatari-black': 4,
    'nekomonogatari-white': 6,
    kabukimonogatari: 4,
    hanamonogatari: 5,
    otorimonogatari: 5,
    onimonogatari: 4,
    koimonogatari: 6,
    tsukimonogatari: 4,
    koyomimonogatari: 12,
    'owarimonogatari-1': 12,
    'owarimonogatari-2': 7,
    'zoku-owarimonogatari': 6,
    'off-monster-season': 15,
  };

  assert.deepEqual(INSTALLMENTS.map((installment) => installment.id), expectedInstallments);
  assert.equal(episodes.length, 120);
  assert.equal(allEpisodes.filter((episode) => episode.r2VideoKey || episode.r2HlsKey).length, 38);
  assert.equal(new Set(allEpisodes.map((episode) => episode.id)).size, allEpisodes.length);
  for (const [installmentId, count] of Object.entries(expectedInstallmentCounts)) {
    assert.equal(
      allEpisodes.filter((episode) => episode.installmentId === installmentId).length,
      count,
      `Unexpected episode count for ${installmentId}`
    );
  }
  for (const arc of STORY_ARCS) {
    for (const episode of arc.episodes) {
      assert.equal(episode.arcId, arc.id, `Wrong arc assignment on ${episode.id}`);
      assert.equal(episode.installmentId, arc.installmentId, `Wrong installment on ${episode.id}`);
    }
  }
  for (const episode of episodes) {
    assert.ok(installmentIds.has(episode.installmentId), `Unknown installment on ${episode.id}`);
  }
  assert.equal(episodes.find((episode) => episode.id === 'ss-07')?.installmentId, 'kabukimonogatari');
  assert.equal(episodes.find((episode) => episode.id === 'ss-17')?.installmentId, 'onimonogatari');
  assert.equal(episodes.find((episode) => episode.id === 'om-06-5')?.episodeNumber, 6.5);
  assert.equal(episodes.find((episode) => episode.id === 'koyomi-12')?.title, 'Koyomi Dead — Tập 12');
  const arcForEpisode = (episodeId: string) =>
    STORY_ARCS.find((arc) => arc.episodes.some((episode) => episode.id === episodeId))?.id;
  assert.equal(arcForEpisode('nise-08'), 'tsukihi-phoenix');
  assert.equal(arcForEpisode('ss-06'), 'second-season-recap-1');
  assert.equal(arcForEpisode('ss-11'), 'second-season-recap-2');
  assert.equal(arcForEpisode('ss-16'), 'second-season-recap-3');
  assert.equal(arcForEpisode('owari1-04'), 'sodachi-lost');
  assert.equal(arcForEpisode('owari1-07'), 'shinobu-mail');
  assert.equal(arcForEpisode('owari2-01'), 'mayoi-hell');
  assert.equal(arcForEpisode('owari2-03'), 'hitagi-rendezvous');
  assert.equal(arcForEpisode('om-06-5'), 'cruel-fairy-tale-princess-fair');

  const kabukiArcs = getOrderedArcs('light-novel', { installmentId: 'kabukimonogatari' });
  const oniArcs = getOrderedArcs('light-novel', { installmentId: 'onimonogatari' });
  assert.ok(kabukiArcs.some((arc) => arc.id === 'mayoi-jiangshi'));
  assert.ok(!kabukiArcs.some((arc) => arc.id === 'shinobu-time'));
  assert.ok(oniArcs.some((arc) => arc.id === 'shinobu-time'));
  assert.ok(!oniArcs.some((arc) => arc.id === 'mayoi-jiangshi'));
});

test('Watch Order Switcher orders opening arcs differently across all 3 canonical orders', () => {
  const lnArcs = getOrderedArcs('light-novel');
  const bcArcs = getOrderedArcs('broadcast');
  const chArcs = getOrderedArcs('chronological');

  // Light Novel & Broadcast start with Hitagi Crab (Bakemonogatari)
  assert.equal(lnArcs[0].id, 'hitagi-crab');
  assert.equal(bcArcs[0].id, 'hitagi-crab');

  // Chronological starts with Princess Fair, followed by Acerola Bon Appétit and Kizumonogatari
  assert.equal(chArcs[0].id, 'cruel-fairy-tale-princess-fair');
  assert.equal(chArcs[1].id, 'acerola-bon-appetit');
  assert.equal(chArcs[2].id, 'koyomi-vamp');
  assert.equal(chArcs[3].id, 'tsubasa-family');
  assert.equal(chArcs[4].id, 'hitagi-crab');

  // Hanamonogatari (suruga-devil) is in Second Season for Light Novel, after Second Season in Broadcast, and very late in Chronological
  const lnHanaIdx = lnArcs.findIndex((a) => a.id === 'suruga-devil');
  const bcHanaIdx = bcArcs.findIndex((a) => a.id === 'suruga-devil');
  const chHanaIdx = chArcs.findIndex((a) => a.id === 'suruga-devil');
  assert.ok(lnHanaIdx < bcHanaIdx);
  assert.ok(bcHanaIdx < chHanaIdx);

  // Off & Monster Season includes 14 aired episodes and the 6.5 special.
  const offMonsterEps = lnArcs
    .filter((a) => a.sagaId === 'off-monster-season')
    .flatMap((a) => a.episodes);
  assert.equal(offMonsterEps.length, 15);

  // Every StoryArc cover points to local Light Novel covers
  for (const arc of lnArcs) {
    assert.ok(arc.coverImage.startsWith('/assets/ln-covers/'), `Expected LN cover for ${arc.id}`);
  }
});

test('Auto-Next episode queue dynamically updates according to selected Watch Order', () => {
  // After the complete Bakemonogatari run, Light Novel goes to Kizumonogatari while Broadcast goes to Nisemonogatari.
  const nextLn = getNextEpisode('bake-15', 'light-novel');
  const nextBc = getNextEpisode('bake-15', 'broadcast');
  const nextCh = getNextEpisode('bake-15', 'chronological');

  assert.equal(nextLn?.id, 'kizu-01');
  assert.equal(nextBc?.id, 'nise-01');
  assert.equal(nextCh?.id, 'nise-01');
  assert.equal(getNextEpisode('bake-12', 'light-novel')?.id, 'bake-13');

  // In Chronological order, kizu-03 leads directly into nekob-01 (Tsubasa Family)
  const afterKizuCh = getNextEpisode('kizu-03', 'chronological');
  assert.equal(afterKizuCh?.id, 'nekob-01');

  // The added Princess Fair special precedes Acerola Bon Appétit chronologically.
  assert.equal(getPreviousEpisode('om-06-5', 'chronological'), null);
  assert.equal(getPreviousEpisode('om-07', 'chronological')?.id, 'om-06-5');
  assert.equal(getPreviousEpisode('bake-01', 'light-novel'), null);
  assert.equal(getOrderedEpisodes('light-novel').length, 120);
});

test('Frame-by-frame stepping advances and rewinds exact 23.976fps frames within bounds', () => {
  const step1 = stepFrame(0, 1, 24, 24);
  assert.equal(step1.frameIndex, 1);
  assert.ok(Math.abs(step1.nextTimeSec - 1 / 24) < 0.001);

  const stepBackAtZero = stepFrame(0, -1, 24, 24);
  assert.equal(stepBackAtZero.frameIndex, 0);
  assert.equal(stepBackAtZero.nextTimeSec, 0);

  const clampedAtEnd = stepFrame(24, 1, 24, 24);
  assert.equal(clampedAtEnd.nextTimeSec, 24);
  assert.equal(formatTimecode(65.5, 24), '01:05.12');
});

test('ASS subtitle parser extracts cues and speakers and respects sync offset', () => {
  const sampleAss = `[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:01.00,0:00:03.50,Default,Araragi,0,0,0,,{\\i1}Cơ thể cậu ấy nhẹ bẫng.{\\i0}\\NCô ấy không có trọng lượng.
Dialogue: 0,0:00:04.00,0:00:05.20,Default,Senjougahara,0,0,0,,Đừng nhìn chằm chằm vào trọng lượng của tôi nữa.`;

  const assCues = parseAssSubtitles(sampleAss);
  assert.equal(assCues.length, 2);
  assert.equal(assCues[0].speaker, 'Araragi');
  assert.equal(assCues[0].text, 'Cơ thể cậu ấy nhẹ bẫng.\nCô ấy không có trọng lượng.');
  assert.equal(assCues[1].speaker, 'Senjougahara');

  const activeAt2s = getActiveSubtitleCues(assCues, 2.0, 0);
  assert.equal(activeAt2s.length, 1);

  // With +1500ms offset, subtitle appears 1.5s later (so at t=2.0s, adjustedTime=0.5s -> not shown)
  const activeWithOffset = getActiveSubtitleCues(assCues, 2.0, 1500);
  assert.equal(activeWithOffset.length, 0);

});
