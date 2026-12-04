import { AnimatePresence, motion } from 'motion/react';

export interface ShaftCutState {
  active: boolean;
  variant: 'kurokoma' | 'akakoma' | 'shirokoma';
  kanji: string;
  caption: string;
  sceneCode?: string;
}

interface ShaftCutOverlayProps {
  cut: ShaftCutState;
}

export function ShaftCutOverlay({ cut }: ShaftCutOverlayProps) {
  const isRed = cut.variant === 'akakoma';
  const isWhite = cut.variant === 'shirokoma';

  const bgClass = isRed
    ? 'bg-[#D90429] text-[#F5F5F0]'
    : isWhite
      ? 'bg-[#F5F5F0] text-[#0A0A0A]'
      : 'bg-[#0A0A0A] text-[#F5F5F0]';

  const label = isRed
    ? '赤駒 · AKAKOMA'
    : isWhite
      ? '白駒 · SHIROKOMA'
      : '黒駒 · KUROKOMA';

  return (
    <AnimatePresence>
      {cut.active && (
        <motion.div
          key={`${cut.variant}-${cut.kanji}-${cut.caption}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden="true"
          className={`fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-center ${bgClass}`}
        >
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl px-8 text-center"
          >
            <div className="font-mono text-xs tracking-[0.34em] uppercase opacity-75 mb-5">
              {label} {cut.sceneCode ? `· ${cut.sceneCode}` : ''}
            </div>
            <div className="font-display text-6xl sm:text-7xl font-bold tracking-tight leading-none mb-5">
              {cut.kanji}
            </div>
            <p className="font-sans text-sm sm:text-base tracking-wide opacity-90">{cut.caption}</p>
          </motion.div>

          {/* Subtle solid-frame hold timer bar */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.05, ease: 'linear' }}
            className={`absolute bottom-0 left-0 right-0 h-[3px] origin-left ${
              isWhite ? 'bg-[#0A0A0A]/45' : 'bg-[#F5F5F0]/45'
            }`}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
