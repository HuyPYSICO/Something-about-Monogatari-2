import assert from 'node:assert/strict';
import test from 'node:test';
import { STORY_ARCS } from '../data/monogatari-catalog.ts';
import {
  ARC_TRANSLATIONS_EN,
  EPISODE_TRANSLATIONS_EN,
  getUiText,
  WATCH_ORDER_TRANSLATIONS_EN,
} from './i18n.ts';

test('brand is consistently "Something about Monogatari" in both languages', () => {
  assert.equal(getUiText('vi').brand, 'Something about Monogatari');
  assert.equal(getUiText('en').brand, 'Something about Monogatari');
});

test('all StoryArc entries have English summary and chronology translations', () => {
  for (const arc of STORY_ARCS) {
    const tr = ARC_TRANSLATIONS_EN[arc.id];
    assert.ok(tr, `Missing English arc translation for ${arc.id}`);
    assert.ok(tr.summary.trim().length > 10, `Empty summary for ${arc.id}`);
    assert.ok(tr.chronologyEra.trim().length > 2, `Empty chronologyEra for ${arc.id}`);
  }
});

test('all Episode entries have English title and synopsis translations', () => {
  for (const arc of STORY_ARCS) {
    for (const ep of arc.episodes) {
      const tr = EPISODE_TRANSLATIONS_EN[ep.id];
      assert.ok(tr, `Missing English episode translation for ${ep.id}`);
      assert.ok(tr.title.trim().length > 0, `Empty title for ${ep.id}`);
      assert.ok(tr.synopsis.trim().length > 5, `Empty synopsis for ${ep.id}`);
    }
  }
});

test('all three WatchOrderIds have English metadata translations', () => {
  for (const id of ['light-novel', 'broadcast', 'chronological'] as const) {
    const tr = WATCH_ORDER_TRANSLATIONS_EN[id];
    assert.ok(tr.name && tr.shortName && tr.badge && tr.description);
  }
});
