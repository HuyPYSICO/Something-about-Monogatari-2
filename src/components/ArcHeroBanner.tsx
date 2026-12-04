import { useState } from 'react';
import { Star } from 'lucide-react';
import type { StoryArc } from '../data/monogatari-catalog';
import type { UiLanguage } from '../lib/i18n';
import type { WatchProgressRecord } from '../lib/store';
import { ArcLogoBadge } from './ArcLogoBadge';
import { ArcMotifFrame } from './ArcMotifFrame';

const ARC_RATING_STORAGE_PREFIX = 'sam_arc_rating:';

interface ArcHeroBannerProps {
  arc: StoryArc;
  lang: UiLanguage;
  progress: Record<string, WatchProgressRecord>;
  headingLevel?: 'h1' | 'h2';
}

export function ArcHeroBanner({ arc, lang, progress, headingLevel = 'h1' }: ArcHeroBannerProps) {
  const [rating, setRating] = useState(() => {
    try {
      const saved = Number(window.localStorage.getItem(`${ARC_RATING_STORAGE_PREFIX}${arc.id}`));
      return Number.isInteger(saved) && saved >= 1 && saved <= 5 ? saved : 0;
    } catch {
      return 0;
    }
  });
  const isEnglish = lang === 'en';
  const completedCount = arc.episodes.filter((episode) => progress[episode.id]?.completed).length;
  const Heading = headingLevel;

  const handleRate = (nextRating: number) => {
    setRating(nextRating);
    try {
      window.localStorage.setItem(`${ARC_RATING_STORAGE_PREFIX}${arc.id}`, String(nextRating));
    } catch {
      // Keep the current rating for this page even if storage is unavailable.
    }
  };

  return (
    <section className="relative isolate overflow-hidden rounded-xl border border-[#F5F5F0]/15 bg-[#0A0A0A]">
      <img
        src={arc.bannerImage || arc.coverImage}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/95 via-[#0A0A0A]/75 to-[#0A0A0A]/90" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/90 via-transparent to-[#0A0A0A]/45" />

      <div className="relative z-10 grid gap-7 p-5 sm:p-8 md:grid-cols-[220px_minmax(0,1fr)] md:items-center">
        <div className="mx-auto w-40 overflow-hidden rounded-lg border border-[#F5F5F0]/25 shadow-[0_18px_48px_rgba(0,0,0,0.7)] sm:w-48 md:w-full">
          <img
            src={arc.coverImage}
            alt={`${arc.title} — ${arc.heroine}`}
            className="aspect-[3/4.2] w-full object-cover"
          />
        </div>

        <div className="min-w-0 pb-2 md:pr-24">
          <div className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-[#E0A800]">
            {arc.japaneseTitle}
          </div>
          <Heading className="font-display text-3xl font-semibold leading-tight text-[#F5F5F0] sm:text-5xl">
            {arc.title}
          </Heading>
          <p className="mt-2 text-sm text-[#F5F5F0]/65">
            {arc.heroine} <span aria-hidden="true">·</span>{' '}
            {isEnglish ? 'Narrator' : 'Người dẫn chuyện'}: {arc.narrator}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-[#F5F5F0]/12 bg-black/35 px-3 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-[#F5F5F0]/50">
                {isEnglish ? 'Release year' : 'Năm ra mắt'}
              </div>
              <div className="mt-1 font-mono text-sm text-[#F5F5F0]">{arc.releaseYear}</div>
            </div>
            <div className="rounded-md border border-[#F5F5F0]/12 bg-black/35 px-3 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-[#F5F5F0]/50">
                {isEnglish ? 'Episodes' : 'Số tập'}
              </div>
              <div className="mt-1 font-mono text-sm text-[#F5F5F0]">{arc.episodes.length}</div>
            </div>
            <div className="col-span-2 rounded-md border border-[#F5F5F0]/12 bg-black/35 px-3 py-2.5 sm:col-span-1">
              <div className="text-[11px] uppercase tracking-wider text-[#F5F5F0]/50">
                {isEnglish ? 'Watched' : 'Đã xem'}
              </div>
              <div className="mt-1 font-mono text-sm text-[#F5F5F0]">
                {completedCount}/{arc.episodes.length}
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="text-xs font-mono uppercase tracking-wider text-[#F5F5F0]/65">
              {isEnglish ? 'Rate this arc' : 'Đánh giá arc này'}
            </div>
            <div className="mt-2 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={isEnglish ? `Rate ${value} out of 5 stars` : `Đánh giá ${value} trên 5 sao`}
                  aria-pressed={rating === value}
                  onClick={() => handleRate(value)}
                  className="rounded p-1 text-[#E0A800] transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E0A800]"
                >
                  <Star
                    className={`h-6 w-6 ${value <= rating ? 'fill-current' : 'fill-transparent text-[#F5F5F0]/30'}`}
                  />
                </button>
              ))}
              <span className="ml-2 text-sm text-[#F5F5F0]/65" aria-live="polite">
                {rating ? `${rating}/5` : isEnglish ? 'Not rated' : 'Chưa đánh giá'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <ArcMotifFrame arc={arc} lang={lang} variant="hero" />
      <div className="absolute right-4 top-4 z-20 hidden sm:block">
        <ArcLogoBadge arc={arc} size="md" />
      </div>
    </section>
  );
}
