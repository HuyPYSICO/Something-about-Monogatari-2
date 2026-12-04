import { ArrowLeft, Check, Play } from 'lucide-react';
import type { Episode, StoryArc } from '../data/monogatari-catalog';
import { ARC_TRANSLATIONS_EN, EPISODE_TRANSLATIONS_EN, type UiLanguage } from '../lib/i18n';
import type { WatchProgressRecord } from '../lib/store';
import { formatDuration } from '../lib/watch-order';
import { ArcHeroBanner } from './ArcHeroBanner';

interface ArcDetailPageProps {
  arc: StoryArc;
  lang: UiLanguage;
  progress: Record<string, WatchProgressRecord>;
  onBack: () => void;
  onPlayEpisode: (episode: Episode, arc: StoryArc) => void;
}

export function ArcDetailPage({
  arc,
  lang,
  progress,
  onBack,
  onPlayEpisode,
}: ArcDetailPageProps) {
  const isEnglish = lang === 'en';
  const arcCopy = isEnglish ? ARC_TRANSLATIONS_EN[arc.id] : undefined;

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-8 py-8 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-md border border-[#F5F5F0]/15 bg-[#121212] px-3.5 py-2 text-sm text-[#F5F5F0]/80 transition-colors hover:border-[#E0A800]/60 hover:text-[#E0A800]"
      >
        <ArrowLeft className="h-4 w-4" />
        {isEnglish ? 'Back to library' : 'Quay lại thư viện'}
      </button>

      <ArcHeroBanner key={arc.id} arc={arc} lang={lang} progress={progress} />

      <section className="rounded-xl border border-[#F5F5F0]/12 bg-[#121212] p-5 sm:p-7">
        <h2 className="font-display text-xl font-semibold text-[#E0A800]">
          {isEnglish ? 'Story background' : 'Tóm tắt bối cảnh'}
        </h2>
        <p className="mt-3 max-w-4xl leading-relaxed text-[#F5F5F0]/80">
          {arcCopy?.summary ?? arc.summary}
        </p>
        <div className="mt-4 text-xs font-mono text-[#F5F5F0]/50">
          {arcCopy?.chronologyEra ?? arc.chronologyEra}
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#E0A800]">
              {isEnglish ? 'Episode guide' : 'Danh sách tập'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold">
              {isEnglish ? `${arc.episodes.length} episodes` : `${arc.episodes.length} tập phim`}
            </h2>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {[...arc.episodes]
            .sort((a, b) => a.episodeNumber - b.episodeNumber)
            .map((episode) => {
              const isCompleted = progress[episode.id]?.completed;
              const episodeTitle =
                isEnglish && EPISODE_TRANSLATIONS_EN[episode.id]
                  ? EPISODE_TRANSLATIONS_EN[episode.id].title
                  : episode.title;

              return (
                <article
                  key={episode.id}
                  className="flex items-center gap-4 rounded-lg border border-[#F5F5F0]/12 bg-[#121212] p-3 transition-colors hover:border-[#F5F5F0]/30"
                >
                  <img
                    src={episode.thumbnailUrl || arc.coverImage}
                    alt=""
                    aria-hidden="true"
                    className="h-20 w-14 shrink-0 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-xs text-[#E0A800]">
                      {episode.code} <span className="text-[#F5F5F0]/45">· {formatDuration(episode.durationSec)}</span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-medium text-[#F5F5F0]">{episodeTitle}</h3>
                    {isCompleted && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs text-[#E0A800]">
                        <Check className="h-3.5 w-3.5" />
                        {isEnglish ? 'Watched' : 'Đã xem'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onPlayEpisode(episode, arc)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#D90429] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#b50322]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {isEnglish ? 'Watch' : 'Xem'}
                  </button>
                </article>
              );
            })}
        </div>
      </section>
    </main>
  );
}
