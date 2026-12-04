import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Play, Search, SlidersHorizontal } from 'lucide-react';
import {
  HEROINES,
  INSTALLMENTS,
  WATCH_ORDERS,
  type Episode,
  type HeroineName,
  type StoryArc,
  type WatchOrderId,
} from '../data/monogatari-catalog';
import { formatDuration, getOrderedArcs } from '../lib/watch-order';
import {
  ARC_TRANSLATIONS_EN,
  EPISODE_TRANSLATIONS_EN,
  getUiText,
  WATCH_ORDER_TRANSLATIONS_EN,
  type UiLanguage,
} from '../lib/i18n';
import type { WatchProgressRecord } from '../lib/store';
import { ArcLogoBadge } from './ArcLogoBadge';
import { ArcMotifFrame } from './ArcMotifFrame';
import { WatchOrderSwitcher } from './WatchOrderSwitcher';

interface CatalogHomeProps {
  arcs: StoryArc[];
  watchOrder: WatchOrderId;
  lang: UiLanguage;
  onLangChange: (lang: UiLanguage) => void;
  onWatchOrderChange: (order: WatchOrderId) => void;
  progress: Record<string, WatchProgressRecord>;
  onPlayEpisode: (episode: Episode, arc: StoryArc) => void;
  onOpenArc: (arcId: string) => void;
}

export function CatalogHome({
  arcs,
  watchOrder,
  lang,
  onLangChange,
  onWatchOrderChange,
  progress,
  onPlayEpisode,
  onOpenArc,
}: CatalogHomeProps) {
  const t = getUiText(lang);
  const [selectedInstallment, setSelectedInstallment] = useState<string | 'all'>('all');
  const [selectedHeroine, setSelectedHeroine] = useState<HeroineName | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const orderedArcs = useMemo(
    () =>
      getOrderedArcs(
        watchOrder,
        {
          installmentId: selectedInstallment,
          heroine: selectedHeroine,
          searchQuery,
        },
        arcs
      ),
    [arcs, watchOrder, selectedInstallment, selectedHeroine, searchQuery]
  );

  const featuredArc = useMemo(() => {
    const firstInOrder = getOrderedArcs(watchOrder, undefined, arcs)[0];
    return firstInOrder ?? arcs[0];
  }, [arcs, watchOrder]);

  const featuredEpisode = featuredArc?.episodes[0];
  const rawOrderMeta = WATCH_ORDERS.find((o) => o.id === watchOrder) ?? WATCH_ORDERS[0];
  const activeOrderMeta =
    lang === 'en' ? { ...rawOrderMeta, ...WATCH_ORDER_TRANSLATIONS_EN[rawOrderMeta.id] } : rawOrderMeta;

  const totalEpisodes = useMemo(() => arcs.reduce((acc, a) => acc + a.episodes.length, 0), [arcs]);
  const completedCount = useMemo(
    () => Object.values(progress).filter((p) => p.completed).length,
    [progress]
  );

  const installmentMap = useMemo(() => {
    const map = new Map<string, (typeof INSTALLMENTS)[number]>();
    for (const inst of INSTALLMENTS) map.set(inst.id, inst);
    return map;
  }, []);

  const getArcCopy = (arc: StoryArc) => {
    if (lang === 'en' && ARC_TRANSLATIONS_EN[arc.id]) {
      return ARC_TRANSLATIONS_EN[arc.id];
    }
    return { summary: arc.summary, chronologyEra: arc.chronologyEra };
  };

  const getEpisodeCopy = (ep: Episode) => {
    if (lang === 'en' && EPISODE_TRANSLATIONS_EN[ep.id]) {
      return EPISODE_TRANSLATIONS_EN[ep.id];
    }
    return { title: ep.title, synopsis: ep.synopsis };
  };

  const featuredArcCopy = featuredArc ? getArcCopy(featuredArc) : null;
  const featuredEpCopy = featuredEpisode ? getEpisodeCopy(featuredEpisode) : null;

  return (
    <main>
      {/* Hero Split Spotlight */}
      {featuredArc && featuredEpisode && featuredArcCopy && featuredEpCopy && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-[1400px] px-4 sm:px-8 pt-6 pb-10"
        >
          {/* Language Switcher Utility Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#F5F5F0]/10">
            <span className="text-xs font-mono text-[#F5F5F0]/60 tracking-wide">
              {t.brand} · Monogatari Series Archive
            </span>
            <div
              role="group"
              aria-label={t.langSwitch.label}
              className="inline-flex items-center rounded-md overflow-hidden border border-[#F5F5F0]/20 bg-[#121212]"
            >
              <button
                type="button"
                data-testid="lang-vi-btn"
                aria-pressed={lang === 'vi'}
                onClick={() => onLangChange('vi')}
                className={`px-3 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  lang === 'vi'
                    ? 'bg-[#F5F5F0] text-[#0A0A0A] font-semibold'
                    : 'text-[#F5F5F0]/70 hover:text-[#F5F5F0] hover:bg-[#1B1B1B]'
                }`}
              >
                Tiếng Việt
              </button>
              <button
                type="button"
                data-testid="lang-en-btn"
                aria-pressed={lang === 'en'}
                onClick={() => onLangChange('en')}
                className={`px-3 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#F5F5F0] text-[#0A0A0A] font-semibold'
                    : 'text-[#F5F5F0]/70 hover:text-[#F5F5F0] hover:bg-[#1B1B1B]'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between rounded-xl border border-[#F5F5F0]/15 bg-[#121212] p-6 sm:p-10">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#E0A800] mb-4">
                  <span>
                    {activeOrderMeta.shortName} · {t.hero.openingTag}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredArcCopy.chronologyEra}</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-tight text-[#F5F5F0] leading-[1.06] mb-3 text-balance">
                  {featuredArc.title}
                </h1>
                <p className="font-mono text-sm text-[#F5F5F0]/60 mb-6">
                  {featuredArc.japaneseTitle} · {t.hero.narrator}: {featuredArc.narrator}
                </p>

                <p className="text-sm sm:text-base text-[#F5F5F0]/80 leading-relaxed max-w-prose mb-8">
                  {featuredArcCopy.summary}
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#F5F5F0]/65 border-t border-[#F5F5F0]/12 pt-5">
                  <span>
                    {t.hero.arcHeroine}: {featuredArc.heroine}
                  </span>
                  <span aria-hidden="true">/</span>
                  <span>{featuredEpisode.code}</span>
                  <span aria-hidden="true">/</span>
                  <span>{formatDuration(featuredEpisode.durationSec)}</span>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onPlayEpisode(featuredEpisode, featuredArc)}
                    className="inline-flex items-center gap-2.5 px-6 py-3 rounded-md bg-[#D90429] text-[#F5F5F0] text-sm font-semibold hover:bg-[#b50322] hover:-translate-y-0.5 active:translate-y-0 hover:shadow-[0_8px_24px_rgba(217,4,41,0.38)] transition-all duration-200 cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {t.hero.playBtn} {featuredEpisode.code}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative rounded-xl border border-[#F5F5F0]/15 bg-[#0A0A0A] min-h-[340px] lg:min-h-[450px] overflow-hidden group flex items-center justify-center p-6">
              {/* Blurred ambient Light Novel backdrop */}
              <img
                src={featuredEpisode.thumbnailUrl || featuredArc.coverImage}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover blur-2xl scale-115 opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/45 to-[#0A0A0A]/55" />

              {/* Framed Portrait VOFAN Light Novel Cover */}
              <div className="relative z-[5] h-[270px] sm:h-[330px] aspect-[3/4.2] rounded-lg overflow-hidden border border-[#F5F5F0]/30 shadow-[0_22px_50px_rgba(0,0,0,0.9)] transition-transform duration-700 group-hover:scale-[1.03]">
                <img
                  src={featuredEpisode.thumbnailUrl || featuredArc.coverImage}
                  alt={`${featuredArc.title} — ${featuredArc.heroine}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Symbolic Animal Motif Frame per Arc */}
              <ArcMotifFrame arc={featuredArc} lang={lang} variant="hero" />

              {/* Official Wiki Glowing Calligraphy Logo pinned in Top-Right Corner */}
              <div className="absolute top-4 right-4 z-20">
                <ArcLogoBadge arc={featuredArc} size="md" />
              </div>

              <div className="absolute bottom-0 left-0 right-0 z-20 p-6 pr-32 flex items-end justify-between gap-4 bg-gradient-to-t from-[#0A0A0A]/95 via-[#0A0A0A]/60 to-transparent">
                <div>
                  <div className="font-mono text-xs text-[#E0A800] mb-1">
                    {featuredEpisode.code} · {featuredArc.heroine}
                  </div>
                  <div className="font-display text-2xl font-semibold text-[#F5F5F0]">
                    {featuredEpCopy.title}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3-Column Structural Metric Strip below Hero Split */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 rounded-xl overflow-hidden border border-[#F5F5F0]/15 bg-[#0F0F0F] divide-y sm:divide-y-0 sm:divide-x divide-[#F5F5F0]/12">
            <div className="p-4 sm:p-5">
              <div className="text-xs text-[#F5F5F0]/55 mb-1">{t.hero.statArcs}</div>
              <div className="font-mono text-lg font-semibold text-[#F5F5F0]">
                {t.hero.statArcsVal(arcs.length, totalEpisodes)}
              </div>
            </div>
            <div className="p-4 sm:p-5">
              <div className="text-xs text-[#F5F5F0]/55 mb-1">{t.hero.statOrder}</div>
              <div className="font-mono text-lg font-semibold text-[#E0A800]">
                {activeOrderMeta.shortName}
              </div>
            </div>
            <div className="p-4 sm:p-5">
              <div className="text-xs text-[#F5F5F0]/55 mb-1">{t.hero.statProgress}</div>
              <div className="font-mono text-lg font-semibold text-[#F5F5F0]">
                {t.hero.statProgressVal(completedCount, totalEpisodes)}
              </div>
            </div>
          </div>
        </motion.section>
      )}

      {/* Watch Order Switcher */}
      <WatchOrderSwitcher value={watchOrder} lang={lang} onChange={onWatchOrderChange} />

      {/* Catalog Filter & Arc Archive */}
      <section id="catalog" className="mx-auto max-w-[1400px] px-4 sm:px-8 py-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-mono text-[#F5F5F0]/55 mb-2">
              {t.catalog.kickerPrefix} {activeOrderMeta.name}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F5F0]">
              {t.catalog.title}
            </h2>
          </div>

          {/* Search and Heroine Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <label htmlFor="catalog-search" className="sr-only">
                {t.catalog.searchLabel}
              </label>
              <Search className="w-4 h-4 text-[#F5F5F0]/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.catalog.searchPlaceholder}
                className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-md bg-[#141414] border border-[#F5F5F0]/18 text-sm text-[#F5F5F0] placeholder:text-[#F5F5F0]/40 focus:outline-none focus:border-[#E0A800] transition-colors"
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="heroine-filter" className="sr-only">
                {t.catalog.heroineFilterLabel}
              </label>
              <SlidersHorizontal className="w-4 h-4 text-[#F5F5F0]/55 shrink-0" />
              <select
                id="heroine-filter"
                value={selectedHeroine}
                onChange={(e) => setSelectedHeroine(e.target.value as HeroineName | 'all')}
                className="rounded-md bg-[#141414] border border-[#F5F5F0]/18 text-sm text-[#F5F5F0] px-3 py-2 focus:outline-none focus:border-[#E0A800] transition-colors cursor-pointer"
              >
                <option value="all">{t.catalog.allHeroines}</option>
                {HEROINES.map((heroine) => (
                  <option key={heroine} value={heroine}>
                    {heroine}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Installment Filter Segmented Controls */}
        <div
          role="tablist"
          aria-label={lang === 'en' ? 'Installment filter' : 'Lọc theo phần'}
          className="flex flex-wrap items-center gap-2 pb-4 mb-8 border-b border-[#F5F5F0]/12"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedInstallment === 'all'}
            onClick={() => setSelectedInstallment('all')}
            className={`px-4 py-2 rounded-md text-xs sm:text-sm font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 ${
              selectedInstallment === 'all'
                ? 'bg-[#F5F5F0] text-[#0A0A0A] border-[#F5F5F0] font-semibold shadow-[0_4px_14px_rgba(245,245,240,0.16)]'
                : 'bg-[#121212] text-[#F5F5F0]/70 border-[#F5F5F0]/15 hover:text-[#F5F5F0] hover:border-[#F5F5F0]/40'
            }`}
          >
            {t.catalog.allInstallments}
          </button>
          {INSTALLMENTS.map((installment) => {
            const active = selectedInstallment === installment.id;
            return (
              <button
                key={installment.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedInstallment(installment.id)}
                className={`px-4 py-2 rounded-md text-xs sm:text-sm font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 ${
                  active
                    ? 'bg-[#D90429] text-[#F5F5F0] border-[#D90429] font-semibold shadow-[0_4px_16px_rgba(217,4,41,0.34)]'
                    : 'bg-[#121212] text-[#F5F5F0]/70 border-[#F5F5F0]/15 hover:text-[#F5F5F0] hover:border-[#F5F5F0]/40'
                }`}
              >
                {installment.title}
              </button>
            );
          })}
        </div>

        {/* Empty State */}
        {orderedArcs.length === 0 ? (
          <div className="rounded-lg border border-[#F5F5F0]/15 bg-[#121212] p-12 text-center">
            <div className="font-display text-2xl text-[#F5F5F0] mb-2">{t.catalog.emptyTitle}</div>
            <p className="text-sm text-[#F5F5F0]/60 mb-6">{t.catalog.emptyDesc}</p>
            <button
              type="button"
              onClick={() => {
                setSelectedInstallment('all');
                setSelectedHeroine('all');
                setSearchQuery('');
              }}
              className="px-5 py-2.5 rounded-md bg-[#F5F5F0] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E0A800] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
            >
              {t.catalog.resetFilters}
            </button>
          </div>
        ) : (
          <div data-testid="arc-grid" className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {orderedArcs.map((arc, index) => {
              const installment = installmentMap.get(arc.installmentId);
              const arcCompletedCount = arc.episodes.filter((ep) => progress[ep.id]?.completed).length;
              const arcCopy = getArcCopy(arc);

              return (
                <motion.article
                  key={arc.id}
                  data-arc-id={arc.id}
                  role="link"
                  tabIndex={0}
                  aria-label={lang === 'en' ? `Open ${arc.title} details` : `Mở chi tiết ${arc.title}`}
                  onClick={() => onOpenArc(arc.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onOpenArc(arc.id);
                    }
                  }}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.28) }}
                  className="group cursor-pointer rounded-lg overflow-hidden border border-[#F5F5F0]/15 bg-[#121212] flex flex-col justify-between hover:border-[#F5F5F0]/35 hover:shadow-[0_14px_32px_rgba(0,0,0,0.45)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E0A800] transition-all duration-300"
                >
                  <div>
                    <div className="relative h-64 sm:h-[268px] overflow-hidden border-b border-[#F5F5F0]/12 bg-[#0A0A0A] group">
                      {/* Ambient Light Novel Cover Backdrop */}
                      <img
                        src={arc.coverImage}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover blur-xl scale-115 opacity-30 transition-transform duration-700 group-hover:scale-125"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/75 via-[#0A0A0A]/55 to-[#0A0A0A]/85" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/95 via-transparent to-[#0A0A0A]/45" />

                      {/* Symbolic Oddity Animal Frame */}
                      <ArcMotifFrame arc={arc} lang={lang} variant="card" />

                      {/* Top bar: Index Tag & Official Glowing Wiki Logo */}
                      <div className="absolute top-3.5 left-3.5 right-3.5 z-20 flex items-start justify-between gap-4">
                        <span className="rounded-md font-mono text-xs bg-[#0A0A0A]/88 backdrop-blur-sm text-[#F5F5F0] px-2.5 py-1 border border-[#F5F5F0]/20">
                          {String(index + 1).padStart(2, '0')} · {installment?.title ?? arc.installmentId}
                        </span>
                        <ArcLogoBadge arc={arc} size="sm" />
                      </div>

                      {/* Split Showcase: Portrait Light Novel Cover on Left + Arc Title on Right */}
                      <div className="relative z-20 h-full px-4 sm:px-5 pt-12 pb-4 flex items-end gap-4 sm:gap-5">
                        <div className="h-[180px] sm:h-[192px] aspect-[3/4.2] shrink-0 rounded-md overflow-hidden border border-[#F5F5F0]/30 shadow-[0_12px_28px_rgba(0,0,0,0.88)] bg-[#141414] transition-transform duration-500 group-hover:scale-[1.04]">
                          <img
                            src={arc.coverImage}
                            alt={`${arc.title} — ${arc.heroine}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="min-w-0 flex-1 pb-6 pr-2">
                          <div className="font-mono text-xs text-[#E0A800] mb-1 truncate">
                            {arc.heroine}
                          </div>
                          <div className="font-mono text-[11px] text-[#F5F5F0]/65 mb-2 truncate">
                            {t.hero.narrator}: {arc.narrator}
                          </div>
                          <h3 className="font-display text-2xl sm:text-[1.65rem] font-semibold text-[#F5F5F0] leading-tight">
                            {arc.title}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#F5F5F0]/55 mb-3">
                        <span>{arc.japaneseTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>{arcCopy.chronologyEra}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t.catalog.completedLabel} {arcCompletedCount}/{arc.episodes.length}
                        </span>
                      </div>

                      <p className="text-sm text-[#F5F5F0]/78 leading-relaxed mb-5">
                        {arcCopy.summary}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F5F5F0]/12 pt-4">
                        <div className="flex items-center gap-2 font-mono text-xs text-[#F5F5F0]/55">
                          <span>{arc.releaseYear}</span>
                          <span aria-hidden="true">·</span>
                          <span>{arc.episodes.length} {lang === 'en' ? 'episodes' : 'tập'}</span>
                        </div>
                        <span className="inline-flex items-center gap-2 rounded-md border border-[#E0A800]/40 px-3 py-1.5 text-xs font-semibold text-[#E0A800] transition-colors group-hover:bg-[#E0A800]/10">
                          {lang === 'en' ? 'Arc details' : 'Xem chi tiết Arc'}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
