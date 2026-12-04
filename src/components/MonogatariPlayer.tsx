import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import JASSUB from 'jassub';
import workerUrl from 'jassub/dist/worker/worker.js?worker&url';
import wasmUrl from 'jassub/dist/wasm/jassub-worker.wasm?url';
import wasmWorkerUrl from 'jassub/dist/wasm/jassub-worker.js?url';
import modernWasmUrl from 'jassub/dist/wasm/jassub-worker-modern.wasm?url';
import modernWasmWorkerUrl from 'jassub/dist/wasm/jassub-worker-modern.js?url';
import defaultFontUrl from 'jassub/dist/default.woff2?url';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Maximize,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipForward,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  INSTALLMENTS,
  WATCH_ORDERS,
  type Installment,
  type StoryArc,
  type WatchOrderId,
} from '../data/monogatari-catalog';
import {
  DEFAULT_FPS,
  findEpisodeById,
  formatDuration,
  formatTimecode,
  getActiveSubtitleCues,
  getNextEpisode,
  getOrderedEpisodes,
  getPreviousEpisode,
  hasEpisodeStream,
  parseAssSubtitles,
  type SubtitleCue,
} from '../lib/watch-order';
import {
  EPISODE_TRANSLATIONS_EN,
  getUiText,
  WATCH_ORDER_TRANSLATIONS_EN,
  type UiLanguage,
} from '../lib/i18n';
import type { EpisodeStreamPayload } from '../lib/r2';
import type { WatchProgressRecord } from '../lib/store';
import { ArcHeroBanner } from './ArcHeroBanner';
import { ArcLogoBadge } from './ArcLogoBadge';
import { WatchOrderSwitcher } from './WatchOrderSwitcher';

interface MonogatariPlayerProps {
  arcs: StoryArc[];
  episodeId: string;
  watchOrder: WatchOrderId;
  lang: UiLanguage;
  onLangChange: (lang: UiLanguage) => void;
  onWatchOrderChange: (order: WatchOrderId) => void;
  progress: Record<string, WatchProgressRecord>;
  onSaveProgress: (record: {
    episodeId: string;
    positionSec: number;
    durationSec: number;
    completed: boolean;
  }) => void;
  onSelectEpisode: (episodeId: string) => void;
  onBackToCatalog: () => void;
}

export function MonogatariPlayer({
  arcs,
  episodeId,
  watchOrder,
  lang,
  onLangChange,
  onWatchOrderChange,
  progress,
  onSaveProgress,
  onSelectEpisode,
  onBackToCatalog,
}: MonogatariPlayerProps) {
  const t = getUiText(lang);
  const match = useMemo(() => findEpisodeById(episodeId, arcs), [episodeId, arcs]);
  const episode = match?.episode;
  const arc = match?.arc;
  const hasCurrentEpisode = Boolean(episode && arc);

  const arcById = useMemo(() => {
    const map = new Map<string, StoryArc>();
    for (const a of arcs) map.set(a.id, a);
    return map;
  }, [arcs]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const jassubRef = useRef<JASSUB | null>(null);
  const lastSavedSecRef = useRef<number>(0);
  const idleTimerRef = useRef<number | null>(null);

  const [streamData, setStreamData] = useState<EpisodeStreamPayload | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [loadingStream, setLoadingStream] = useState(true);
  const [transportMode, setTransportMode] = useState<'hls' | 'mp4'>('hls');

  const [isPlaying, setIsPlaying] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [theaterMode, setTheaterMode] = useState(false);
  const [resumeBannerSec, setResumeBannerSec] = useState<number | null>(null);

  const [subLang, setSubLang] = useState<'vi' | 'en' | 'ja' | 'off'>(lang === 'en' ? 'en' : 'vi');
  const [subCues, setSubCues] = useState<SubtitleCue[]>([]);
  const [assActive, setAssActive] = useState(false);
  const [subOffsetMs, setSubOffsetMs] = useState<number>(0);
  const [showSubPanel, setShowSubPanel] = useState(false);

  const orderedQueue = useMemo(() => getOrderedEpisodes(watchOrder, arcs), [watchOrder, arcs]);

  const installmentGroups = useMemo(() => {
    type InstallmentGroup = {
      installment: Installment;
      items: Array<{ episode: (typeof orderedQueue)[number]; globalIndex: number }>;
    };
    const grouped = new Map<string, InstallmentGroup>();
    for (const installment of INSTALLMENTS) {
      grouped.set(installment.id, { installment, items: [] });
    }
    orderedQueue.forEach((ep, globalIndex) => {
      const group = grouped.get(ep.installmentId);
      if (!group) {
        throw new Error(`Unknown installment "${ep.installmentId}" for episode "${ep.id}"`);
      }
      group.items.push({ episode: ep, globalIndex });
    });
    return INSTALLMENTS.map((installment) => grouped.get(installment.id)!);
  }, [orderedQueue]);

  const [expandedInstallments, setExpandedInstallments] = useState<Record<string, boolean>>(() => ({
    bakemonogatari: true,
  }));

  useEffect(() => {
    if (!episode?.installmentId) return;
    setExpandedInstallments((prev) =>
      prev[episode.installmentId] ? prev : { ...prev, [episode.installmentId]: true }
    );
  }, [episode?.installmentId, episodeId]);

  const nextEpisode = useMemo(
    () => getNextEpisode(episodeId, watchOrder, arcs),
    [episodeId, watchOrder, arcs]
  );
  const prevEpisode = useMemo(
    () => getPreviousEpisode(episodeId, watchOrder, arcs),
    [episodeId, watchOrder, arcs]
  );

  const wakeControls = useCallback(() => {
    setControlsVisible(true);
    if (idleTimerRef.current) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!hasCurrentEpisode) return;

    const frame = window.requestAnimationFrame(() => {
      playerContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [episodeId, hasCurrentEpisode]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const instance = jassubRef.current;
      if (!instance) return;

      requestAnimationFrame(() => {
        if (jassubRef.current === instance) {
          instance.resize(true).catch(() => undefined);
        }
      });
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingStream(true);
    setStreamError(null);
    setStreamData(null);
    setCurrentTime(0);
    setIsPlaying(false);
    setControlsVisible(true);

    if (!episode) {
      setLoadingStream(false);
      return () => {
        cancelled = true;
      };
    }

    if (!hasEpisodeStream(episode)) {
      setLoadingStream(false);
      setStreamError(
        lang === 'en'
          ? 'This episode does not have a video link yet. Add an MP4 or HLS link in Admin Studio.'
          : 'Tập này chưa có link phát. Hãy thêm link MP4 hoặc HLS trong trang quản trị.'
      );
      videoRef.current?.pause();
      videoRef.current?.removeAttribute('src');
      videoRef.current?.load();
      return () => {
        cancelled = true;
      };
    }

    fetch(`/api/stream/${encodeURIComponent(episodeId)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load stream.');
        return json as EpisodeStreamPayload;
      })
      .then((data) => {
        if (cancelled) return;
        setStreamData(data);
        setTransportMode(data.preferredTransport || 'hls');
        setLoadingStream(false);
        const saved = progress[episodeId];
        if (saved && saved.positionSec > 1 && saved.positionSec < (saved.durationSec || 9999) - 5) {
          setResumeBannerSec(saved.positionSec);
        } else {
          setResumeBannerSec(null);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setStreamError(err instanceof Error ? err.message : 'Stream connection error.');
        setLoadingStream(false);
      });

    return () => {
      cancelled = true;
    };
  }, [episodeId, episode?.r2VideoKey, episode?.r2HlsKey, lang]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamData) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (transportMode === 'hls' && streamData.hlsUrl && Hls.isSupported()) {
      video.removeAttribute('src');
      video.load();
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
      });
      hlsRef.current = hls;
      hls.loadSource(streamData.hlsUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal && streamData.mp4Url) {
          setTransportMode('mp4');
        }
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    } else if (
      transportMode === 'hls' &&
      streamData.hlsUrl &&
      video.canPlayType('application/vnd.apple.mpegurl')
    ) {
      video.src = streamData.hlsUrl;
    } else if (streamData.mp4Url) {
      video.src = streamData.mp4Url;
      video.load();
    }
  }, [streamData, transportMode]);

  const destroyJassub = useCallback(async () => {
    const inst = jassubRef.current;
    jassubRef.current = null;
    setAssActive(false);
    if (inst) {
      try {
        await inst.destroy();
      } catch {
        // ignore teardown errors
      }
    }
  }, []);

  const syncJassubFrame = useCallback((timeSec: number) => {
    const inst = jassubRef.current;
    const video = videoRef.current;
    if (!inst || !video) return;
    inst.manualRender(
      {
        expectedDisplayTime: performance.now(),
        width: video.videoWidth || 1280,
        height: video.videoHeight || 720,
        mediaTime: timeSec,
      },
      true
    ).catch(() => undefined);
  }, []);

  // Load ASS subtitles with JASSUB, falling back to the basic DOM renderer when needed.
  useEffect(() => {
    let cancelled = false;

    const cleanupAndLoad = async () => {
      await destroyJassub();
      if (cancelled) return;

      if (!streamData || subLang === 'off') {
        setSubCues([]);
        return;
      }

      const track = streamData.subtitles.find((s) => s.lang === subLang);
      if (!track) {
        setSubCues([]);
        return;
      }

      try {
        const res = await fetch(track.url);
        if (!res.ok) throw new Error('Subtitle fetch failed');
        const text = await res.text();
        if (cancelled) return;

        if (videoRef.current && typeof OffscreenCanvas !== 'undefined') {
          try {
            const instance = new JASSUB({
              video: videoRef.current,
              subContent: text,
              workerUrl,
              wasmUrl,
              wasmWorkerUrl,
              modernWasmUrl,
              modernWasmWorkerUrl,
              fonts: [defaultFontUrl],
              availableFonts: {
                'liberation sans': defaultFontUrl,
                'century gothic': defaultFontUrl,
                arial: defaultFontUrl,
              },
              defaultFont: 'liberation sans',
              queryFonts: 'localandremote',
              timeOffset: subOffsetMs / 1000,
            });
            jassubRef.current = instance;
            await instance.ready;
            if (cancelled) {
              await instance.destroy().catch(() => undefined);
              return;
            }
            setAssActive(true);
            setSubCues([]);
            await instance.resize(true).catch(() => undefined);
            if (videoRef.current) {
              syncJassubFrame(videoRef.current.currentTime);
            }
            return;
          } catch {
            if (jassubRef.current) {
              await jassubRef.current.destroy().catch(() => undefined);
              jassubRef.current = null;
            }
            setAssActive(false);
          }
        }

        setSubCues(parseAssSubtitles(text));
      } catch {
        if (!cancelled) {
          setAssActive(false);
          setSubCues([]);
        }
      }
    };

    cleanupAndLoad();

    return () => {
      cancelled = true;
      destroyJassub();
    };
  }, [streamData, subLang, destroyJassub, syncJassubFrame]);

  // Keep JASSUB timeOffset in sync with Sync Offset controls
  useEffect(() => {
    if (jassubRef.current) {
      jassubRef.current.timeOffset = subOffsetMs / 1000;
      if (videoRef.current) {
        syncJassubFrame(videoRef.current.currentTime);
      }
    }
  }, [subOffsetMs, syncJassubFrame]);

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    wakeControls();
    if (video.paused) {
      video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [wakeControls]);

  const handleSeek = useCallback(
    (targetSec: number) => {
      const video = videoRef.current;
      if (!video) return;
      wakeControls();
      const maxDur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : Math.max(targetSec, episode?.durationSec ?? 0);
      const clamped = Math.max(0, Math.min(maxDur, targetSec));
      video.currentTime = clamped;
      setCurrentTime(clamped);
      if (jassubRef.current) {
        syncJassubFrame(clamped);
      }
    },
    [episode?.durationSec, syncJassubFrame, wakeControls]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === ' ') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSeek((videoRef.current?.currentTime ?? 0) - 5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSeek((videoRef.current?.currentTime ?? 0) + 5);
      } else if (e.key.toLowerCase() === 't') {
        setTheaterMode((v) => !v);
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((m) => {
          if (videoRef.current) videoRef.current.muted = !m;
          return !m;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleSeek]);

  const handleToggleFullscreen = () => {
    const container = playerContainerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen?.().catch(() => undefined);
    } else {
      document.exitFullscreen?.().catch(() => undefined);
    }
  };

  if (!episode || !arc) {
    return (
      <main className="mx-auto max-w-[1200px] px-4 sm:px-8 py-16 text-center">
        <h1 className="font-display text-3xl text-[#F5F5F0] mb-4">{t.catalog.emptyTitle}</h1>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="px-5 py-2.5 rounded-md bg-[#D90429] text-[#F5F5F0] text-sm font-semibold hover:bg-[#b50322] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
        >
          {t.player.backToLibrary}
        </button>
      </main>
    );
  }

  const epCopy =
    lang === 'en' && EPISODE_TRANSLATIONS_EN[episode.id]
      ? EPISODE_TRANSLATIONS_EN[episode.id]
      : { title: episode.title, synopsis: episode.synopsis };

  const activeCues = assActive ? [] : getActiveSubtitleCues(subCues, currentTime, subOffsetMs);
  const effectiveDuration = duration > 0 ? duration : episode.durationSec;
  const progressPct =
    effectiveDuration > 0 ? Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100)) : 0;
  const isCompleted = Boolean(progress[episode.id]?.completed);
  const rawOrderName = WATCH_ORDERS.find((o) => o.id === watchOrder)?.shortName ?? 'Light Novel';
  const activeOrderName =
    lang === 'en' ? WATCH_ORDER_TRANSLATIONS_EN[watchOrder].shortName : rawOrderName;

  const showOverlayBar = !isPlaying || controlsVisible || showSubPanel;

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-[1440px] px-4 sm:px-8 py-6"
    >
      {/* Breadcrumb, Stream Mode & Language Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <button
          type="button"
          onClick={onBackToCatalog}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs sm:text-sm text-[#F5F5F0]/75 hover:text-[#F5F5F0] hover:bg-[#F5F5F0]/[0.06] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.player.backToLibrary}
        </button>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#F5F5F0]/65">
            <span>{arc.title}</span>
            <span aria-hidden="true">/</span>
            <span className="text-[#E0A800]">{episode.code}</span>
          </div>

          <div
            role="group"
            aria-label={t.langSwitch.label}
            className="inline-flex items-center rounded-md overflow-hidden border border-[#F5F5F0]/20 bg-[#121212]"
          >
            <button
              type="button"
              onClick={() => onLangChange('vi')}
              className={`px-2.5 py-1 text-xs cursor-pointer transition-all duration-200 ${
                lang === 'vi' ? 'bg-[#F5F5F0] text-[#0A0A0A] font-semibold' : 'text-[#F5F5F0]/70 hover:text-[#F5F5F0]'
              }`}
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => onLangChange('en')}
              className={`px-2.5 py-1 text-xs cursor-pointer transition-all duration-200 ${
                lang === 'en' ? 'bg-[#F5F5F0] text-[#0A0A0A] font-semibold' : 'text-[#F5F5F0]/70 hover:text-[#F5F5F0]'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>

      <ArcHeroBanner key={arc.id} arc={arc} lang={lang} progress={progress} headingLevel="h2" />

      <div className={`grid grid-cols-1 ${theaterMode ? 'gap-8' : 'lg:grid-cols-12 gap-6'}`}>
        {/* Primary Video Stage with Monochrome SHAFT Bottom Overlay Control Bar */}
        <section className={theaterMode ? 'w-full' : 'lg:col-span-8 xl:col-span-9'}>
          <div
            ref={playerContainerRef}
            data-controls-hidden={!showOverlayBar}
            onMouseMove={wakeControls}
            onMouseEnter={wakeControls}
            className="player-video-stage group relative aspect-video scroll-mt-24 rounded-xl bg-black border border-[#F5F5F0]/20 overflow-hidden select-none shadow-[0_16px_42px_rgba(0,0,0,0.65)]"
          >
            <video
              ref={videoRef}
              data-testid="monogatari-video"
              playsInline
              crossOrigin="anonymous"
              onClick={handleTogglePlay}
              onDoubleClick={handleToggleFullscreen}
              onLoadedMetadata={(e) => {
                const vid = e.currentTarget;
                setDuration(vid.duration || 0);
                vid.volume = volume;
                vid.muted = muted;
                vid.playbackRate = playbackRate;
                if (jassubRef.current) {
                  jassubRef.current.resize(true).catch(() => undefined);
                  syncJassubFrame(vid.currentTime);
                }
              }}
              onTimeUpdate={(e) => {
                const tSec = e.currentTarget.currentTime;
                const dSec = e.currentTarget.duration || effectiveDuration;
                setCurrentTime(tSec);
                if (Math.abs(tSec - lastSavedSecRef.current) >= 3) {
                  lastSavedSecRef.current = tSec;
                  onSaveProgress({
                    episodeId: episode.id,
                    positionSec: tSec,
                    durationSec: dSec,
                    completed: dSec > 0 && tSec / dSec >= 0.9,
                  });
                }
              }}
              onPlay={() => {
                setIsPlaying(true);
                wakeControls();
              }}
              onPause={() => {
                setIsPlaying(false);
                setControlsVisible(true);
              }}
              onError={(e) => {
                if (transportMode === 'hls' && streamData?.mp4Url) {
                  setStreamError(null);
                  setTransportMode('mp4');
                  return;
                }
                const errorCode = e.currentTarget.error?.code;
                setStreamError(
                  errorCode === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED
                    ? lang === 'en'
                      ? 'The video could not be loaded. Check its URL, codec, and R2 CORS settings.'
                      : 'Không tải được video. Hãy kiểm tra link, codec và cấu hình CORS của R2.'
                    : lang === 'en'
                      ? 'The video could not be played. Check the media link and try again.'
                      : 'Không phát được video. Hãy kiểm tra link video rồi thử lại.'
                );
              }}
              onEnded={() => {
                setIsPlaying(false);
                setControlsVisible(true);
                onSaveProgress({
                  episodeId: episode.id,
                  positionSec: effectiveDuration,
                  durationSec: effectiveDuration,
                  completed: true,
                });
              }}
              className="w-full h-full object-contain cursor-pointer"
            />

            {/* Top subtle Shaft vignette header with Arc Logo on Top-Right */}
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between px-4 sm:px-6 pt-3.5 pb-10 bg-gradient-to-b from-black/80 via-black/35 to-transparent transition-opacity duration-300 ${
                showOverlayBar ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div className="flex items-center gap-3 font-mono text-[11px] tracking-widest uppercase text-white/85 pt-1">
                <span className="rounded border border-white/35 bg-black/75 px-2 py-0.5 text-white">
                  {episode.code}
                </span>
                <span className="truncate max-w-[240px] sm:max-w-md">{epCopy.title}</span>
              </div>
              <div className="hidden sm:block">
                <ArcLogoBadge arc={arc} size="sm" />
              </div>
            </div>

            {loadingStream && (
              <div className="absolute inset-0 z-30 bg-black/90 flex items-center justify-center">
                <span className="font-mono text-xs tracking-widest uppercase text-white/85">
                  {t.player.loadingStream}
                </span>
              </div>
            )}

            {streamError && (
              <div className="absolute inset-0 z-30 bg-black/92 flex flex-col items-center justify-center p-6 text-center">
                <p className="text-sm text-white mb-3">{streamError}</p>
                {transportMode === 'hls' && streamData?.mp4Url && (
                  <button
                    type="button"
                    onClick={() => {
                      setStreamError(null);
                      setTransportMode('mp4');
                    }}
                    className="px-4 py-2 rounded-md bg-white text-black text-xs font-semibold cursor-pointer hover:bg-neutral-200 hover:-translate-y-0.5 transition-all duration-200"
                  >
                    {t.player.switchToMp4}
                  </button>
                )}
              </div>
            )}

            {/* ASS fallback overlay, hidden when JASSUB libass canvas is active */}
            {subLang !== 'off' && !assActive && activeCues.length > 0 && (
              <div
                data-testid="subtitle-overlay"
                className={`pointer-events-none absolute inset-x-4 z-10 flex flex-col items-center gap-2 text-center transition-all duration-300 ${
                  showOverlayBar ? 'bottom-28 sm:bottom-24' : 'bottom-8'
                }`}
              >
                {activeCues.map((cue) => (
                  <div
                    key={cue.id}
                    style={{ fontSize: '22px' }}
                    className="px-4 py-1.5 rounded-md leading-snug whitespace-pre-line max-w-3xl bg-black/82 text-white font-sans font-medium border border-white/15"
                  >
                    {cue.speaker && (
                      <span className="block font-mono text-[11px] uppercase tracking-wider mb-0.5 text-white/70">
                        {cue.speaker}
                      </span>
                    )}
                    {cue.text}
                  </div>
                ))}
              </div>
            )}

            {resumeBannerSec !== null && (
              <div
                className={`absolute left-4 z-20 flex items-center gap-3 rounded-lg bg-black/92 border border-white/35 px-4 py-2 text-xs transition-all duration-300 ${
                  showOverlayBar ? 'bottom-28 sm:bottom-24' : 'bottom-6'
                }`}
              >
                <span className="font-mono text-white">
                  {t.player.resumeFrom} {formatDuration(resumeBannerSec)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    handleSeek(resumeBannerSec);
                    setResumeBannerSec(null);
                  }}
                  className="px-2.5 py-1 rounded bg-white text-black font-semibold cursor-pointer hover:bg-neutral-200 transition-colors"
                >
                  {t.player.jumpTo}
                </button>
                <button
                  type="button"
                  onClick={() => setResumeBannerSec(null)}
                  className="text-white/60 hover:text-white cursor-pointer"
                >
                  {t.player.dismiss}
                </button>
              </div>
            )}

            {/* SHAFT Black & White Bottom Overlay Control Bar */}
            <div
              data-testid="player-overlay-controls"
              className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/80 to-transparent pt-2 pb-2 px-2 sm:pt-12 sm:pb-3 sm:px-5 transition-opacity duration-300 ${
                showOverlayBar ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              {/* Subtitle Settings Monochrome Popover anchored above overlay bar */}
              {showSubPanel && (
                <div className="mb-3 rounded-lg bg-black/95 border border-white/30 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-white shadow-xl">
                  <div>
                    <label htmlFor="sub-lang-select" className="block font-mono text-white/65 mb-1.5">
                      {t.player.subLangLabel}
                    </label>
                    <select
                      id="sub-lang-select"
                      value={subLang}
                      onChange={(e) => setSubLang(e.target.value as 'vi' | 'en' | 'ja' | 'off')}
                      className="w-full rounded-md bg-black border border-white/25 px-3 py-1.5 text-white focus:outline-none focus:border-white cursor-pointer"
                    >
                      <option value="vi">Tiếng Việt (ASS)</option>
                      <option value="en">English (ASS)</option>
                      <option value="ja">日本語 (ASS)</option>
                      <option value="off">{t.player.subOff}</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between font-mono text-white/65 mb-1.5">
                      <span>
                        {t.player.subOffsetLabel}: {subOffsetMs > 0 ? `+${subOffsetMs}` : subOffsetMs}ms
                      </span>
                      <button
                        type="button"
                        onClick={() => setSubOffsetMs(0)}
                        className="inline-flex items-center gap-1 text-white hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        0ms
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSubOffsetMs((v) => Math.max(-2000, v - 100))}
                        className="flex-1 py-1 rounded-md bg-black border border-white/25 hover:bg-white hover:text-black transition-all duration-200 cursor-pointer font-mono"
                      >
                        -100ms
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubOffsetMs((v) => Math.min(2000, v + 100))}
                        className="flex-1 py-1 rounded-md bg-black border border-white/25 hover:bg-white hover:text-black transition-all duration-200 cursor-pointer font-mono"
                      >
                        +100ms
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Monochrome Progress Bar */}
              <div className="relative flex items-center gap-2 sm:gap-3 mb-2.5">
                <span
                  data-testid="timecode-readout"
                  className="font-mono text-[10px] sm:text-xs text-white shrink-0 tabular-nums"
                >
                  {formatTimecode(currentTime, DEFAULT_FPS)}
                </span>

                <div className="relative flex-1 h-4 flex items-center group/scrub">
                  <div className="w-full h-[3px] group-hover/scrub:h-[5px] rounded-full transition-all bg-white/25 overflow-hidden">
                    <div
                      className="h-full bg-white rounded-full"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <input
                    aria-label="Video seek timeline"
                    type="range"
                    min={0}
                    max={effectiveDuration}
                    step={0.04}
                    value={Math.min(currentTime, effectiveDuration)}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>

                <span className="font-mono text-[10px] sm:text-xs text-white/70 shrink-0 tabular-nums">
                  {formatDuration(effectiveDuration)}
                </span>
              </div>

              {/* Monochrome Controls Row (Black & White) */}
              <div className="flex flex-nowrap items-center justify-between gap-1 sm:gap-2">
                <div className="flex flex-nowrap shrink-0 items-center gap-1 sm:gap-2">
                  {/* Play / Pause - Stark White Block */}
                  <button
                    type="button"
                    aria-label={isPlaying ? t.player.pause : t.player.play}
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-md bg-white text-black text-xs font-semibold hover:bg-neutral-200 hover:scale-[1.03] active:scale-100 transition-all duration-200 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    <span className="hidden sm:inline">{isPlaying ? t.player.pause : t.player.play}</span>
                  </button>

                  {/* -5s / +5s Seek Buttons */}
                  <div className="flex items-center rounded-md overflow-hidden border border-white/25 bg-black/75 text-white">
                    <button
                      type="button"
                      data-testid="seek-back-5s"
                      aria-label={t.player.seekBack5Title}
                      title={t.player.seekBack5Title}
                      onClick={() => handleSeek(currentTime - 5)}
                      className="inline-flex items-center gap-1 px-1.5 sm:px-2.5 py-1.5 text-[11px] font-mono hover:bg-white hover:text-black transition-all duration-200 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">-5s</span>
                    </button>
                    <span className="w-px h-4 bg-white/20" aria-hidden="true" />
                    <button
                      type="button"
                      data-testid="seek-fwd-5s"
                      aria-label={t.player.seekFwd5Title}
                      title={t.player.seekFwd5Title}
                      onClick={() => handleSeek(currentTime + 5)}
                      className="inline-flex items-center gap-1 px-1.5 sm:px-2.5 py-1.5 text-[11px] font-mono hover:bg-white hover:text-black transition-all duration-200 cursor-pointer"
                    >
                      <span className="hidden sm:inline">+5s</span>
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Volume Control (White Track) */}
                  <div className="hidden sm:flex items-center gap-1.5 pl-1">
                    <button
                      type="button"
                      aria-label={muted ? 'Unmute' : 'Mute'}
                      onClick={() => {
                        const next = !muted;
                        setMuted(next);
                        if (videoRef.current) videoRef.current.muted = next;
                      }}
                      className="p-1.5 rounded-md text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <input
                      aria-label="Volume"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setVolume(val);
                        setMuted(val === 0);
                        if (videoRef.current) {
                          videoRef.current.volume = val;
                          videoRef.current.muted = val === 0;
                        }
                      }}
                      className="w-16 accent-white cursor-pointer"
                    />
                  </div>
                </div>

                {/* Right Monochrome Utility Cluster */}
                <div className="flex flex-nowrap shrink-0 items-center gap-1 sm:gap-2">
                  <button
                    type="button"
                    data-testid="subtitles-toggle-btn"
                    onClick={() => setShowSubPanel((s) => !s)}
                    className={`inline-flex items-center gap-1.5 px-1.5 sm:px-2.5 py-1.5 rounded-md border text-[11px] font-medium hover:scale-[1.03] active:scale-100 transition-all duration-200 cursor-pointer ${
                      showSubPanel || subLang !== 'off'
                        ? 'bg-white text-black border-white'
                        : 'bg-black/70 text-white border-white/25 hover:border-white'
                    }`}
                  >
                    <Subtitles className="w-3.5 h-3.5" />
                    <span>{subLang === 'off' ? t.player.subOff : subLang.toUpperCase()}</span>
                  </button>

                  <label htmlFor="speed-select" className="sr-only">
                    {t.player.speedLabel}
                  </label>
                  <select
                    id="speed-select"
                    value={playbackRate}
                    onChange={(e) => {
                      const rate = Number(e.target.value);
                      setPlaybackRate(rate);
                      if (videoRef.current) videoRef.current.playbackRate = rate;
                    }}
                    className="rounded-md bg-black/80 border border-white/25 px-1 sm:px-2 py-1.5 text-[11px] font-mono text-white focus:outline-none focus:border-white cursor-pointer hover:border-white/60 transition-colors"
                  >
                    <option value={0.5}>0.5x</option>
                    <option value={1}>1.0x</option>
                    <option value={1.25}>1.25x</option>
                    <option value={1.5}>1.5x</option>
                    <option value={2}>2.0x</option>
                  </select>

                  <button
                    type="button"
                    aria-label={theaterMode ? t.player.theaterExit : t.player.theaterEnter}
                    onClick={() => setTheaterMode((v) => !v)}
                    className="p-1 sm:p-1.5 rounded-md border border-white/25 bg-black/70 text-white hover:bg-white hover:text-black hover:scale-[1.03] transition-all duration-200 cursor-pointer"
                  >
                    {theaterMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    aria-label={t.player.fullscreen}
                    onClick={handleToggleFullscreen}
                    className="inline-flex items-center gap-1 px-1 sm:px-2 py-1.5 rounded-md border border-white/25 bg-black/70 text-[11px] font-mono text-white hover:bg-white hover:text-black hover:scale-[1.03] transition-all duration-200 cursor-pointer"
                  >
                    <Maximize className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Episode Synopsis Card (Flash Frame Notes removed) */}
          <div className="mt-6 rounded-lg border border-[#F5F5F0]/15 bg-[#121212] p-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#F5F5F0]/12">
              <div>
                <div className="font-mono text-xs text-[#E0A800] mb-1">
                  {arc.title} · {arc.japaneseTitle} · {t.hero.arcHeroine}: {episode.heroine}
                </div>
                <h1 className="font-display text-3xl font-semibold text-[#F5F5F0]">
                  {epCopy.title}
                </h1>
                <div className="font-mono text-xs text-[#F5F5F0]/55 mt-1">
                  {episode.japaneseTitle} · {t.hero.narrator}: {episode.narrator}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onSaveProgress({
                      episodeId: episode.id,
                      positionSec: currentTime,
                      durationSec: effectiveDuration,
                      completed: !isCompleted,
                    })
                  }
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold border cursor-pointer hover:-translate-y-0.5 transition-all duration-200 ${
                    isCompleted
                      ? 'bg-[#E0A800] text-[#0A0A0A] border-[#E0A800] shadow-[0_4px_14px_rgba(224,168,0,0.28)]'
                      : 'bg-[#181818] text-[#F5F5F0] border-[#F5F5F0]/25 hover:border-[#F5F5F0]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isCompleted ? t.player.markedWatched : t.player.markWatched}
                </button>
              </div>
            </div>

            <div className="pt-5">
              <h2 className="font-mono text-xs uppercase tracking-wider text-[#F5F5F0]/55 mb-2">
                {t.player.synopsisTitle}
              </h2>
              <p className="text-sm text-[#F5F5F0]/80 leading-relaxed max-w-3xl">{epCopy.synopsis}</p>
            </div>

            <div className="mt-6 pt-5 border-t border-[#F5F5F0]/12 flex flex-wrap items-center justify-between gap-4">
              {prevEpisode ? (
                <button
                  type="button"
                  onClick={() => onSelectEpisode(prevEpisode.id)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium text-[#F5F5F0]/75 hover:text-[#F5F5F0] hover:bg-[#F5F5F0]/[0.06] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  {t.player.prevPrefix}: {prevEpisode.code} —{' '}
                  {lang === 'en' && EPISODE_TRANSLATIONS_EN[prevEpisode.id]
                    ? EPISODE_TRANSLATIONS_EN[prevEpisode.id].title
                    : prevEpisode.title}
                </button>
              ) : (
                <span className="text-xs font-mono text-[#F5F5F0]/40">
                  {t.player.openingOfOrder(activeOrderName)}
                </span>
              )}

              {nextEpisode && (
                <button
                  type="button"
                  data-testid="auto-next-button"
                  onClick={() => onSelectEpisode(nextEpisode.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#F5F5F0] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E0A800] hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(224,168,0,0.26)] transition-all duration-200 cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                  {t.player.nextPrefix} ({activeOrderName}): {nextEpisode.code}
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Dynamic Auto-Next Queue Sidebar */}
        <aside className={theaterMode ? 'w-full' : 'lg:col-span-4 xl:col-span-3'}>
          <div className="rounded-lg border border-[#F5F5F0]/15 bg-[#121212] p-4 sm:p-5 space-y-5">
            <WatchOrderSwitcher
              value={watchOrder}
              lang={lang}
              onChange={onWatchOrderChange}
              compact
            />

            <div className="border-t border-[#F5F5F0]/12 pt-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="font-display text-xl font-semibold text-[#F5F5F0]">
                  {t.player.queueTitle}
                </h2>
                <span className="font-mono text-xs text-[#F5F5F0]/55">
                  {orderedQueue.length} {t.player.episodesUnit}
                </span>
              </div>

              <div
                data-testid="player-queue"
                className="space-y-3 max-h-[580px] overflow-y-auto pr-1"
              >
                {installmentGroups.map(({ installment, items }, groupIndex) => {
                  const isExpanded = Boolean(expandedInstallments[installment.id]);
                  const hasActiveEpisode = items.some((entry) => entry.episode.id === episode.id);
                  const watchedInInstallment = items.filter((entry) =>
                    Boolean(progress[entry.episode.id]?.completed)
                  ).length;

                  return (
                    <div
                      key={installment.id}
                      data-testid={`queue-installment-${installment.id}`}
                      className={`rounded-lg border overflow-hidden transition-colors ${
                        hasActiveEpisode
                          ? 'border-[#E0A800]/45 bg-[#15130E]'
                          : 'border-[#F5F5F0]/12 bg-[#141414]'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedInstallments((prev) => ({
                            ...prev,
                            [installment.id]: !prev[installment.id],
                          }))
                        }
                        className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#F5F5F0]/[0.05] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {hasActiveEpisode && (
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[#D90429] shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span className="font-mono text-[10px] text-[#E0A800] shrink-0">
                              {String(groupIndex + 1).padStart(2, '0')}
                            </span>
                            <span className="font-display text-sm font-semibold text-[#F5F5F0] truncate">
                              {installment.title}
                            </span>
                          </div>
                          <div className="font-mono text-[10px] text-[#F5F5F0]/50 truncate mt-0.5">
                            {installment.japaneseTitle}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[11px] text-[#E0A800] bg-black/50 border border-[#F5F5F0]/12 rounded px-1.5 py-0.5">
                            {watchedInInstallment > 0 ? `${watchedInInstallment}/` : ''}
                            {items.length} {t.player.episodesUnit}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#F5F5F0]/70 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="p-2 pt-0.5 space-y-1.5 border-t border-[#F5F5F0]/10">
                          {items.length === 0 && (
                            <p className="px-2 py-3 text-center text-xs text-[#F5F5F0]/45">
                              {lang === 'en' ? 'No episodes added yet' : 'Chưa có tập nào được thêm'}
                            </p>
                          )}
                          {items.map(({ episode: item, globalIndex }) => {
                            const isCurrent = item.id === episode.id;
                            const isNext = nextEpisode?.id === item.id;
                            const done = Boolean(progress[item.id]?.completed);
                            const hasStream = hasEpisodeStream(item);
                            const missingLinkLabel = lang === 'en' ? 'Link missing' : 'Thiếu link';
                            const itemTitle =
                              lang === 'en' && EPISODE_TRANSLATIONS_EN[item.id]
                                ? EPISODE_TRANSLATIONS_EN[item.id].title
                                : item.title;
                            const itemThumb = item.thumbnailUrl || arcById.get(item.arcId)?.coverImage;

                            return (
                              <button
                                key={item.id}
                                type="button"
                                data-queue-ep={item.id}
                                disabled={!hasStream}
                                title={!hasStream ? missingLinkLabel : undefined}
                                onClick={() => onSelectEpisode(item.id)}
                                className={`w-full text-left p-2 rounded-md border transition-all duration-200 flex items-center gap-2.5 ${
                                  isCurrent
                                    ? 'bg-[#D90429] text-[#F5F5F0] border-[#D90429] shadow-[0_6px_16px_rgba(217,4,41,0.28)]'
                                    : isNext
                                      ? 'bg-[#1D1A12] text-[#F5F5F0] border-[#E0A800]/60 hover:border-[#E0A800]'
                                      : 'bg-[#171717] text-[#F5F5F0]/85 border-[#F5F5F0]/10'
                                } ${
                                  hasStream
                                    ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#F5F5F0]/35 hover:bg-[#1D1D1D]'
                                    : 'cursor-not-allowed opacity-60'
                                }`}
                              >
                                {itemThumb && (
                                  <img
                                    src={itemThumb}
                                    alt={itemTitle}
                                    className="w-10 h-14 rounded object-cover shrink-0 border border-[#F5F5F0]/20 bg-black"
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] mb-0.5">
                                    <span className={isCurrent ? 'text-[#F5F5F0]' : 'text-[#E0A800]'}>
                                      {String(globalIndex + 1).padStart(2, '0')} · {item.code}
                                    </span>
                                    <span className="opacity-75 shrink-0">
                                      {!hasStream
                                        ? missingLinkLabel
                                        : isCurrent
                                        ? t.player.nowPlaying
                                        : isNext
                                          ? t.player.upNext
                                          : done
                                            ? t.catalog.watchedBadge
                                            : formatDuration(item.durationSec)}
                                    </span>
                                  </div>
                                  <div className="text-xs font-semibold leading-snug truncate">
                                    {itemTitle}
                                  </div>
                                  <div className="text-[11px] opacity-70 truncate mt-0.5">
                                    {item.heroine}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </motion.main>
  );
}
