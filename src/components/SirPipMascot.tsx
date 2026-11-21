import React from 'react';
import { Lightbulb, Sparkles, CheckCircle2, RotateCcw } from 'lucide-react';

export type MascotMood = 'idle' | 'hint' | 'retry' | 'correct' | 'solution';

interface SirPipBadgeProps {
  size?: 'md' | 'lg';
}

/**
 * Clean flat paper-cut vector dragon emblem (Sir Pip) styled to match
 * SproutDesk's soft Meadow & Sunshine pastel storybook palette.
 */
export const SirPipBadge: React.FC<SirPipBadgeProps> = ({ size = 'md' }) => {
  const dim = size === 'lg' ? 'w-20 h-20' : 'w-14 h-14 sm:w-16 sm:h-16';

  return (
    <div
      className={`${dim} rounded-full bg-emerald-50 border-2 border-amber-300 flex items-center justify-center shrink-0 shadow-[0_3px_0_0_rgba(245,158,11,0.18)] overflow-hidden`}
      aria-label="Sir Pip the friendly castle dragon"
    >
      <svg
        viewBox="0 0 80 80"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-hidden="true"
      >
        {/* Soft pastel Meadow sky circle */}
        <circle cx="40" cy="40" r="40" fill="#ECFDF5" />
        {/* Layered paper-cut hill accent */}
        <path d="M0 62C14 54 28 54 40 58C52 62 66 56 80 52V80H0V62Z" fill="#D1FAE5" />

        {/* Little paper-cut wings */}
        <path d="M19 42C12 36 12 26 21 25L27 36L19 42Z" fill="#FDE68A" />
        <path d="M61 42C68 36 68 26 59 25L53 36L61 42Z" fill="#FDE68A" />

        {/* Dragon body collar */}
        <path d="M23 76C23 60 30 52 40 52C50 52 57 60 57 76H23Z" fill="#34D399" />
        <path d="M32 76C32 64 35 57 40 57C45 57 48 64 48 76H32Z" fill="#FEF3C7" />

        {/* Little gold horns / crest */}
        <path d="M28 24L24 13L35 19L28 24Z" fill="#FBBF24" />
        <path d="M52 24L56 13L45 19L52 24Z" fill="#FBBF24" />
        <path d="M36 19L40 11L44 19H36Z" fill="#F59E0B" />

        {/* Dragon head */}
        <rect x="21" y="21" width="38" height="34" rx="17" fill="#6EE7B7" />
        {/* Soft snout layer */}
        <rect x="25" y="36" width="30" height="19" rx="9.5" fill="#A7F3D0" />

        {/* Friendly eyes */}
        <circle cx="32" cy="32" r="3" fill="#1E293B" />
        <circle cx="48" cy="32" r="3" fill="#1E293B" />
        <circle cx="33" cy="31" r="1" fill="#FFFFFF" />
        <circle cx="49" cy="31" r="1" fill="#FFFFFF" />

        {/* Rosy paper-cut cheeks */}
        <circle cx="25" cy="40" r="3.2" fill="#FDA4AF" opacity="0.7" />
        <circle cx="55" cy="40" r="3.2" fill="#FDA4AF" opacity="0.7" />

        {/* Nostrils & gentle smile */}
        <circle cx="35.5" cy="41.5" r="1.3" fill="#059669" />
        <circle cx="44.5" cy="41.5" r="1.3" fill="#059669" />
        <path
          d="M34 47C36.5 49.5 43.5 49.5 46 47"
          stroke="#065F46"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

interface SirPipMascotProps {
  message: string;
  mood?: MascotMood;
}

export const SirPipMascot: React.FC<SirPipMascotProps> = ({ message, mood = 'idle' }) => {
  const moodConfig: Record<
    MascotMood,
    { label: string; border: string; bg: string; icon: React.ReactNode }
  > = {
    idle: {
      label: 'Sir Pip says',
      border: 'border-slate-200',
      bg: 'bg-white',
      icon: <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />,
    },
    hint: {
      label: 'Castle Hint',
      border: 'border-amber-200',
      bg: 'bg-amber-50/80',
      icon: <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />,
    },
    retry: {
      label: 'Try One More Time',
      border: 'border-orange-200',
      bg: 'bg-orange-50/80',
      icon: <RotateCcw className="w-4 h-4 text-orange-600 shrink-0" />,
    },
    correct: {
      label: 'Treasure Unlocked',
      border: 'border-emerald-200',
      bg: 'bg-emerald-50/80',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />,
    },
    solution: {
      label: 'Block Solution',
      border: 'border-sky-200',
      bg: 'bg-sky-50/80',
      icon: <Lightbulb className="w-4 h-4 text-sky-600 shrink-0" />,
    },
  };

  const cfg = moodConfig[mood];
  const showHeader = mood !== 'idle';

  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <SirPipBadge size="md" />

      <div
        className={`flex-1 rounded-2xl border ${cfg.border} ${cfg.bg} px-4 sm:px-5 py-3.5 shadow-[0_2px_0_0_rgba(15,23,42,0.04)] transition-colors duration-200`}
        role="status"
        aria-live="polite"
      >
        {showHeader && (
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 mb-1">
            {cfg.icon}
            <span>{cfg.label}</span>
          </div>
        )}
        <p
          className={
            showHeader
              ? 'text-base sm:text-lg font-semibold text-slate-800 leading-snug'
              : 'font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug'
          }
        >
          {message}
        </p>
      </div>
    </div>
  );
};
