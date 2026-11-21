import React from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react';
import { BlockCounts, PLACE_META, PLACE_ORDER, PlaceKey } from '../types/game';
import { BaseTenBlock } from './BaseTenBlock';

interface PlaceValueColumnsProps {
  places: PlaceKey[];
  blocks: BlockCounts;
  mode: 'readonly' | 'build' | 'trade';
  onAdd?: (place: PlaceKey) => void;
  onRemove?: (place: PlaceKey) => void;
  onTradeUp?: (fromPlace: PlaceKey) => void;
  onTradeDown?: (fromPlace: PlaceKey) => void;
  highlightPlace?: PlaceKey | null;
  flashPlace?: PlaceKey | null;
  compact?: boolean;
}

export const PlaceValueColumns: React.FC<PlaceValueColumnsProps> = ({
  places,
  blocks,
  mode,
  onAdd,
  onRemove,
  onTradeUp,
  onTradeDown,
  highlightPlace = null,
  flashPlace = null,
  compact = false,
}) => {
  const colsClass =
    places.length === 5
      ? 'grid-cols-2 sm:grid-cols-5'
      : places.length === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-3';

  return (
    <div className={`grid ${colsClass} gap-2.5 sm:gap-3 w-full`}>
      {places.map((place) => {
        const meta = PLACE_META[place];
        const count = blocks[place];
        const orderIdx = PLACE_ORDER.indexOf(place);
        const canTradeUp = mode === 'trade' && count >= 10 && orderIdx > 0;
        const canTradeDown = mode === 'trade' && count >= 1 && orderIdx < PLACE_ORDER.length - 1;
        const isHighlighted = highlightPlace === place;
        const isFlashing = flashPlace === place;

        return (
          <div
            key={place}
            className={`flex flex-col rounded-2xl border-2 transition-colors ${meta.borderClass} ${
              meta.bgClass
            } ${isHighlighted ? 'ring-2 ring-amber-400' : ''} ${
              isFlashing ? 'animate-trade-flash' : ''
            } overflow-hidden`}
          >
            {/* Column Header */}
            <div className="px-3 py-2.5 border-b border-black/5 bg-white/80 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className={`text-sm sm:text-base font-bold truncate ${meta.textClass}`}>
                  {meta.label}
                </div>
                <div className="text-xs sm:text-sm font-math font-semibold text-slate-600">
                  {meta.shortLabel}
                </div>
              </div>
              <span
                className={`font-math text-lg sm:text-xl font-bold px-2.5 py-0.5 rounded-lg bg-white border border-black/10 ${meta.textClass}`}
              >
                {count}
              </span>
            </div>

            {/* Blocks Well */}
            <div
              className={`flex-1 flex flex-wrap items-center justify-center content-start gap-1.5 p-2.5 ${
                compact ? 'min-h-[96px]' : 'min-h-[132px] sm:min-h-[156px]'
              }`}
            >
              {count === 0 ? (
                <span className="text-sm font-medium text-slate-400 my-auto">Empty</span>
              ) : (
                Array.from({ length: count }).map((_, i) => (
                  <BaseTenBlock
                    key={`${place}-${i}`}
                    place={place}
                    size={compact || count > 9 ? 'sm' : 'md'}
                  />
                ))
              )}
            </div>

            {/* Interactive Controls */}
            {mode === 'build' && (
              <div className="p-2 bg-white/80 border-t border-black/5 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onRemove?.(place)}
                  disabled={count <= 0}
                  aria-label={`Remove 1 ${meta.label}`}
                  className="min-h-[44px] min-w-[44px] flex-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-700 disabled:opacity-35 transition-transform"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onAdd?.(place)}
                  disabled={count >= 9}
                  aria-label={`Add 1 ${meta.label}`}
                  className={`min-h-[44px] min-w-[44px] flex-1 rounded-xl active:scale-95 flex items-center justify-center shadow-xs disabled:opacity-35 transition-transform ${meta.btnClass}`}
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            )}

            {mode === 'trade' && (
              <div className="p-2 bg-white/80 border-t border-black/5 flex flex-col gap-1.5">
                {canTradeUp && (
                  <button
                    type="button"
                    onClick={() => onTradeUp?.(place)}
                    className="min-h-[44px] w-full px-2 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition-transform"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                    <span>Trade 10 → 1</span>
                  </button>
                )}
                {canTradeDown && (
                  <button
                    type="button"
                    onClick={() => onTradeDown?.(place)}
                    className="min-h-[44px] w-full px-2 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 active:scale-95 text-slate-800 text-xs font-bold flex items-center justify-center gap-1 transition-transform"
                  >
                    <span>Break 1 → 10</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
                {!canTradeUp && !canTradeDown && (
                  <div className="min-h-[44px] flex items-center justify-center text-[11px] font-medium text-slate-400">
                    No trades here
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
