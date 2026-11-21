import React from 'react';
import { PlaceKey } from '../types/game';

interface BaseTenBlockProps {
  place: PlaceKey;
  size?: 'sm' | 'md';
  crossedOut?: boolean;
}

export const BaseTenBlock: React.FC<BaseTenBlockProps> = ({
  place,
  size = 'md',
  crossedOut = false,
}) => {
  const isSm = size === 'sm';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none animate-block-in ${
        crossedOut ? 'opacity-35' : ''
      }`}
      aria-hidden="true"
    >
      {place === 'ones' && (
        <svg
          width={isSm ? 14 : 22}
          height={isSm ? 14 : 22}
          viewBox="0 0 24 24"
          className="drop-shadow-xs"
        >
          <polygon points="4,7 12,3 20,7 12,11" fill="#4ADE80" stroke="#15803D" strokeWidth="1.4" />
          <polygon points="4,7 12,11 12,21 4,17" fill="#22C55E" stroke="#15803D" strokeWidth="1.4" />
          <polygon points="12,11 20,7 20,17 12,21" fill="#16A34A" stroke="#15803D" strokeWidth="1.4" />
        </svg>
      )}

      {place === 'tens' && (
        <svg
          width={isSm ? 10 : 14}
          height={isSm ? 40 : 62}
          viewBox="0 0 16 64"
          className="drop-shadow-xs"
        >
          <rect x="2" y="2" width="12" height="60" rx="2" fill="#2563EB" stroke="#1D4ED8" strokeWidth="1.5" />
          <rect x="3" y="3" width="4" height="58" rx="1" fill="#60A5FA" opacity="0.45" />
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <line
              key={i}
              x1="2.5"
              y1={2 + i * 6}
              x2="13.5"
              y2={2 + i * 6}
              stroke="#1E40AF"
              strokeWidth="1"
            />
          ))}
        </svg>
      )}

      {place === 'hundreds' && (
        <svg
          width={isSm ? 34 : 52}
          height={isSm ? 34 : 52}
          viewBox="0 0 56 56"
          className="drop-shadow-xs"
        >
          <rect x="3" y="3" width="50" height="50" rx="3" fill="#EA580C" stroke="#C2410C" strokeWidth="1.8" />
          <rect x="5" y="5" width="46" height="46" rx="1.5" fill="#F97316" />
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <React.Fragment key={i}>
              <line x1={3 + i * 5} y1="4" x2={3 + i * 5} y2="52" stroke="#C2410C" strokeWidth="0.7" opacity="0.65" />
              <line x1="4" y1={3 + i * 5} x2="52" y2={3 + i * 5} stroke="#C2410C" strokeWidth="0.7" opacity="0.65" />
            </React.Fragment>
          ))}
        </svg>
      )}

      {place === 'thousands' && (
        <svg
          width={isSm ? 40 : 58}
          height={isSm ? 40 : 58}
          viewBox="0 0 64 64"
          className="drop-shadow-sm"
        >
          <polygon points="8,18 32,6 56,18 32,30" fill="#A78BFA" stroke="#5B21B6" strokeWidth="1.6" />
          <polygon points="8,18 32,30 32,58 8,46" fill="#7C3AED" stroke="#5B21B6" strokeWidth="1.6" />
          <polygon points="32,30 56,18 56,46 32,58" fill="#6D28D9" stroke="#5B21B6" strokeWidth="1.6" />
          <line x1="16" y1="22" x2="16" y2="50" stroke="#DDD6FE" strokeWidth="0.8" opacity="0.5" />
          <line x1="24" y1="26" x2="24" y2="54" stroke="#DDD6FE" strokeWidth="0.8" opacity="0.5" />
          <line x1="8" y1="28" x2="32" y2="40" stroke="#DDD6FE" strokeWidth="0.8" opacity="0.5" />
          <line x1="8" y1="38" x2="32" y2="50" stroke="#DDD6FE" strokeWidth="0.8" opacity="0.5" />
          <text
            x="44"
            y="43"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="#F5F3FF"
            fontFamily="JetBrains Mono, monospace"
          >
            1K
          </text>
        </svg>
      )}

      {place === 'tenThousands' && (
        <svg
          width={isSm ? 46 : 64}
          height={isSm ? 38 : 54}
          viewBox="0 0 72 60"
          className="drop-shadow-sm"
        >
          {/* Gold treasure tray base */}
          <polygon points="6,36 16,22 56,22 66,36" fill="#FDE68A" stroke="#B45309" strokeWidth="1.8" />
          <rect x="6" y="36" width="60" height="16" rx="3" fill="#D97706" stroke="#92400E" strokeWidth="1.8" />
          {/* Mini purple-gold stacked cubes inside tray */}
          <rect x="14" y="14" width="12" height="14" rx="1.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
          <rect x="29" y="10" width="14" height="18" rx="1.5" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
          <rect x="46" y="14" width="12" height="14" rx="1.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
          <text
            x="36"
            y="48"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill="#FFFBEB"
            fontFamily="JetBrains Mono, monospace"
          >
            10K
          </text>
        </svg>
      )}

      {crossedOut && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 40 40"
        >
          <line x1="6" y1="34" x2="34" y2="6" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
};
