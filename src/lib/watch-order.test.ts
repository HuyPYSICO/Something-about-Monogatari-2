import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getOrderedArcs,
  getOrderedEpisodes,
  getNextEpisode,
  getPreviousEpisode,
  stepFrame,
  formatTimecode,
  parseVttOrAss,
  getActiveSubtitleCues,
} from './watch-order';

test('Watch Order Switcher orders opening arcs differently across all 3 canonical orders', () => {
  const lnArcs = getOrderedArcs('light-novel');
  const bcArcs = getOrderedArcs('broadcast');
  const chArcs = getOrderedArcs('chronological');

  // Light Novel & Broadcast start with Hitagi Crab (Bakemonogatari)
  assert.equal(lnArcs[0].id, 'hitagi-crab');
  assert.equal(bcArcs[0].id, 'hitagi-crab');

  // Chronological starts 600 years ago with Acerola Bon Appétit, then Koyomi Vamp (Kizumonogatari), then Tsubasa Family
  assert.equal(chArcs[0].id, 'acerola-bon-appetit');
  assert.equal(chArcs[1].id, 'koyomi-vamp');
  assert.equal(chArcs[2].id, 'tsubasa-family');
  assert.equal(chArcs[3].id, 'hitagi-crab');

  // Hanamonogatari (suruga-devil) is in Second Season for Light Novel, after Second Season in Broadcast, and very late in Chronological
  const lnHanaIdx = lnArcs.findIndex((a) => a.id === 'suruga-devil');
  const bcHanaIdx = bcArcs.findIndex((a) => a.id === 'suruga-devil');
  const chHanaIdx = chArcs.findIndex((a) => a.id === 'suruga-devil');
  assert.ok(lnHanaIdx < bcHanaIdx);
  assert.ok(bcHanaIdx < chHanaIdx);

  // Off & Monster Season contains all 14 aired episodes across 4 arcs
  const offMonsterEps = lnArcs
    .filter((a) => a.sagaId === 'off-monster-season')
    .flatMap((a) => a.episodes);
  assert.equal(offMonsterEps.length, 14);

  // Every StoryArc cover points to local Light Novel covers
  for (const arc of lnArcs) {
    assert.ok(arc.coverImage.startsWith('/assets/ln-covers/'), `Expected LN cover for ${arc.id}`);
  }
});

test('Auto-Next episode queue dynamically updates according to selected Watch Order', () => {
  // After bake-12 (Tsubasa Cat), Light Novel goes to kizu-01, Broadcast goes to nise-01
  const nextLn = getNextEpisode('bake-12', 'light-novel');
  const nextBc = getNextEpisode('bake-12', 'broadcast');
  const nextCh = getNextEpisode('bake-12', 'chronological');

  assert.equal(nextLn?.id, 'kizu-01');
  assert.equal(nextBc?.id, 'nise-01');
  assert.equal(nextCh?.id, 'nise-01');

  // In Chronological order, kizu-03 leads directly into nekob-01 (Tsubasa Family)
  const afterKizuCh = getNextEpisode('kizu-03', 'chronological');
  assert.equal(afterKizuCh?.id, 'nekob-01');

  // Previous episode check at start of chronological & light-novel queues returns null
  assert.equal(getPreviousEpisode('om-07', 'chronological'), null);
  assert.equal(getPreviousEpisode('bake-01', 'light-novel'), null);
  assert.ok(getOrderedEpisodes('light-novel').length >= 38);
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

test('VTT and ASS subtitle parsers extract cues, speakers, and respect sync offset', () => {
  const sampleAss = `[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:01.00,0:00:03.50,Default,Araragi,0,0,0,,{\\i1}Cơ thể cậu ấy nhẹ bẫng.{\\i0}\\NCô ấy không có trọng lượng.
Dialogue: 0,0:00:04.00,0:00:05.20,Default,Senjougahara,0,0,0,,Đừng nhìn chằm chằm vào trọng lượng của tôi nữa.`;

  const assCues = parseVttOrAss(sampleAss, 'ass');
  assert.equal(assCues.length, 2);
  assert.equal(assCues[0].speaker, 'Araragi');
  assert.equal(assCues[0].text, 'Cơ thể cậu ấy nhẹ bẫng.\nCô ấy không có trọng lượng.');
  assert.equal(assCues[1].speaker, 'Senjougahara');

  const activeAt2s = getActiveSubtitleCues(assCues, 2.0, 0);
  assert.equal(activeAt2s.length, 1);

  // With +1500ms offset, subtitle appears 1.5s later (so at t=2.0s, adjustedTime=0.5s -> not shown)
  const activeWithOffset = getActiveSubtitleCues(assCues, 2.0, 1500);
  assert.equal(activeWithOffset.length, 0);

  const sampleVtt = `WEBVTT

00:00:01.000 --> 00:00:03.000
Hitagi Senjougahara fell from the sky.`;
  const vttCues = parseVttOrAss(sampleVtt, 'vtt');
  assert.equal(vttCues.length, 1);
  assert.equal(vttCues[0].startSec, 1);
  assert.equal(vttCues[0].endSec, 3);
});
