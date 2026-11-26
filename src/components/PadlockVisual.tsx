import { memo } from 'react'

interface PadlockVisualProps {
  state: 'locked' | 'unlocked' | 'wiped'
}

/**
 * Minimalist sculpted metallic padlock inspired by dark obsidian hardware UI.
 * Animates shackle lift cleanly on unlock using GPU transforms.
 */
export const PadlockVisual = memo(function PadlockVisual({
  state,
}: PadlockVisualProps) {
  const isUnlocked = state === 'unlocked'
  const isWiped = state === 'wiped'

  return (
    <div className="relative flex items-center justify-center select-none" aria-hidden="true">
      {/* Subtle studio backlight halo behind the padlock */}
      <div
        className={`pointer-events-none absolute h-20 w-24 rounded-full blur-2xl transition-colors duration-500 ${
          isWiped
            ? 'bg-rose-500/25'
            : isUnlocked
              ? 'bg-emerald-400/25'
              : 'bg-indigo-400/20'
        }`}
      />
      <svg
        viewBox="0 0 120 124"
        className="relative h-24 w-24 drop-shadow-[0_12px_20px_rgba(0,0,0,0.55)]"
        fill="none"
      >
        <defs>
          <linearGradient id="shackleGrad" x1="28" y1="12" x2="92" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9CA3AF" stopOpacity="0.9" />
            <stop offset="35%" stopColor="#374151" />
            <stop offset="70%" stopColor="#111827" />
            <stop offset="100%" stopColor="#6B7280" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="bodyGrad" x1="60" y1="48" x2="60" y2="116" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#262C3D" />
            <stop offset="45%" stopColor="#141824" />
            <stop offset="100%" stopColor="#090C12" />
          </linearGradient>
          <linearGradient id="bodyRim" x1="24" y1="48" x2="96" y2="116" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.16" />
          </linearGradient>
          <linearGradient id="fadeBottom" x1="60" y1="78" x2="60" y2="118" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#080B12" stopOpacity="0" />
            <stop offset="100%" stopColor="#080B12" stopOpacity="0.85" />
          </linearGradient>
        </defs>

        {/* Shackle */}
        <g
          className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            transform: isUnlocked ? 'translateY(-10px)' : 'translateY(0px)',
          }}
        >
          <path
            d="M37 54V35C37 22.2975 47.2975 12 60 12C72.7025 12 83 22.2975 83 35V54"
            stroke="url(#shackleGrad)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M39.5 48V35C39.5 23.6782 48.6782 14.5 60 14.5C71.3218 14.5 80.5 23.6782 80.5 35"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>

        {/* Padlock Body */}
        <rect
          x="22"
          y="48"
          width="76"
          height="66"
          rx="14"
          fill="url(#bodyGrad)"
          stroke="url(#bodyRim)"
          strokeWidth="1.2"
        />

        {/* Subtle geometric security emblem */}
        <g
          opacity={isWiped ? 0.5 : 0.75}
          stroke={isWiped ? '#FB7185' : isUnlocked ? '#34D399' : '#94A3B8'}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M60 71L69 76.2V86.6L60 91.8L51 86.6V76.2L60 71Z" />
          <path d="M60 76.5V86.3" />
          <path d="M55.5 79.1L64.5 83.7" />
          <path d="M64.5 79.1L55.5 83.7" />
        </g>

        {/* Soft gradient vignette blending bottom edge */}
        <rect x="22" y="76" width="76" height="40" rx="14" fill="url(#fadeBottom)" />
      </svg>
    </div>
  )
})
