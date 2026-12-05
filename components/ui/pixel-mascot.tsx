import { cn } from '@/lib/utils';

export interface NongBitMascotProps {
  className?: string;
  mood?: 'happy' | 'tip' | 'celebrate';
}

/**
 * Pixel-art purple robot mascot ("น้องบิต") following D-09 Vision Mockups.
 * Rendered as a crisp inline SVG with zero external network/image overhead.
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
