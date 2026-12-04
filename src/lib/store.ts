import fs from 'node:fs';
import path from 'node:path';
import type {
  Episode,
  HeroineName,
  SubtitleTrack,
  WatchOrderId,
} from '../data/monogatari-catalog';
import { isAssSubtitleLocation } from './r2';

export interface WatchProgressRecord {
  episodeId: string;
  positionSec: number;
  durationSec: number;
  completed: boolean;
  watchOrder: WatchOrderId;
  updatedAt: string;
}

export interface EpisodeOverride {
  r2VideoKey?: string;
  r2HlsKey?: string;
  r2Subtitles?: SubtitleTrack[];
  thumbnailUrl?: string;
  code?: string;
  title?: string;
  japaneseTitle?: string;
  heroine?: HeroineName;
  narrator?: string;
  synopsis?: string;
  durationSec?: number;
  opStartSec?: number;
  opEndSec?: number;
  edStartSec?: number;
  edEndSec?: number;
  updatedAt: string;
}

export interface ArcOverride {
  coverImage?: string;
  bannerImage?: string;
  updatedAt: string;
}

export interface PersistedAppState {
  adminCredentialHash?: string;
  progress: Record<string, WatchProgressRecord>;
  episodeOverrides: Record<string, EpisodeOverride>;
  arcOverrides: Record<string, ArcOverride>;
  customEpisodes: Record<string, Episode>;
  deletedEpisodeIds: string[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STATE_FILE = path.resolve(DATA_DIR, 'app-state.json');

let memoryState: PersistedAppState | null = null;

function defaultState(): PersistedAppState {
  return {
    progress: {},
    episodeOverrides: {},
    arcOverrides: {},
    customEpisodes: {},
    deletedEpisodeIds: [],
  };
}

export function loadStore(): PersistedAppState {
  if (memoryState) return memoryState;
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
      const episodeOverrides =
        parsed.episodeOverrides && typeof parsed.episodeOverrides === 'object'
          ? parsed.episodeOverrides
          : {};
      for (const override of Object.values(episodeOverrides)) {
        if (!override || typeof override !== 'object') continue;
        if (!Array.isArray(override.r2Subtitles)) continue;
        override.r2Subtitles = override.r2Subtitles
          .filter((subtitle) => subtitle && isAssSubtitleLocation(subtitle.r2Key))
          .map((subtitle) => ({ ...subtitle, format: 'ass' }));
      }
      memoryState = {
        adminCredentialHash:
          typeof parsed.adminCredentialHash === 'string' ? parsed.adminCredentialHash : undefined,
        progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
        episodeOverrides,
        arcOverrides:
          parsed.arcOverrides && typeof parsed.arcOverrides === 'object' ? parsed.arcOverrides : {},
        customEpisodes:
          parsed.customEpisodes && typeof parsed.customEpisodes === 'object'
            ? parsed.customEpisodes
            : {},
        deletedEpisodeIds: Array.isArray(parsed.deletedEpisodeIds)
          ? parsed.deletedEpisodeIds.filter((id): id is string => typeof id === 'string')
          : [],
      };
      return memoryState;
    }
  } catch {
    // Fall back to fresh state if JSON file is corrupted
  }
  memoryState = defaultState();
  return memoryState;
}

export function saveStore(nextState: PersistedAppState): void {
  memoryState = nextState;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(nextState, null, 2), 'utf8');
  } catch {
    // Continue with in-memory state if filesystem is read-only
  }
}

export function upsertWatchProgress(record: WatchProgressRecord): Record<string, WatchProgressRecord> {
  const state = loadStore();
  state.progress[record.episodeId] = record;
  saveStore(state);
  return state.progress;
}

export function upsertEpisodeOverride(
  episodeId: string,
  override: Partial<Omit<EpisodeOverride, 'updatedAt'>>
): Record<string, EpisodeOverride> {
  const state = loadStore();
  const existing = state.episodeOverrides[episodeId] ?? {};
  state.episodeOverrides[episodeId] = {
    ...existing,
    ...override,
    r2VideoKey: override.r2VideoKey !== undefined ? override.r2VideoKey : existing.r2VideoKey,
    r2HlsKey: override.r2HlsKey !== undefined ? override.r2HlsKey : existing.r2HlsKey,
    r2Subtitles:
      override.r2Subtitles && override.r2Subtitles.length > 0
        ? override.r2Subtitles
        : existing.r2Subtitles,
    updatedAt: new Date().toISOString(),
  };
  saveStore(state);
  return state.episodeOverrides;
}

export function upsertArcOverride(
  arcId: string,
  override: Partial<Omit<ArcOverride, 'updatedAt'>>
): Record<string, ArcOverride> {
  const state = loadStore();
  const existing = state.arcOverrides[arcId] ?? {};
  state.arcOverrides[arcId] = {
    ...existing,
    ...override,
    updatedAt: new Date().toISOString(),
  };
  saveStore(state);
  return state.arcOverrides;
}

export function upsertCustomEpisode(episode: Episode): Episode {
  const state = loadStore();
  state.customEpisodes[episode.id] = episode;
  state.deletedEpisodeIds = state.deletedEpisodeIds.filter((id) => id !== episode.id);
  saveStore(state);
  return episode;
}

export function deletePersistedEpisode(episodeId: string): void {
  const state = loadStore();
  delete state.customEpisodes[episodeId];
  delete state.episodeOverrides[episodeId];
  delete state.progress[episodeId];
  if (!state.deletedEpisodeIds.includes(episodeId)) {
    state.deletedEpisodeIds.push(episodeId);
  }
  saveStore(state);
}
