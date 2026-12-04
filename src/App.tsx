import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  STORY_ARCS,
  WATCH_ORDERS,
  type Episode,
  type StoryArc,
  type WatchOrderId,
} from './data/monogatari-catalog';
import { findEpisodeById, getOrderedArcs } from './lib/watch-order';
import {
  getUiText,
  WATCH_ORDER_TRANSLATIONS_EN,
  type UiLanguage,
} from './lib/i18n';
import type { WatchProgressRecord } from './lib/store';
import { TopNav, type AppRoute } from './components/TopNav';
import { CatalogHome } from './components/CatalogHome';
import { ArcDetailPage } from './components/ArcDetailPage';
import { MonogatariPlayer } from './components/MonogatariPlayer';
import { AdminStudio } from './components/AdminStudio';
import { ShaftCutOverlay, type ShaftCutState } from './components/ShaftCutOverlay';

const WATCH_ORDER_STORAGE_KEY = 'koyomi_watch_order';
const UI_LANG_STORAGE_KEY = 'sam_ui_lang';

function parseInitialRoute(): { route: AppRoute; episodeId: string; arcId: string } {
  const path = window.location.pathname;
  if (path.startsWith('/watch/')) {
    const epId = decodeURIComponent(path.slice('/watch/'.length).replace(/\/+$/, ''));
    return { route: 'watch', episodeId: epId || 'bake-01', arcId: '' };
  }
  if (path.startsWith('/arc/')) {
    const arcId = decodeURIComponent(path.slice('/arc/'.length).replace(/\/+$/, ''));
    return { route: 'arc', episodeId: 'bake-01', arcId };
  }
  if (path === '/admin') {
    return { route: 'admin', episodeId: 'bake-01', arcId: '' };
  }
  return { route: 'home', episodeId: 'bake-01', arcId: '' };
}

export default function App() {
  const initial = parseInitialRoute();
  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [activeEpisodeId, setActiveEpisodeId] = useState<string>(initial.episodeId);
  const [activeArcId, setActiveArcId] = useState<string>(initial.arcId);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [lang, setLang] = useState<UiLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(UI_LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'vi') return saved;
    } catch {
      // ignore storage errors
    }
    return 'vi';
  });

  const [watchOrder, setWatchOrder] = useState<WatchOrderId>(() => {
    try {
      const saved = window.localStorage.getItem(WATCH_ORDER_STORAGE_KEY);
      if (saved === 'broadcast' || saved === 'chronological' || saved === 'light-novel') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'light-novel';
  });

  const [arcs, setArcs] = useState<StoryArc[]>(STORY_ARCS);
  const [progress, setProgress] = useState<Record<string, WatchProgressRecord>>({});
  const [shaftCut, setShaftCut] = useState<ShaftCutState>({
    active: false,
    variant: 'kurokoma',
    kanji: '物',
    caption: '',
    sceneCode: 'SCENE // 01',
  });
  const cutTimerRef = useRef<number | null>(null);
  const sceneCounterRef = useRef<number>(1);

  const t = getUiText(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(UI_LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  const handleLangChange = useCallback((nextLang: UiLanguage) => {
    setLang(nextLang);
  }, []);

  // Longer solid single-color hold (~1100ms) with 350ms smooth fade-in & fade-out in ShaftCutOverlay
  const triggerShaftCut = useCallback(
    (variant: 'kurokoma' | 'akakoma' | 'shirokoma', kanji: string, caption: string) => {
      if (cutTimerRef.current) {
        window.clearTimeout(cutTimerRef.current);
      }
      const nextScene = String(sceneCounterRef.current++).padStart(3, '0');
      setShaftCut({
        active: true,
        variant,
        kanji,
        caption,
        sceneCode: `SCENE // ${nextScene}`,
      });
      cutTimerRef.current = window.setTimeout(() => {
        setShaftCut((prev) => ({ ...prev, active: false }));
      }, 1100);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (cutTimerRef.current) window.clearTimeout(cutTimerRef.current);
    };
  }, []);

  const loadCatalogAndProgress = useCallback(() => {
    fetch('/api/catalog')
      .then((res) => res.json())
      .then((data: { arcs?: StoryArc[] }) => {
        if (Array.isArray(data.arcs) && data.arcs.length > 0) setArcs(data.arcs);
      })
      .catch(() => undefined);

    fetch('/api/progress')
      .then((res) => res.json())
      .then((data: { progress?: Record<string, WatchProgressRecord> }) => {
        if (data.progress) setProgress(data.progress);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadCatalogAndProgress();
  }, [loadCatalogAndProgress]);

  const navigateTo = useCallback(
    (nextRoute: AppRoute, targetId?: string) => {
      const targetEp = targetId || activeEpisodeId;
      const targetArc = targetId || activeArcId;
      let targetUrl = '/';
      if (nextRoute === 'watch') targetUrl = `/watch/${encodeURIComponent(targetEp)}`;
      if (nextRoute === 'admin') targetUrl = '/admin';
      if (nextRoute === 'arc' && targetArc) targetUrl = `/arc/${encodeURIComponent(targetArc)}`;

      if (window.location.pathname !== targetUrl) {
        window.history.pushState({}, '', targetUrl);
      }

      if (nextRoute === 'watch' && targetId) {
        const match = findEpisodeById(targetId, arcs);
        if (match) {
          triggerShaftCut(
            match.arc.themeColor === '#D90429'
              ? 'akakoma'
              : match.arc.themeColor === '#F5F5F0'
                ? 'shirokoma'
                : 'kurokoma',
            match.arc.kanjiMark,
            `${match.arc.title} · ${match.episode.title}`
          );
        }
        setActiveEpisodeId(targetId);
      } else if (nextRoute === 'arc' && targetId) {
        setActiveArcId(targetId);
      } else if (nextRoute === 'home' && (route === 'watch' || route === 'arc')) {
        triggerShaftCut('kurokoma', '書', t.brand);
      } else if (nextRoute === 'admin' && route !== 'admin') {
        triggerShaftCut('kurokoma', '秘', 'ADMINISTRATOR CONSOLE');
      }

      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [activeArcId, activeEpisodeId, arcs, route, t.brand, triggerShaftCut]
  );

  // Keyboard shortcut Ctrl+Shift+A (or Cmd+Shift+A) also opens Admin Console
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        navigateTo('admin');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigateTo]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseInitialRoute();
      setRoute(next.route);
      if (next.episodeId) setActiveEpisodeId(next.episodeId);
      if (next.arcId) setActiveArcId(next.arcId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleWatchOrderChange = useCallback(
    (order: WatchOrderId) => {
      setWatchOrder(order);
      try {
        window.localStorage.setItem(WATCH_ORDER_STORAGE_KEY, order);
      } catch {
        // ignore storage errors
      }
      const orderMeta = WATCH_ORDERS.find((o) => o.id === order);
      const caption =
        lang === 'en'
          ? WATCH_ORDER_TRANSLATIONS_EN[order].name
          : (orderMeta?.name ?? 'Thứ tự xem');

      triggerShaftCut(
        order === 'chronological' ? 'akakoma' : order === 'broadcast' ? 'shirokoma' : 'kurokoma',
        order === 'light-novel' ? '書' : order === 'broadcast' ? '映' : '時',
        caption
      );
    },
    [lang, triggerShaftCut]
  );

  const handlePlayEpisode = useCallback(
    (episode: Episode) => {
      navigateTo('watch', episode.id);
    },
    [navigateTo]
  );

  const handleSaveProgress = useCallback(
    (payload: { episodeId: string; positionSec: number; durationSec: number; completed: boolean }) => {
      const optimistic: WatchProgressRecord = {
        ...payload,
        watchOrder,
        updatedAt: new Date().toISOString(),
      };
      setProgress((prev) => ({ ...prev, [payload.episodeId]: optimistic }));

      fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, watchOrder }),
      }).catch(() => undefined);
    },
    [watchOrder]
  );

  const latestWatched = Object.values(progress).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  )[0];
  const firstInActiveOrder = getOrderedArcs(watchOrder, undefined, arcs)[0]?.episodes[0];
  const resumeEpisodeId = latestWatched?.episodeId || firstInActiveOrder?.id || 'bake-01';
  const activeArc = arcs.find((arc) => arc.id === activeArcId);

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-[#F5F5F0]">
      <ShaftCutOverlay cut={shaftCut} />

      <TopNav
        activeRoute={route === 'arc' ? 'home' : route}
        lang={lang}
        onNavigate={navigateTo}
        playerEpisodeId={resumeEpisodeId}
      />

      <div className="flex-1">
        <AnimatePresence mode="wait">
          {route === 'home' && (
            <motion.div
              key="view-home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
            >
              <CatalogHome
                arcs={arcs}
                watchOrder={watchOrder}
                lang={lang}
                onLangChange={handleLangChange}
                onWatchOrderChange={handleWatchOrderChange}
                progress={progress}
                onPlayEpisode={handlePlayEpisode}
                onOpenArc={(arcId) => navigateTo('arc', arcId)}
              />
            </motion.div>
          )}

          {route === 'arc' && (
            <motion.div
              key={`view-arc-${activeArcId}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
            >
              {activeArc ? (
                <ArcDetailPage
                  arc={activeArc}
                  lang={lang}
                  progress={progress}
                  onBack={() => navigateTo('home')}
                  onPlayEpisode={handlePlayEpisode}
                />
              ) : (
                <main className="mx-auto max-w-[1200px] px-4 sm:px-8 py-16 text-center">
                  <p className="text-[#F5F5F0]/70">
                    {lang === 'en' ? 'Story arc not found.' : 'Không tìm thấy arc này.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTo('home')}
                    className="mt-4 rounded-md bg-[#D90429] px-4 py-2 text-sm font-semibold text-white hover:bg-[#b50322]"
                  >
                    {lang === 'en' ? 'Back to library' : 'Quay lại thư viện'}
                  </button>
                </main>
              )}
            </motion.div>
          )}

          {route === 'watch' && (
            <motion.div
              key={`view-watch-${activeEpisodeId}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
            >
              <MonogatariPlayer
                arcs={arcs}
                episodeId={activeEpisodeId}
                watchOrder={watchOrder}
                lang={lang}
                onLangChange={handleLangChange}
                onWatchOrderChange={handleWatchOrderChange}
                progress={progress}
                onSaveProgress={handleSaveProgress}
                onSelectEpisode={(epId) => navigateTo('watch', epId)}
                onBackToCatalog={() => navigateTo('home')}
              />
            </motion.div>
          )}

          {route === 'admin' && (
            <motion.div
              key="view-admin"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
            >
              <AdminStudio
                arcs={arcs}
                lang={lang}
                token={adminToken}
                onTokenChange={setAdminToken}
                onLangChange={handleLangChange}
                onRefreshCatalog={loadCatalogAndProgress}
                onOpenEpisode={(epId) => navigateTo('watch', epId)}
                onExitAdmin={() => {
                  window.history.pushState({}, '', '/');
                  setRoute('home');
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Clean Footer — no R2 Setup or Admin links exposed */}
      <footer className="border-t border-[#F5F5F0]/12 bg-[#0A0A0A] py-8 mt-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F5F5F0]/55">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-base text-[#F5F5F0]">{t.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{t.footer.tagline}</span>
          </div>
          <div className="flex items-center gap-4">
            <div
              role="group"
              aria-label={t.langSwitch.label}
              className="inline-flex rounded-md overflow-hidden border border-[#F5F5F0]/20 bg-[#121212]"
            >
              <button
                type="button"
                onClick={() => handleLangChange('vi')}
                className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-all duration-200 ${
                  lang === 'vi' ? 'bg-[#F5F5F0] text-[#0A0A0A]' : 'text-[#F5F5F0]/65 hover:text-[#F5F5F0]'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => handleLangChange('en')}
                className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-all duration-200 ${
                  lang === 'en' ? 'bg-[#F5F5F0] text-[#0A0A0A]' : 'text-[#F5F5F0]/65 hover:text-[#F5F5F0]'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
