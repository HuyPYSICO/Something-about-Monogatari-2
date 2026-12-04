import {
  STORY_ARCS,
  type Episode,
  type HeroineName,
  type SagaId,
  type StoryArc,
  type WatchOrderId,
} from '../data/monogatari-catalog';

export const DEFAULT_FPS = 23.976;

export interface CatalogFilter {
  sagaId?: SagaId | 'all';
  heroine?: HeroineName | 'all';
  searchQuery?: string;
}

export interface SubtitleCue {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
  speaker?: string;
}

export function getOrderedArcs(
  order: WatchOrderId,
  filter?: CatalogFilter,
  arcs: StoryArc[] = STORY_ARCS
): StoryArc[] {
  const sorted = [...arcs].sort((a, b) => a.orderRank[order] - b.orderRank[order]);

  if (!filter) return sorted;

  const q = filter.searchQuery?.trim().toLowerCase() ?? '';

  return sorted.filter((arc) => {
    if (filter.sagaId && filter.sagaId !== 'all' && arc.sagaId !== filter.sagaId) {
      return false;
    }
    if (filter.heroine && filter.heroine !== 'all') {
      const hasHeroineInEpisodes = arc.episodes.some((ep) => ep.heroine === filter.heroine);
      if (arc.heroine !== filter.heroine && !hasHeroineInEpisodes) {
        return false;
      }
    }
    if (q) {
      const haystack = `${arc.title} ${arc.japaneseTitle} ${arc.heroine} ${arc.narrator} ${arc.summary}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function getOrderedEpisodes(
  order: WatchOrderId,
  arcs: StoryArc[] = STORY_ARCS
): Episode[] {
  const orderedArcs = getOrderedArcs(order, undefined, arcs);
  const episodes: Episode[] = [];
  for (const arc of orderedArcs) {
    const sortedEps = [...arc.episodes].sort((a, b) => a.episodeNumber - b.episodeNumber);
    episodes.push(...sortedEps);
  }
  return episodes;
}

export function findEpisodeById(
  episodeId: string,
  arcs: StoryArc[] = STORY_ARCS
): { arc: StoryArc; episode: Episode } | null {
  for (const arc of arcs) {
    const found = arc.episodes.find((ep) => ep.id === episodeId);
    if (found) return { arc, episode: found };
  }
  return null;
}

export function getNextEpisode(
  currentEpisodeId: string,
  order: WatchOrderId,
  arcs: StoryArc[] = STORY_ARCS
): Episode | null {
  const queue = getOrderedEpisodes(order, arcs);
  const idx = queue.findIndex((ep) => ep.id === currentEpisodeId);
  if (idx === -1 || idx + 1 >= queue.length) return null;
  return queue[idx + 1];
}

export function getPreviousEpisode(
  currentEpisodeId: string,
  order: WatchOrderId,
  arcs: StoryArc[] = STORY_ARCS
): Episode | null {
  const queue = getOrderedEpisodes(order, arcs);
  const idx = queue.findIndex((ep) => ep.id === currentEpisodeId);
  if (idx <= 0) return null;
  return queue[idx - 1];
}

export function stepFrame(
  currentTimeSec: number,
  direction: -1 | 1,
  durationSec: number,
  fps: number = DEFAULT_FPS
): { nextTimeSec: number; frameIndex: number } {
  const frameDuration = 1 / fps;
  const safeDuration = Math.max(0, durationSec);
  const currentFrame = Math.round(Math.max(0, currentTimeSec) * fps);
  const targetFrame = Math.max(0, currentFrame + direction);
  const rawNextTime = targetFrame * frameDuration;
  const clampedTime = Math.min(safeDuration, Math.max(0, Number(rawNextTime.toFixed(4))));
  return {
    nextTimeSec: clampedTime,
    frameIndex: Math.round(clampedTime * fps),
  };
}

export function formatTimecode(seconds: number, fps: number = DEFAULT_FPS): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe - Math.floor(safe)) * fps);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}.${pad(frames)}`;
  }
  return `${pad(mins)}:${pad(secs)}.${pad(frames)}`;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

function parseTimestampToSec(raw: string): number {
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':').map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return Number.isFinite(parts[0]) ? parts[0] : 0;
}

export function parseVttOrAss(rawText: string, format: 'vtt' | 'ass'): SubtitleCue[] {
  if (!rawText || !rawText.trim()) return [];
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const cues: SubtitleCue[] = [];

  if (format === 'ass') {
    let idx = 0;
    for (const line of lines) {
      if (!line.startsWith('Dialogue:')) continue;
      const body = line.slice('Dialogue:'.length).trim();
      // Standard ASS Dialogue has 9 commas before Text
      const fields = body.split(',');
      if (fields.length < 10) continue;
      const startSec = parseTimestampToSec(fields[1]);
      const endSec = parseTimestampToSec(fields[2]);
      const speaker = fields[4]?.trim() ?? '';
      const rawContent = fields.slice(9).join(',');
      const cleanedText = rawContent
        .replace(/\{[^}]*\}/g, '')
        .replace(/\\N/g, '\n')
        .replace(/\\n/g, '\n')
        .trim();
      if (!cleanedText) continue;
      cues.push({
        id: `ass-${idx++}`,
        startSec,
        endSec,
        text: cleanedText,
        speaker: speaker || undefined,
      });
    }
    return cues;
  }

  // WebVTT parser
  let i = 0;
  let cueIndex = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (line.includes('-->')) {
      const [startRaw, endRawWithSettings] = line.split('-->');
      const endRaw = endRawWithSettings.trim().split(/\s+/)[0];
      const startSec = parseTimestampToSec(startRaw);
      const endSec = parseTimestampToSec(endRaw);
      const textLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== '') {
        textLines.push(lines[i].replace(/<[^>]+>/g, '').trim());
        i++;
      }
      const text = textLines.join('\n').trim();
      if (text) {
        cues.push({
          id: `vtt-${cueIndex++}`,
          startSec,
          endSec,
          text,
        });
      }
    }
    i++;
  }
  return cues;
}

export function getActiveSubtitleCues(
  cues: SubtitleCue[],
  currentTimeSec: number,
  offsetMs: number = 0
): SubtitleCue[] {
  const adjustedTime = currentTimeSec - offsetMs / 1000;
  return cues.filter((cue) => adjustedTime >= cue.startSec && adjustedTime <= cue.endSec);
}
