import { useState } from 'react';
import type { StoryArc } from '../data/monogatari-catalog';

const ARC_LOGO_ASSET_MAP: Record<string, { src: string; alt: string; darkStroke?: boolean }> = {
  'hitagi-crab': { src: '/assets/logos/bake-1.png', alt: 'Bakemonogatari Logo' },
  'mayoi-snail': { src: '/assets/logos/bake-1.png', alt: 'Bakemonogatari Logo' },
  'suruga-monkey': { src: '/assets/logos/bake-1.png', alt: 'Bakemonogatari Logo' },
  'nadeko-snake': { src: '/assets/logos/bake-2.png', alt: 'Bakemonogatari Vol. 2 Logo' },
  'tsubasa-cat': { src: '/assets/logos/bake-2.png', alt: 'Bakemonogatari Vol. 2 Logo' },
  'koyomi-vamp': { src: '/assets/logos/kizu.png', alt: 'Kizumonogatari Logo', darkStroke: true },
  'karen-bee': { src: '/assets/logos/nise-1.png', alt: 'Nisemonogatari Logo' },
  'tsubasa-family': { src: '/assets/logos/neko-black.png', alt: 'Nekomonogatari Black Logo', darkStroke: true },
  'tsubasa-tiger': { src: '/assets/logos/neko-white.png', alt: 'Nekomonogatari White Logo' },
  'mayoi-jiangshi': { src: '/assets/logos/kabuki.png', alt: 'Kabukimonogatari Logo' },
  'suruga-devil': { src: '/assets/logos/hana.png', alt: 'Hanamonogatari Logo' },
  'nadeko-medusa': { src: '/assets/logos/otori.png', alt: 'Otorimonogatari Logo' },
  'hitagi-end': { src: '/assets/logos/koi.png', alt: 'Koimonogatari Logo' },
  'yotsugi-doll': { src: '/assets/logos/tsuki.png', alt: 'Tsukimonogatari Logo' },
  'ougi-formula': { src: '/assets/logos/owari-1.png', alt: 'Owarimonogatari I Logo' },
  'ougi-dark': { src: '/assets/logos/owari-3.png', alt: 'Owarimonogatari III Logo' },
  'koyomi-reverse': { src: '/assets/logos/zoku.png', alt: 'Zoku Owarimonogatari Logo' },
  'tsukihi-undo': { src: '/assets/logos/oroka.png', alt: 'Orokamonogatari Logo' },
  'nadeko-draw': { src: '/assets/logos/nade.png', alt: 'Nademonogatari Logo' },
  'acerola-bon-appetit': { src: '/assets/logos/waza.png', alt: 'Wazamonogatari Logo' },
  'shinobu-mustard': { src: '/assets/logos/shinobu.png', alt: 'Shinobumonogatari Logo' },
};

interface ArcLogoBadgeProps {
  arc: StoryArc;
  size?: 'sm' | 'md';
}

export function ArcLogoBadge({ arc, size = 'md' }: ArcLogoBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const spec = ARC_LOGO_ASSET_MAP[arc.id];
  const isSmall = size === 'sm';

  return (
    <div
      data-testid={`arc-logo-${arc.id}`}
      className={`inline-flex items-center justify-center rounded-lg border border-[#F5F5F0]/18 bg-[#08080A]/82 backdrop-blur-md shadow-[0_10px_24px_rgba(0,0,0,0.72)] transition-transform duration-300 group-hover:scale-[1.04] select-none ${
        isSmall ? 'px-2.5 py-1.5' : 'px-3.5 py-2'
      }`}
    >
      {spec && !imgFailed ? (
        <img
          src={spec.src}
          alt={spec.alt}
          onError={() => setImgFailed(true)}
          className={`w-auto object-contain ${
            isSmall ? 'h-8 sm:h-9 max-w-[138px]' : 'h-11 sm:h-14 max-w-[205px]'
          } ${
            spec.darkStroke
              ? 'drop-shadow-[0_0_6px_rgba(255,255,255,0.5)]'
              : 'drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]'
          }`}
        />
      ) : (
        <span
          className={`font-serif font-bold tracking-tight text-[#F5F5F0] drop-shadow-[0_0_8px_rgba(217,4,41,0.85)] ${
            isSmall ? 'text-sm' : 'text-lg'
          }`}
        >
          {arc.japaneseTitle}
        </span>
      )}
    </div>
  );
}
