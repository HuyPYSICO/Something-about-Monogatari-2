import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { getUiText, type UiLanguage } from '../lib/i18n';

export type AppRoute = 'home' | 'watch' | 'admin' | 'arc';

const ADMIN_REVEAL_DISTANCE = 24;

interface TopNavProps {
  activeRoute: AppRoute;
  lang: UiLanguage;
  onNavigate: (route: AppRoute, episodeId?: string) => void;
  playerEpisodeId: string;
}

export function TopNav({
  activeRoute,
  lang,
  onNavigate,
  playerEpisodeId,
}: TopNavProps) {
  const t = getUiText(lang);
  const [scrolled, setScrolled] = useState(false);
  const [adminRevealed, setAdminRevealed] = useState(false);
  const suppressBrandClickRef = useRef(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`sticky top-0 z-40 border-b transition-all duration-300 backdrop-blur-xl ${
        scrolled
          ? 'bg-[#080808]/95 border-[#F5F5F0]/20 shadow-[0_12px_36px_rgba(0,0,0,0.72)]'
          : 'bg-[#0A0A0A]/82 border-[#F5F5F0]/12'
      }`}
    >
      {/* Top hairline Shaft crimson-gold accent bar */}
      <div
        aria-hidden="true"
        className={`h-[2px] w-full bg-gradient-to-r from-[#D90429] via-[#E0A800]/75 to-transparent transition-opacity duration-300 ${
          scrolled ? 'opacity-100' : 'opacity-55'
        }`}
      />

      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 sm:gap-8 px-4 sm:px-8 py-3 sm:py-3.5">
        {/* Zone 1: Chibi Shinobu Logo + Kinetic Brand Title */}
        <div className="group relative inline-flex min-w-0 shrink-0 items-center gap-2.5 overflow-hidden rounded-lg sm:gap-3">
          <a
            href="/admin"
            data-testid="nav-admin-btn"
            aria-label={t.nav.admin}
            aria-hidden={!adminRevealed}
            tabIndex={adminRevealed ? 0 : -1}
            title={t.nav.admin}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('admin');
            }}
            className={`absolute left-2 top-1/2 z-0 inline-flex h-7 w-7 sm:h-8 sm:w-8 -translate-y-1/2 items-center justify-center rounded-lg border transition-all duration-200 ${
              activeRoute === 'admin'
                ? 'border-[#E0A800] bg-[#E0A800]/15 text-[#E0A800] shadow-[0_4px_16px_rgba(224,168,0,0.22)]'
                : 'border-[#F5F5F0]/22 bg-[#121212]/90 text-[#F5F5F0]/85 hover:border-[#E0A800] hover:text-[#E0A800] hover:shadow-[0_4px_16px_rgba(224,168,0,0.18)]'
            } ${adminRevealed ? 'pointer-events-auto' : 'pointer-events-none'}`}
          >
            <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </a>

          <motion.a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              if (suppressBrandClickRef.current) {
                suppressBrandClickRef.current = false;
                e.stopPropagation();
                return;
              }
              setAdminRevealed(false);
              onNavigate('home');
            }}
            whileHover="hover"
            initial="rest"
            animate={adminRevealed ? 'revealed' : 'rest'}
            variants={{
              rest: { x: 0 },
              revealed: { x: -ADMIN_REVEAL_DISTANCE },
            }}
            drag="x"
            dragConstraints={{ left: -ADMIN_REVEAL_DISTANCE, right: 0 }}
            dragElastic={0}
            dragMomentum={false}
            onDrag={(_, info) => {
              if (Math.abs(info.offset.x) > 8) suppressBrandClickRef.current = true;
            }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -12) setAdminRevealed(true);
              else if (info.offset.x > 12) setAdminRevealed(false);
              if (Math.abs(info.offset.x) > 8) {
                window.setTimeout(() => {
                  suppressBrandClickRef.current = false;
                }, 0);
              }
            }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="relative z-10 inline-flex h-9 w-9 shrink-0 touch-pan-y select-none items-center justify-center rounded-lg transition-colors hover:bg-[#F5F5F0]/[0.05] sm:h-10 sm:w-10"
          >
            <motion.div
              variants={{
                rest: { rotate: 0, scale: 1 },
                hover: { rotate: -6, scale: 1.1 },
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              className="relative h-full w-full shrink-0 rounded-lg border border-[#E0A800]/45 bg-[#121212] p-0.5 flex items-center justify-center overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.5)] group-hover:border-[#E0A800] group-hover:shadow-[0_0_16px_rgba(224,168,0,0.4)] transition-all duration-300"
            >
              <img
                src="/assets/aistudio/oIAxEiSjSXIqMXBQdjDa3DsAAm2dBYYcAIiPW_cbb28e48.png"
                alt="Shinobu Oshino"
                draggable={false}
                className="w-full h-full object-contain select-none"
              />
            </motion.div>
          </motion.a>

          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setAdminRevealed(false);
              onNavigate('home');
            }}
            className="relative z-10 min-w-0 truncate font-display text-sm font-semibold tracking-tight text-[#F5F5F0] transition-colors sm:text-[1.35rem]"
          >
            <span className="text-[#F5F5F0]/80 group-hover:text-[#F5F5F0] transition-colors">Something about </span>
            <span className="text-[#F5F5F0] group-hover:text-[#E0A800] transition-colors duration-300">
              Monogatari
            </span>
          </a>
        </div>

        {/* Zone 2: Public Navigation with Kinetic Active Indicator */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-2 text-sm font-medium">
          <a
            href="#catalog"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
            className={`relative px-3.5 py-2 rounded-md whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F5F5F0]/[0.06] ${
              activeRoute === 'home' ? 'text-[#F5F5F0] font-semibold' : 'text-[#F5F5F0]/65 hover:text-[#F5F5F0]'
            }`}
          >
            {t.nav.library}
            {activeRoute === 'home' && (
              <motion.span
                layoutId="topnav-active-indicator"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-x-3 -bottom-[1px] h-[2px] rounded-full bg-[#D90429]"
              />
            )}
          </a>
          <a
            href="#watch-order"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
              setTimeout(() => {
                document.getElementById('watch-order-section')?.scrollIntoView({ behavior: 'smooth' });
              }, 120);
            }}
            className="relative px-3.5 py-2 rounded-md whitespace-nowrap shrink-0 text-[#F5F5F0]/65 hover:text-[#F5F5F0] hover:-translate-y-0.5 hover:bg-[#F5F5F0]/[0.06] transition-all duration-200"
          >
            {t.nav.watchOrder}
          </a>
          <a
            href={`/watch/${encodeURIComponent(playerEpisodeId)}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('watch', playerEpisodeId);
            }}
            className={`relative px-3.5 py-2 rounded-md whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F5F5F0]/[0.06] ${
              activeRoute === 'watch' ? 'text-[#F5F5F0] font-semibold' : 'text-[#F5F5F0]/65 hover:text-[#F5F5F0]'
            }`}
          >
            {t.nav.player}
            {activeRoute === 'watch' && (
              <motion.span
                layoutId="topnav-active-indicator"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-x-3 -bottom-[1px] h-[2px] rounded-full bg-[#D90429]"
              />
            )}
          </a>
        </nav>

        <div aria-hidden="true" className="hidden md:block w-[140px] shrink-0" />
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-around gap-2 px-4 py-1.5 border-t border-[#F5F5F0]/10 text-xs overflow-x-auto"
      >
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`whitespace-nowrap shrink-0 py-1 px-2.5 rounded-md transition-colors ${
            activeRoute === 'home' ? 'text-[#F5F5F0] font-semibold bg-[#F5F5F0]/10' : 'text-[#F5F5F0]/65'
          }`}
        >
          {t.nav.library}
        </button>
        <button
          type="button"
          onClick={() => {
            onNavigate('home');
            setTimeout(() => {
              document.getElementById('watch-order-section')?.scrollIntoView({ behavior: 'smooth' });
            }, 120);
          }}
          className="whitespace-nowrap shrink-0 py-1 px-2.5 rounded-md text-[#F5F5F0]/65"
        >
          {t.nav.watchOrder}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('watch', playerEpisodeId)}
          className={`whitespace-nowrap shrink-0 py-1 px-2.5 rounded-md transition-colors ${
            activeRoute === 'watch' ? 'text-[#F5F5F0] font-semibold bg-[#F5F5F0]/10' : 'text-[#F5F5F0]/65'
          }`}
        >
          {t.nav.player}
        </button>
      </nav>
    </motion.header>
  );
}
