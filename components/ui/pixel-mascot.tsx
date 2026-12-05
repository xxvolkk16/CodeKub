import { cn } from '@/lib/utils';

export interface NongBitMascotProps {
  className?: string;
  mood?: 'happy' | 'tip' | 'celebrate';
}

/**
 * Pixel-art purple robot mascot ("น้องบิต") matching D-09 Vision Mockups.
 */
export function NongBitMascot({ className, mood = 'happy' }: NongBitMascotProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={cn('h-10 w-10 shrink-0', className)}
    >
      {/* Antenna */}
      <rect x="16" y="2" width="4" height="3" fill="#FDCB6E" />
      <rect x="17" y="5" width="2" height="3" fill="#5A4AD1" />

      {/* Graduation cap accent for celebrate mood */}
      {mood === 'celebrate' && (
        <>
          <rect x="9" y="5" width="18" height="3" fill="#2D2A3E" />
          <rect x="13" y="3" width="10" height="2" fill="#2D2A3E" />
          <rect x="26" y="7" width="2" height="4" fill="#FDCB6E" />
        </>
      )}

      {/* Ears / side bolts */}
      <rect x="4" y="13" width="3" height="6" fill="#5A4AD1" />
      <rect x="29" y="13" width="3" height="6" fill="#5A4AD1" />

      {/* Head outer shell */}
      <rect x="7" y="8" width="22" height="16" rx="3" fill="#6C5CE7" />
      <rect x="9" y="9" width="18" height="2" fill="#A29BFE" />

      {/* Visor screen */}
      <rect x="10" y="12" width="16" height="9" rx="2" fill="#1E1B2E" />

      {/* Glowing eyes */}
      <rect x="12" y="14" width="3" height="3" fill="#7DF0D4" />
      <rect x="21" y="14" width="3" height="3" fill="#7DF0D4" />
      {mood === 'tip' && <rect x="13" y="14" width="1" height="1" fill="#FFFFFF" />}

      {/* Friendly smile */}
      <rect x="15" y="18" width="6" height="1.5" fill="#FDCB6E" />

      {/* Cheeks */}
      <rect x="11" y="18" width="2" height="1.5" fill="#FF9FF3" />
      <rect x="23" y="18" width="2" height="1.5" fill="#FF9FF3" />

      {/* Neck & Pixel body */}
      <rect x="15" y="24" width="6" height="2" fill="#5A4AD1" />
      <rect x="10" y="26" width="16" height="7" rx="2" fill="#6C5CE7" />
      <rect x="14" y="28" width="8" height="3" fill="#A29BFE" />
      <rect x="16" y="29" width="4" height="1.5" fill="#00B894" />

      {/* Little pixel arms */}
      <rect x="6" y="27" width="3" height="4" fill="#8B7DF2" />
      <rect x="27" y="27" width="3" height="4" fill="#8B7DF2" />
    </svg>
  );
}

export interface PixelBossBugProps {
  className?: string;
}

/**
 * Playful crowned pixel bug boss mascot matching docs/mockups/02-frontend-boss-lesson.jpg (D-09).
 */
export function PixelBossBug({ className }: PixelBossBugProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={cn('h-11 w-11 shrink-0', className)}
    >
      {/* Golden pixel crown */}
      <rect x="11" y="3" width="3" height="4" fill="#FDCB6E" />
      <rect x="16.5" y="2" width="3" height="5" fill="#FDCB6E" />
      <rect x="22" y="3" width="3" height="4" fill="#FDCB6E" />
      <rect x="11" y="6" width="14" height="3" fill="#FDCB6E" />
      <rect x="17" y="6" width="2" height="2" fill="#E17055" />

      {/* Antennae */}
      <rect x="8" y="8" width="2" height="4" fill="#2D2A3E" />
      <rect x="26" y="8" width="2" height="4" fill="#2D2A3E" />

      {/* Bug legs */}
      <rect x="4" y="16" width="4" height="2" fill="#2D2A3E" />
      <rect x="4" y="22" width="4" height="2" fill="#2D2A3E" />
      <rect x="28" y="16" width="4" height="2" fill="#2D2A3E" />
      <rect x="28" y="22" width="4" height="2" fill="#2D2A3E" />

      {/* Bug body */}
      <rect x="8" y="10" width="20" height="19" rx="4" fill="#4B3CC4" />
      <rect x="10" y="12" width="16" height="15" rx="3" fill="#8B7DF2" />
      <rect x="11" y="13" width="14" height="4" fill="#B5ACFF" />

      {/* Playful mischievous eyes */}
      <rect x="12" y="16" width="4" height="4" fill="#1E1B2E" />
      <rect x="20" y="16" width="4" height="4" fill="#1E1B2E" />
      <rect x="13" y="17" width="1.5" height="1.5" fill="#FFFFFF" />
      <rect x="21" y="17" width="1.5" height="1.5" fill="#FFFFFF" />

      {/* Cheeky grin */}
      <rect x="14" y="22" width="8" height="2" fill="#1E1B2E" />
      <rect x="16" y="22" width="2" height="1" fill="#FFFFFF" />
      <rect x="20" y="22" width="2" height="1" fill="#FFFFFF" />

      {/* Feet */}
      <rect x="11" y="29" width="4" height="3" fill="#2D2A3E" />
      <rect x="21" y="29" width="4" height="3" fill="#2D2A3E" />
    </svg>
  );
}

/**
 * Pixel-art world hero illustration (Shop / Code Rack) matching docs/mockups/01-world-map-complete.jpg.
 */
export function PixelWorldHeroArt({ world, className }: { world: number; className?: string }) {
  const tag = world === 0 ? 'WEB' : world === 1 ? 'HTML' : world === 2 ? 'CSS' : 'CODE';
  return (
    <svg
      viewBox="0 0 112 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={cn('h-24 w-28 shrink-0', className)}
    >
      {/* Outer pixel chassis */}
      <rect x="6" y="4" width="100" height="88" rx="6" fill="#46425E" />
      <rect x="10" y="8" width="92" height="80" rx="4" fill="#6F6B8E" />

      {/* Top screen header */}
      <rect x="14" y="12" width="68" height="22" rx="2" fill="#322E4A" />
      <text
        x="22"
        y="27"
        fill="#E5E1FF"
        fontSize="12"
        fontWeight="700"
        fontFamily="ui-monospace, monospace"
      >
        {tag}
      </text>

      {/* Side status vents */}
      <rect x="86" y="12" width="12" height="6" rx="1" fill="#46425E" />
      <rect x="86" y="22" width="12" height="28" rx="1" fill="#524D6E" />
      <rect x="89" y="26" width="6" height="3" fill="#A29BFE" />
      <rect x="89" y="32" width="6" height="3" fill="#7DF0D4" />

      {/* Rack slot 1 */}
      <rect x="14" y="38" width="68" height="14" rx="2" fill="#46425E" />
      <rect x="19" y="43" width="6" height="4" fill="#7DF0D4" />
      <rect x="29" y="43" width="6" height="4" fill="#FDCB6E" />
      <rect x="44" y="44" width="32" height="2" fill="#8B86A8" />

      {/* Rack slot 2 */}
      <rect x="14" y="56" width="68" height="14" rx="2" fill="#46425E" />
      <rect x="19" y="61" width="6" height="4" fill="#A29BFE" />
      <rect x="29" y="61" width="6" height="4" fill="#7DF0D4" />
      <rect x="44" y="62" width="32" height="2" fill="#8B86A8" />

      {/* Rack slot 3 */}
      <rect x="14" y="74" width="68" height="10" rx="2" fill="#322E4A" />
      <rect x="19" y="78" width="6" height="3" fill="#00D2A0" />
      <rect x="29" y="78" width="6" height="3" fill="#00D2A0" />
      <rect x="44" y="78" width="32" height="2" fill="#6F6B8E" />
    </svg>
  );
}

/**
 * Pixel Castle + Rockets node art for World 8 (Deploy Live Shop) matching D-09 mockup 01.
 */
export function PixelCastleRocket({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={cn('h-16 w-16 shrink-0', className)}
    >
      {/* Golden crown */}
      <rect x="24" y="4" width="3" height="5" fill="#FDCB6E" />
      <rect x="30.5" y="2" width="3" height="7" fill="#FDCB6E" />
      <rect x="37" y="4" width="3" height="5" fill="#FDCB6E" />
      <rect x="24" y="8" width="16" height="4" fill="#FDCB6E" />

      {/* Left & right mini rockets */}
      <rect x="10" y="20" width="6" height="12" rx="2" fill="#FF7675" />
      <rect x="11" y="16" width="4" height="4" fill="#6C5CE7" />
      <rect x="48" y="20" width="6" height="12" rx="2" fill="#74B9FF" />
      <rect x="49" y="16" width="4" height="4" fill="#FF7675" />

      {/* Castle towers & walls */}
      <rect x="14" y="28" width="36" height="28" rx="3" fill="#7D859E" />
      <rect x="18" y="22" width="8" height="8" fill="#9DA5BD" />
      <rect x="28" y="18" width="8" height="12" fill="#9DA5BD" />
      <rect x="38" y="22" width="8" height="8" fill="#9DA5BD" />

      {/* Castle gate */}
      <rect x="26" y="40" width="12" height="16" rx="5" fill="#464B63" />
      <rect x="20" y="34" width="4" height="5" fill="#FDCB6E" />
      <rect x="40" y="34" width="4" height="5" fill="#FDCB6E" />
    </svg>
  );
}

/**
 * Pixel Shield + Crown node art for World 7 (Auth & Security) matching D-09 mockup 01.
 */
export function PixelShieldCrown({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={cn('h-16 w-16 shrink-0', className)}
    >
      {/* Circle base */}
      <circle cx="32" cy="34" r="24" fill="#6F768E" stroke="#4D536B" strokeWidth="4" />
      {/* Shield */}
      <path
        d="M32 20L44 24V34C44 41 38.5 46.5 32 49C25.5 46.5 20 41 20 34V24L32 20Z"
        fill="#A4ACC4"
        stroke="#464B63"
        strokeWidth="2.5"
      />
      <path d="M32 22V47C26.5 44.8 22 40 22 34V25.5L32 22Z" fill="#C4CBE0" />
      {/* Tilted golden crown on top-right */}
      <g transform="translate(36 4) rotate(16)">
        <rect x="2" y="3" width="3" height="5" fill="#FDCB6E" />
        <rect x="7" y="1" width="3" height="7" fill="#FDCB6E" />
        <rect x="12" y="3" width="3" height="5" fill="#FDCB6E" />
        <rect x="2" y="7" width="13" height="4" fill="#FDCB6E" />
      </g>
    </svg>
  );
}

const RIBBON_PALETTES = [
  { body: '#6C5CE7', top: '#8B7DF2', tail: '#E84393', accent: '#7DF0D4' },
  { body: '#F9CA24', top: '#FFE066', tail: '#E17055', accent: '#FFFFFF' },
  { body: '#00B894', top: '#2ED8B6', tail: '#00876A', accent: '#FFF9F0' },
  { body: '#48A9FE', top: '#74B9FF', tail: '#2E86DE', accent: '#FDCB6E' },
  { body: '#9B59B6', top: '#BE7AE0', tail: '#6C5CE7', accent: '#7DF0D4' },
  { body: '#E17055', top: '#FF9F43', tail: '#D63031', accent: '#FFF9F0' },
  { body: '#00CEC9', top: '#55EFC4', tail: '#0984E3', accent: '#FFF9F0' },
] as const;

/**
 * Colorful pixel award ribbon matching the Earned Badges grid in docs/mockups/01-world-map-complete.jpg.
 */
export function PixelBadgeRibbon({
  index,
  icon,
  unlocked,
  className,
}: {
  index: number;
  icon: string;
  unlocked: boolean;
  className?: string;
}) {
  const palette = RIBBON_PALETTES[index % RIBBON_PALETTES.length]!;
  const body = unlocked ? palette.body : '#B7B2C9';
  const top = unlocked ? palette.top : '#D1CDDF';
  const tail = unlocked ? palette.tail : '#9B96B0';

  return (
    <div className={cn('relative inline-flex h-16 w-14 items-center justify-center', className)}>
      <svg
        viewBox="0 0 56 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-full w-full drop-shadow-xs"
      >
        {/* Ribbon tails */}
        <path d="M16 42L12 61L24 55L28 60L28 42H16Z" fill={tail} />
        <path d="M40 42L44 61L32 55L28 60L28 42H40Z" fill={tail} />
        {/* Hexagon / shield medal body */}
        <path
          d="M28 4L48 14V36L28 48L8 36V14L28 4Z"
          fill={body}
          stroke="#2D2A3E"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M28 8L44 16V34L28 44L12 34V16L28 8Z" fill={top} fillOpacity="0.45" />
      </svg>
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-[11px] text-xl leading-none',
          !unlocked && 'opacity-65 grayscale',
        )}
      >
        {icon}
      </span>
    </div>
  );
}

/**
 * Crisp 1:1 stepped pixel-art pine tree for Pixel Town World Map scenery.
 */
export function PixelPineTree({
  className,
  variant = 'emerald',
}: {
  className?: string;
  variant?: 'emerald' | 'mint';
}) {
  const dark = variant === 'emerald' ? '#1E8E61' : '#25A073';
  const mid = variant === 'emerald' ? '#2DBE82' : '#3FD095';
  const light = variant === 'emerald' ? '#63E2AC' : '#7BF0BE';

  return (
    <svg
      viewBox="0 0 24 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={cn('h-10 w-8 shrink-0', className)}
    >
      {/* Ground shadow */}
      <rect x="6" y="29" width="12" height="2" fill="#E3D5BC" />
      {/* Trunk */}
      <rect x="10" y="23" width="4" height="7" fill="#8C6239" />
      <rect x="10" y="23" width="2" height="7" fill="#A6784B" />
      {/* Bottom tier */}
      <rect x="2" y="18" width="20" height="5" fill={dark} />
      <rect x="4" y="16" width="16" height="4" fill={mid} />
      <rect x="6" y="16" width="6" height="2" fill={light} />
      {/* Middle tier */}
      <rect x="4" y="12" width="16" height="4" fill={dark} />
      <rect x="6" y="10" width="12" height="4" fill={mid} />
      <rect x="8" y="10" width="4" height="2" fill={light} />
      {/* Top peak */}
      <rect x="8" y="6" width="8" height="4" fill={mid} />
      <rect x="10" y="3" width="4" height="4" fill={light} />
      <rect x="11" y="2" width="2" height="2" fill={light} />
    </svg>
  );
}

/**
 * Stepped pixel-art pastel mountain range matching docs/mockups/01-world-map-complete.jpg.
 */
export function PixelMountainRange({
  className,
  tone = 'peach',
  ...rest
}: {
  className?: string;
  tone?: 'peach' | 'lavender';
} & React.SVGProps<SVGSVGElement>) {
  const base = tone === 'peach' ? '#F0D4BA' : '#E2D6EE';
  const shadow = tone === 'peach' ? '#E4C0A0' : '#D0BFE4';
  const cap = tone === 'peach' ? '#FFF6EC' : '#F6F1FC';
  const ridge = tone === 'peach' ? '#F6E2CE' : '#EDE4F7';

  return (
    <svg
      {...rest}
      viewBox="0 0 128 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={cn('h-14 w-32 shrink-0', className)}
    >
      {/* Back secondary peak (right) */}
      <rect x="64" y="48" width="60" height="8" fill={shadow} />
      <rect x="70" y="40" width="48" height="8" fill={shadow} />
      <rect x="78" y="32" width="32" height="8" fill={base} />
      <rect x="84" y="24" width="20" height="8" fill={base} />
      <rect x="90" y="18" width="8" height="6" fill={cap} />

      {/* Main foreground peak (left-center) */}
      <rect x="4" y="48" width="88" height="8" fill={base} />
      <rect x="12" y="40" width="72" height="8" fill={base} />
      <rect x="20" y="32" width="56" height="8" fill={base} />
      <rect x="28" y="24" width="40" height="8" fill={base} />
      <rect x="34" y="16" width="28" height="8" fill={ridge} />
      <rect x="40" y="10" width="16" height="6" fill={cap} />
      <rect x="44" y="6" width="8" height="4" fill={cap} />

      {/* Pixel shadow facet on right slope of main peak */}
      <rect x="52" y="16" width="10" height="8" fill={shadow} />
      <rect x="56" y="24" width="12" height="8" fill={shadow} />
      <rect x="60" y="32" width="16" height="8" fill={shadow} />
      <rect x="64" y="40" width="20" height="8" fill={shadow} />
      <rect x="68" y="48" width="24" height="8" fill={shadow} />
    </svg>
  );
}

/**
 * Cute pixel stone / grass mound matching the path details in docs/mockups/01-world-map-complete.jpg.
 */
export function PixelRockMound({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={cn('h-4 w-8 shrink-0', className)}
    >
      <rect x="4" y="14" width="24" height="3" fill="#E3D5BC" />
      <rect x="6" y="10" width="14" height="5" fill="#9D96B8" />
      <rect x="8" y="6" width="10" height="4" fill="#B8B1CF" />
      <rect x="10" y="4" width="6" height="2" fill="#D5CFE8" />
      <rect x="18" y="11" width="8" height="4" fill="#8A82A6" />
      <rect x="20" y="9" width="5" height="2" fill="#B8B1CF" />
      {/* Tiny pixel grass tuft */}
      <rect x="3" y="12" width="3" height="3" fill="#2DBE82" />
      <rect x="26" y="12" width="3" height="3" fill="#3FD095" />
    </svg>
  );
}
