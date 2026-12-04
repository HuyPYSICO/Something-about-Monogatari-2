import type { StoryArc } from '../data/monogatari-catalog';

export type MotifKind =
  | 'crab'
  | 'snail'
  | 'monkey'
  | 'snake'
  | 'cat'
  | 'tiger'
  | 'bat'
  | 'bee'
  | 'doll'
  | 'owl'
  | 'mirror'
  | 'phoenix';

export interface ArcMotifSpec {
  kind: MotifKind;
  color: string;
  labelVi: string;
  labelEn: string;
}

const ARC_MOTIF_MAP: Record<string, ArcMotifSpec> = {
  'hitagi-crab': { kind: 'crab', color: '#D90429', labelVi: 'Cua · Omoshikani', labelEn: 'Crab · Omoshikani' },
  'mayoi-snail': { kind: 'snail', color: '#E0A800', labelVi: 'Ốc sên · Mayoi', labelEn: 'Snail · Mayoi' },
  'suruga-monkey': { kind: 'monkey', color: '#E0A800', labelVi: 'Khỉ · Rainy Devil', labelEn: 'Monkey · Rainy Devil' },
  'nadeko-snake': { kind: 'snake', color: '#F5F5F0', labelVi: 'Rắn · Jagirinawa', labelEn: 'Snake · Jagirinawa' },
  'tsubasa-cat': { kind: 'cat', color: '#D90429', labelVi: 'Mèo · Sawari Neko', labelEn: 'Cat · Sawari Neko' },
  'koyomi-vamp': { kind: 'bat', color: '#D90429', labelVi: 'Dơi · Ma cà rồng', labelEn: 'Bat · Vampire' },
  'karen-bee': { kind: 'bee', color: '#E0A800', labelVi: 'Ong · Kakoi Hibachi', labelEn: 'Bee · Kakoi Hibachi' },
  'tsubasa-family': { kind: 'cat', color: '#F5F5F0', labelVi: 'Hắc Miêu · Hanekawa', labelEn: 'Black Cat · Hanekawa' },
  'tsubasa-tiger': { kind: 'tiger', color: '#E0A800', labelVi: 'Bạch Hổ · Kako', labelEn: 'White Tiger · Kako' },
  'mayoi-jiangshi': { kind: 'snail', color: '#E0A800', labelVi: 'Ốc sên · Cương thi', labelEn: 'Snail · Jiangshi' },
  'suruga-devil': { kind: 'monkey', color: '#D90429', labelVi: 'Ác quỷ · Bàn tay Khỉ', labelEn: 'Devil · Monkey Paw' },
  'nadeko-medusa': { kind: 'snake', color: '#D90429', labelVi: 'Bầy Rắn · Kuchinawa', labelEn: 'Serpents · Kuchinawa' },
  'hitagi-end': { kind: 'crab', color: '#E0A800', labelVi: 'Cua & Mùa đông', labelEn: 'Crab & Winter Omen' },
  'yotsugi-doll': { kind: 'doll', color: '#E0A800', labelVi: 'Hạc giấy · Búp bê', labelEn: 'Paper Crane · Doll' },
  'ougi-formula': { kind: 'owl', color: '#F5F5F0', labelVi: 'Cú đêm · Ougi', labelEn: 'Night Owl · Ougi' },
  'ougi-dark': { kind: 'owl', color: '#D90429', labelVi: 'Cú đêm · Bóng tối', labelEn: 'Shadow Owl · Darkness' },
  'koyomi-reverse': { kind: 'mirror', color: '#E0A800', labelVi: 'Bướm Gương ngược', labelEn: 'Mirror Moth' },
  'tsukihi-undo': { kind: 'phoenix', color: '#E0A800', labelVi: 'Phượng hoàng · Shide', labelEn: 'Phoenix · Shide no Tori' },
  'nadeko-draw': { kind: 'snake', color: '#E0A800', labelVi: 'Rắn mực · Thức thần', labelEn: 'Ink Snake · Shikigami' },
  'acerola-bon-appetit': { kind: 'bat', color: '#D90429', labelVi: 'Dơi cổ đại · Acerola', labelEn: 'Ancient Bat · Acerola' },
  'shinobu-mustard': { kind: 'bat', color: '#D90429', labelVi: 'Dơi & Yêu đao', labelEn: 'Vampire Bat · Blade' },
};

export function getArcMotifSpec(arcId: string): ArcMotifSpec {
  return (
    ARC_MOTIF_MAP[arcId] ?? {
      kind: 'bat',
      color: '#E0A800',
      labelVi: 'Quái dị · Monogatari',
      labelEn: 'Oddity · Monogatari',
    }
  );
}

function AnimalSilhouette({ kind, className }: { kind: MotifKind; className?: string }) {
  switch (kind) {
    case 'crab':
      return (
        <svg viewBox="0 0 64 48" fill="none" className={className} aria-hidden="true">
          {/* Iconic Weight Crab (Omoshikani) */}
          <ellipse cx="32" cy="27" rx="13" ry="9.5" fill="currentColor" fillOpacity="0.92" />
          {/* Raised geometric claws */}
          <path
            d="M21 21 C15 16, 13 10, 17 5 C20 8, 22 10, 21 13 C23 11, 25 8, 23 5 C27 9, 26 16, 24 20"
            fill="currentColor"
          />
          <path
            d="M43 21 C49 16, 51 10, 47 5 C44 8, 42 10, 43 13 C41 11, 39 8, 41 5 C37 9, 38 16, 40 20"
            fill="currentColor"
          />
          {/* Eyes */}
          <circle cx="27" cy="19" r="1.7" fill="#0A0A0A" />
          <circle cx="37" cy="19" r="1.7" fill="#0A0A0A" />
          {/* 4 pairs of crisp angled legs */}
          <path
            d="M20 25 L8 21 L4 27 M19 29 L7 29 L3 35 M20 32 L10 36 L7 42 M23 35 L16 41 L14 46"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M44 25 L56 21 L60 27 M45 29 L57 29 L61 35 M44 32 L54 36 L57 42 M41 35 L48 41 L50 46"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'snail':
      return (
        <svg viewBox="0 0 64 44" fill="none" className={className} aria-hidden="true">
          {/* Snail body */}
          <path
            d="M8 35 C12 31, 22 30, 38 30 C46 30, 52 25, 55 21 C57 25, 56 32, 48 35 C38 38, 18 38, 8 35 Z"
            fill="currentColor"
          />
          {/* Eye stalks */}
          <path
            d="M52 22 L56 11 M49 23 L50 12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="56" cy="10.5" r="2" fill="currentColor" />
          <circle cx="50" cy="11.5" r="1.8" fill="currentColor" />
          {/* Coiled spiral shell */}
          <circle cx="29" cy="21" r="11.5" fill="currentColor" fillOpacity="0.92" />
          <path
            d="M29 21 m0 -7.5 a7.5 7.5 0 1 1 -7 10 a5 5 0 1 1 8.5 1.5 a2.5 2.5 0 1 1 -3 -3"
            stroke="#0A0A0A"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'snake':
      return (
        <svg viewBox="0 0 64 52" fill="none" className={className} aria-hidden="true">
          {/* Sinuous coiled serpent */}
          <path
            d="M10 42 C18 44, 28 38, 22 30 C16 23, 30 16, 40 22 C49 27, 40 37, 31 35 C22 33, 35 12, 48 11 C53 10, 56 12, 57 14"
            stroke="currentColor"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Viper head & forked tongue */}
          <path d="M51 9 L60 12 L53 17 Z" fill="currentColor" />
          <path d="M59 12.5 L63 10 M59 12.5 L63 15" stroke="#D90429" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'monkey':
      return (
        <svg viewBox="0 0 60 52" fill="none" className={className} aria-hidden="true">
          {/* Rainy Devil monkey silhouette & long curled tail */}
          <path
            d="M26 16 C22 16, 19 19, 19 23 C19 26, 21 28, 22 31 L18 42 L23 42 L26 34 L31 42 L36 42 L33 30 C35 28, 37 25, 36 21 C35 17, 31 15, 26 16 Z"
            fill="currentColor"
          />
          {/* Ears */}
          <circle cx="19" cy="18" r="3" fill="currentColor" />
          <circle cx="34" cy="18" r="3" fill="currentColor" />
          {/* Curled devil tail */}
          <path
            d="M33 31 C45 31, 52 22, 49 14 C46 8, 39 11, 42 16"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'cat':
      return (
        <svg viewBox="0 0 60 52" fill="none" className={className} aria-hidden="true">
          {/* Prowling/sitting cat with pointed ears and curled tail */}
          <path
            d="M20 18 L18 8 L25 14 C27 13.5, 30 13.5, 32 14 L38 8 L37 18 C39 20, 40 24, 38 28 L39 42 L34 42 L33 33 L27 33 L25 42 L20 42 L21 28 C18 25, 18 21, 20 18 Z"
            fill="currentColor"
          />
          {/* Eyes */}
          <ellipse cx="25.5" cy="20" rx="1.6" ry="1.1" fill="#0A0A0A" />
          <ellipse cx="32.5" cy="20" rx="1.6" ry="1.1" fill="#0A0A0A" />
          {/* Tail */}
          <path
            d="M38 38 C49 38, 55 29, 51 20 C49 16, 45 17, 46 21"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'tiger':
      return (
        <svg viewBox="0 0 64 52" fill="none" className={className} aria-hidden="true">
          {/* White Tiger head & stripes */}
          <path
            d="M16 18 L12 8 L23 13 C28 11, 36 11, 41 13 L52 8 L48 18 C52 24, 51 35, 44 41 C38 46, 26 46, 20 41 C13 35, 12 24, 16 18 Z"
            fill="currentColor"
          />
          <path d="M26 16 L32 23 L38 16 M20 26 L27 28 M44 26 L37 28 M24 35 L32 38 L40 35" stroke="#0A0A0A" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="25" cy="24" r="1.8" fill="#D90429" />
          <circle cx="39" cy="24" r="1.8" fill="#D90429" />
        </svg>
      );

    case 'bat':
      return (
        <svg viewBox="0 0 68 40" fill="none" className={className} aria-hidden="true">
          {/* Spread vampire bat wings */}
          <path
            d="M34 15 L31 9 L29 14 C23 9, 13 6, 4 11 C9 15, 10 20, 7 26 C13 23, 18 24, 21 29 C25 25, 29 25, 34 31 C39 25, 43 25, 47 29 C50 24, 55 23, 61 26 C58 20, 59 15, 64 11 C55 6, 45 9, 39 14 L37 9 Z"
            fill="currentColor"
          />
        </svg>
      );

    case 'bee':
      return (
        <svg viewBox="0 0 60 48" fill="none" className={className} aria-hidden="true">
          {/* Fire Bee wings & striped abdomen */}
          <ellipse cx="24" cy="14" rx="10" ry="6" transform="rotate(-24 24 14)" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.6" />
          <ellipse cx="36" cy="14" rx="10" ry="6" transform="rotate(24 36 14)" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.6" />
          <ellipse cx="30" cy="29" rx="12" ry="8" fill="currentColor" />
          <path d="M24 23 L24 35 M30 21 L30 37 M36 23 L36 35" stroke="#0A0A0A" strokeWidth="2.4" />
          <path d="M42 29 L48 29" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'doll':
      return (
        <svg viewBox="0 0 64 48" fill="none" className={className} aria-hidden="true">
          {/* Origami Paper Crane */}
          <path d="M32 28 L12 10 L26 22 L38 14 L52 8 L40 24 L46 38 L32 31 L18 39 Z" fill="currentColor" fillOpacity="0.9" />
          <path d="M32 28 L38 14 M26 22 L40 24" stroke="#0A0A0A" strokeWidth="1.4" />
        </svg>
      );

    case 'owl':
      return (
        <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
          {/* Nocturnal Owl */}
          <path
            d="M17 16 L13 8 L22 12 C26 10.5, 30 10.5, 34 12 L43 8 L39 16 C43 22, 43 34, 37 44 L28 48 L19 44 C13 34, 13 22, 17 16 Z"
            fill="currentColor"
          />
          <circle cx="22.5" cy="22" r="4.2" fill="#0A0A0A" />
          <circle cx="33.5" cy="22" r="4.2" fill="#0A0A0A" />
          <circle cx="22.5" cy="22" r="1.6" fill="#E0A800" />
          <circle cx="33.5" cy="22" r="1.6" fill="#E0A800" />
          <path d="M26 26 L30 26 L28 31 Z" fill="#0A0A0A" />
        </svg>
      );

    case 'mirror':
      return (
        <svg viewBox="0 0 64 48" fill="none" className={className} aria-hidden="true">
          {/* Inverted Mirror Moth */}
          <path
            d="M32 18 C25 8, 10 8, 8 18 C6 25, 16 29, 25 27 C17 31, 14 39, 21 42 C26 44, 30 37, 32 32 C34 37, 38 44, 43 42 C50 39, 47 31, 39 27 C48 29, 58 25, 56 18 C54 8, 39 8, 32 18 Z"
            fill="currentColor"
          />
          <line x1="32" y1="10" x2="32" y2="38" stroke="#0A0A0A" strokeWidth="2" />
        </svg>
      );

    case 'phoenix':
      return (
        <svg viewBox="0 0 64 52" fill="none" className={className} aria-hidden="true">
          {/* Immortal Phoenix / Cuckoo Bird */}
          <path
            d="M38 14 C42 10, 48 11, 51 14 L46 17 C45 24, 38 30, 29 33 C20 36, 12 41, 6 47 C11 39, 17 33, 24 29 C16 24, 12 16, 10 7 C18 12, 26 17, 33 21 C34 17, 36 15, 38 14 Z"
            fill="currentColor"
          />
          <path d="M12 45 C22 42, 32 42, 42 46" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

interface ArcMotifFrameProps {
  arc: StoryArc;
  lang?: 'vi' | 'en';
  variant?: 'hero' | 'card';
}

export function ArcMotifFrame({ arc, lang = 'vi', variant = 'card' }: ArcMotifFrameProps) {
  const spec = getArcMotifSpec(arc.id);
  const isHero = variant === 'hero';
  const label = lang === 'en' ? spec.labelEn : spec.labelVi;

  return (
    <div
      data-testid={`arc-motif-frame-${arc.id}`}
      data-motif={spec.kind}
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      {/* Inner architectural perimeter frame tinted to the arc oddity color */}
      <div
        className="absolute inset-2 rounded-lg border transition-colors duration-300"
        style={{ borderColor: `${spec.color}4D` }}
      />

      {/* Corner L-brackets */}
      <span
        className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 rounded-tl"
        style={{ borderColor: spec.color }}
      />
      <span
        className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 rounded-br"
        style={{ borderColor: spec.color }}
      />

      {/* Top-center/left symbolic animal cluster */}
      <div
        style={{ color: spec.color }}
        className={`absolute transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6 ${
          isHero
            ? 'top-3 left-5 w-14 h-11 opacity-85 drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]'
            : 'top-11 left-[168px] sm:left-[184px] w-9 h-7 opacity-80 drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)]'
        }`}
      >
        <AnimalSilhouette kind={spec.kind} className="w-full h-full" />
      </div>

      {/* Right-edge symbolic animal */}
      <div
        style={{ color: spec.color }}
        className={`absolute transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6 ${
          isHero
            ? 'top-1/2 -translate-y-1/2 right-4 w-12 h-10 opacity-75 drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]'
            : 'top-1/2 -translate-y-1/2 right-3.5 w-9 h-7 opacity-80 drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)]'
        }`}
      >
        <AnimalSilhouette kind={spec.kind} className="w-full h-full" />
      </div>

      {/* Bottom-right prominent animal + motif label */}
      <div
        style={{ color: spec.color }}
        className={`absolute flex flex-col items-end transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
          isHero ? 'bottom-4 right-4' : 'bottom-3 right-3'
        }`}
      >
        <div
          className={
            isHero
              ? 'w-14 h-11 opacity-90 drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]'
              : 'w-10 h-8 opacity-85 drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)]'
          }
        >
          <AnimalSilhouette kind={spec.kind} className="w-full h-full" />
        </div>
        <span className="mt-0.5 font-mono text-[9px] tracking-wider uppercase px-1.5 py-0.5 rounded bg-[#0A0A0A]/80 border border-white/15 text-[#F5F5F0]/80">
          {label}
        </span>
      </div>

      {/* Extra small animal near bottom-center/left on Hero for rich multi-creature framing */}
      {isHero && (
        <div
          style={{ color: spec.color }}
          className="absolute bottom-20 left-4 w-9 h-7 opacity-65 -rotate-12 transition-transform duration-500 group-hover:rotate-0 drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
        >
          <AnimalSilhouette kind={spec.kind} className="w-full h-full" />
        </div>
      )}
    </div>
  );
}
