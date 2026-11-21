import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Scissors } from 'lucide-react';
import {
  BlockCounts,
  PLACE_META,
  PLACE_ORDER,
  PlaceKey,
  SubtractItQuestion,
} from '../types/game';
import { formatNum, numberToBlocks } from '../engine/mathEngine';
import { BaseTenBlock } from './BaseTenBlock';
import { soundEngine } from '../utils/sound';

interface SubtractItBoardProps {
  question: SubtractItQuestion;
  onStepsCompleteChange: (complete: boolean) => void;
  showSolution: boolean;
}

export const SubtractItBoard: React.FC<SubtractItBoardProps> = ({
  question,
  onStepsCompleteChange,
  showSolution,
}) => {
  const { a, b, answer, places } = question;
  const origA = numberToBlocks(a);
  const needB = numberToBlocks(b);

  const [topBlocks, setTopBlocks] = useState<BlockCounts>(() => numberToBlocks(a));
  const [borrowedDigits, setBorrowedDigits] = useState<BlockCounts>(() => numberToBlocks(a));
  const [activeIdx, setActiveIdx] = useState<number>(places.length - 1);
  const [flashPlace, setFlashPlace] = useState<PlaceKey | null>(null);

  useEffect(() => {
    setTopBlocks(numberToBlocks(a));
    setBorrowedDigits(numberToBlocks(a));
    setActiveIdx(places.length - 1);
    setFlashPlace(null);
  }, [a, b, places.length]);

  const allSubtracted = activeIdx < 0;

  useEffect(() => {
    onStepsCompleteChange(allSubtracted);
  }, [allSubtracted, onStepsCompleteChange]);

  const activePlace: PlaceKey | null = activeIdx >= 0 ? places[activeIdx] : null;
  const activeNeedsBorrow =
    activePlace !== null && topBlocks[activePlace] < needB[activePlace];

  // Find the nearest column to the left of activeIdx that has blocks to borrow from
  let borrowSourceIdx = -1;
  if (activeNeedsBorrow) {
    // Prefer immediate left if non-zero; otherwise walk left to find nearest non-zero donor
    for (let i = activeIdx - 1; i >= 0; i--) {
      if (topBlocks[places[i]] > 0) {
        borrowSourceIdx = i;
        break;
      }
    }
  }

  const handleBorrow = (fromIdx: number) => {
    if (fromIdx < 0 || fromIdx >= places.length - 1) return;
    const fromPlace = places[fromIdx];
    const toPlace = places[fromIdx + 1];
    if (topBlocks[fromPlace] <= 0) return;

    soundEngine.playTrade();
    setTopBlocks((prev) => ({
      ...prev,
      [fromPlace]: prev[fromPlace] - 1,
      [toPlace]: prev[toPlace] + 10,
    }));
    setBorrowedDigits((prev) => ({
      ...prev,
      [fromPlace]: prev[fromPlace] - 1,
      [toPlace]: prev[toPlace] + 10,
    }));
    setFlashPlace(toPlace);
    setTimeout(() => setFlashPlace(null), 260);
  };

  const handleTakeAway = (colIdx: number) => {
    if (colIdx !== activeIdx) return;
    const colPlace = places[colIdx];
    const take = needB[colPlace];
    if (topBlocks[colPlace] < take) return;

    if (take > 0) {
      soundEngine.playBlockRemove();
    } else {
      soundEngine.playBlockAdd(colPlace);
    }

    setTopBlocks((prev) => ({
      ...prev,
      [colPlace]: prev[colPlace] - take,
    }));
    setActiveIdx((prev) => prev - 1);
  };

  const displayBlocks = showSolution ? numberToBlocks(answer) : topBlocks;

  const colsClass =
    places.length === 5
      ? 'grid-cols-2 sm:grid-cols-5'
      : places.length === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-3';

  return (
    <div className="space-y-4 w-full">
      {/* Vertical Subtraction Header with Live Borrow Strike-Throughs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-col items-end font-math text-2xl sm:text-3xl font-bold text-slate-900 select-none">
          {/* Borrowed Replacement Digits */}
          <div className="flex items-center justify-end gap-2 sm:gap-3 h-7 mb-0.5">
            {places.map((p) => {
              const changed = borrowedDigits[p] !== origA[p];
              return (
                <div key={`bor-${p}`} className="w-8 sm:w-9 text-center">
                  {changed && (
                    <span className="inline-block px-1.5 py-0.5 rounded-md bg-purple-100 text-purple-800 border border-purple-300 text-xs font-bold leading-none animate-block-in">
                      {borrowedDigits[p]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Minuend A */}
          <div className="flex items-center justify-end gap-2 sm:gap-3">
            {places.map((p) => {
              const changed = borrowedDigits[p] !== origA[p];
              return (
                <div
                  key={`min-${p}`}
                  className={`w-8 sm:w-9 text-center ${
                    changed ? 'line-through text-slate-400' : PLACE_META[p].textClass
                  }`}
                >
                  {origA[p] > 0 || a >= PLACE_META[p].value ? origA[p] : ''}
                </div>
              );
            })}
          </div>

          {/* Subtrahend B */}
          <div className="flex items-center justify-end gap-2 sm:gap-3 border-b-2 border-slate-800 pb-1">
            <span className="text-slate-500 mr-1">−</span>
            {places.map((p) => (
              <div key={`sub-${p}`} className={`w-8 sm:w-9 text-center ${PLACE_META[p].textClass}`}>
                {needB[p] > 0 || b >= PLACE_META[p].value ? needB[p] : ''}
              </div>
            ))}
          </div>

          {/* Status */}
          <div className="pt-1 text-right">
            {showSolution ? (
              <span className="text-emerald-700">{formatNum(answer)}</span>
            ) : allSubtracted ? (
              <span className="text-sm font-sans font-semibold text-emerald-700 flex items-center gap-1">
                <Check className="w-4 h-4" /> All taken away! Enter the answer left over.
              </span>
            ) : (
              <span className="text-sm font-sans font-semibold text-slate-600">
                Working on: <strong className={PLACE_META[places[activeIdx]].textClass}>{PLACE_META[places[activeIdx]].label}</strong>
              </span>
            )}
          </div>
        </div>

        <div className="text-sm text-slate-600 max-w-xs text-center sm:text-left">
          {showSolution ? (
            <p className="font-semibold text-emerald-800">
              Complete Difference: {formatNum(a)} − {formatNum(b)} = {formatNum(answer)}
            </p>
          ) : allSubtracted ? (
            <p className="font-semibold text-emerald-800">
              Great borrowing! Count the blocks left in each tray and enter the answer.
            </p>
          ) : activeNeedsBorrow ? (
            <p>
              Not enough in <strong>{PLACE_META[places[activeIdx]].label}</strong> ({topBlocks[places[activeIdx]]} &lt; {needB[places[activeIdx]]}). Tap{' '}
              <span className="font-bold text-purple-700">Borrow 1 → 10</span> on the glowing tray to the left!
            </p>
          ) : (
            <p>
              Tap <span className="font-bold text-emerald-700">Take Away {needB[places[activeIdx]]}</span> in the{' '}
              <strong>{PLACE_META[places[activeIdx]].label}</strong> tray!
            </p>
          )}
        </div>
      </div>

      {/* Block Columns */}
      <div className={`grid ${colsClass} gap-2.5 w-full`}>
        {places.map((place, idx) => {
          const meta = PLACE_META[place];
          const count = displayBlocks[place];
          const isCompleted = !showSolution && idx > activeIdx;
          const isActive = !showSolution && idx === activeIdx;
          const isBorrowDonor = !showSolution && idx === borrowSourceIdx;
          const canTakeAway = isActive && count >= needB[place];
          const isFlashing = flashPlace === place;
          const orderIdx = PLACE_ORDER.indexOf(place);
          const canSplitRight = orderIdx < PLACE_ORDER.length - 1;

          return (
            <div
              key={place}
              className={`flex flex-col rounded-2xl border-2 transition-all ${meta.borderClass} ${
                meta.bgClass
              } ${
                isActive || isBorrowDonor ? 'ring-2 ring-amber-400' : ''
              } ${isCompleted ? 'opacity-85' : ''} ${
                isFlashing ? 'animate-trade-flash' : ''
              } overflow-hidden`}
            >
              <div className="px-2.5 py-2 border-b border-black/5 bg-white/75 flex items-center justify-between gap-1">
                <div className="min-w-0">
                  <div className={`text-xs font-bold truncate ${meta.textClass}`}>
                    {meta.label}
                  </div>
                  {!showSolution && !isCompleted && (
                    <div className="text-[11px] font-math text-slate-500">
                      Take {needB[place]}
                    </div>
                  )}
                </div>
                <span
                  className={`font-math text-base font-bold px-2 py-0.5 rounded-lg bg-white border border-black/10 ${meta.textClass}`}
                >
                  {count}
                </span>
              </div>

              <div className="flex-1 flex flex-wrap items-center justify-center content-start gap-1 p-2 min-h-[124px]">
                {count === 0 ? (
                  <span className="text-xs text-slate-400 my-auto">0</span>
                ) : (
                  Array.from({ length: count }).map((_, i) => (
                    <BaseTenBlock
                      key={`${place}-${i}`}
                      place={place}
                      size={count > 8 ? 'sm' : 'md'}
                    />
                  ))
                )}
              </div>

              <div className="p-2 bg-white/80 border-t border-black/5">
                {showSolution ? (
                  <div className="min-h-[36px] flex items-center justify-center text-[11px] font-semibold text-emerald-700">
                    {count} left
                  </div>
                ) : isCompleted ? (
                  <div className="min-h-[44px] flex items-center justify-center gap-1 text-xs font-bold text-emerald-700">
                    <Check className="w-4 h-4" />
                    <span>{count} left</span>
                  </div>
                ) : isBorrowDonor && canSplitRight ? (
                  <button
                    type="button"
                    onClick={() => handleBorrow(idx)}
                    className="min-h-[44px] w-full px-2 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition-transform"
                  >
                    <span>Borrow 1 → 10</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                ) : canTakeAway ? (
                  <button
                    type="button"
                    onClick={() => handleTakeAway(idx)}
                    className="min-h-[44px] w-full px-2 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition-transform"
                  >
                    <Scissors className="w-3.5 h-3.5 shrink-0" />
                    <span>{needB[place] === 0 ? 'Take 0 (Next)' : `Take Away ${needB[place]}`}</span>
                  </button>
                ) : isActive && activeNeedsBorrow ? (
                  <div className="min-h-[44px] flex items-center justify-center text-[11px] font-bold text-purple-700 text-center leading-tight">
                    Borrow from left!
                  </div>
                ) : (
                  <div className="min-h-[44px] flex items-center justify-center text-[11px] font-medium text-slate-400">
                    Waiting turn
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
