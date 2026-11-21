import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import {
  AddItQuestion,
  BlockCounts,
  PLACE_META,
  PLACE_ORDER,
  PlaceKey,
} from '../types/game';
import { blocksToNumber, formatNum, numberToBlocks } from '../engine/mathEngine';
import { BaseTenBlock } from './BaseTenBlock';
import { soundEngine } from '../utils/sound';

interface AddItBoardProps {
  question: AddItQuestion;
  onRegroupStatusChange: (needsRegrouping: boolean) => void;
  showSolution: boolean;
}

export const AddItBoard: React.FC<AddItBoardProps> = ({
  question,
  onRegroupStatusChange,
  showSolution,
}) => {
  const { a, b, answer, places } = question;
  const blocksA = numberToBlocks(a);
  const blocksB = numberToBlocks(b);

  const [blocks, setBlocks] = useState<BlockCounts>(() => ({
    tenThousands: blocksA.tenThousands + blocksB.tenThousands,
    thousands: blocksA.thousands + blocksB.thousands,
    hundreds: blocksA.hundreds + blocksB.hundreds,
    tens: blocksA.tens + blocksB.tens,
    ones: blocksA.ones + blocksB.ones,
  }));

  const [carries, setCarries] = useState<BlockCounts>({
    tenThousands: 0,
    thousands: 0,
    hundreds: 0,
    tens: 0,
    ones: 0,
  });

  const [flashPlace, setFlashPlace] = useState<PlaceKey | null>(null);

  useEffect(() => {
    const bA = numberToBlocks(a);
    const bB = numberToBlocks(b);
    setBlocks({
      tenThousands: bA.tenThousands + bB.tenThousands,
      thousands: bA.thousands + bB.thousands,
      hundreds: bA.hundreds + bB.hundreds,
      tens: bA.tens + bB.tens,
      ones: bA.ones + bB.ones,
    });
    setCarries({ tenThousands: 0, thousands: 0, hundreds: 0, tens: 0, ones: 0 });
    setFlashPlace(null);
  }, [a, b]);

  const needsRegrouping = places.some((p) => blocks[p] >= 10);

  useEffect(() => {
    onRegroupStatusChange(needsRegrouping);
  }, [needsRegrouping, onRegroupStatusChange]);

  const handleCarry = (fromPlace: PlaceKey) => {
    const orderIdx = PLACE_ORDER.indexOf(fromPlace);
    if (orderIdx <= 0) return;
    const toPlace = PLACE_ORDER[orderIdx - 1];
    if (blocks[fromPlace] < 10) return;

    soundEngine.playTrade();
    setBlocks((prev) => ({
      ...prev,
      [fromPlace]: prev[fromPlace] - 10,
      [toPlace]: prev[toPlace] + 1,
    }));
    setCarries((prev) => ({
      ...prev,
      [toPlace]: prev[toPlace] + 1,
    }));
    setFlashPlace(toPlace);
    setTimeout(() => setFlashPlace(null), 260);
  };

  const displayBlocks = showSolution ? numberToBlocks(answer) : blocks;

  const colsClass =
    places.length === 5
      ? 'grid-cols-2 sm:grid-cols-5'
      : places.length === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-3';

  return (
    <div className="space-y-4 w-full">
      {/* Aligned Vertical Addition Header with Live Carry Badges */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-col items-end font-math text-2xl sm:text-3xl font-bold text-slate-900 select-none">
          {/* Carry Row */}
          <div className="flex items-center justify-end gap-2 sm:gap-3 h-7 mb-0.5">
            {places.map((p) => (
              <div key={`carry-${p}`} className="w-7 sm:w-8 text-center">
                {carries[p] > 0 && (
                  <span className="inline-block px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold leading-none animate-block-in">
                    +{carries[p]}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Top Addend */}
          <div className="flex items-center justify-end gap-2 sm:gap-3">
            {places.map((p) => (
              <div key={`a-${p}`} className={`w-7 sm:w-8 text-center ${PLACE_META[p].textClass}`}>
                {blocksA[p] > 0 || a >= PLACE_META[p].value ? blocksA[p] : ''}
              </div>
            ))}
          </div>

          {/* Bottom Addend */}
          <div className="flex items-center justify-end gap-2 sm:gap-3 border-b-2 border-slate-800 pb-1">
            <span className="text-slate-500 mr-1">+</span>
            {places.map((p) => (
              <div key={`b-${p}`} className={`w-7 sm:w-8 text-center ${PLACE_META[p].textClass}`}>
                {blocksB[p] > 0 || b >= PLACE_META[p].value ? blocksB[p] : ''}
              </div>
            ))}
          </div>

          {/* Sum Row Preview */}
          <div className="flex items-center justify-end gap-2 sm:gap-3 pt-1 text-slate-700">
            {showSolution ? (
              <span className="text-emerald-700">{formatNum(answer)}</span>
            ) : needsRegrouping ? (
              <span className="text-sm font-sans font-semibold text-amber-700">
                Trade 10 → 1 below!
              </span>
            ) : (
              <span className="text-sm font-sans font-semibold text-emerald-700 flex items-center gap-1">
                <Check className="w-4 h-4" /> Ready! Type total: {formatNum(blocksToNumber(blocks))}?
              </span>
            )}
          </div>
        </div>

        <div className="text-sm text-slate-600 max-w-xs text-center sm:text-left">
          {showSolution ? (
            <p className="font-semibold text-emerald-800">
              Complete Sum: {formatNum(a)} + {formatNum(b)} = {formatNum(answer)}
            </p>
          ) : needsRegrouping ? (
            <p>
              Tap <span className="font-bold text-amber-700">Trade 10 → 1</span> on any tray with 10 or more blocks to carry!
            </p>
          ) : (
            <p className="font-semibold text-emerald-800">
              All trays regrouped! Count the blocks and enter the total sum.
            </p>
          )}
        </div>
      </div>

      {/* Block Columns */}
      <div className={`grid ${colsClass} gap-2.5 w-full`}>
        {places.map((place) => {
          const meta = PLACE_META[place];
          const count = displayBlocks[place];
          const canCarry = !showSolution && count >= 10 && PLACE_ORDER.indexOf(place) > 0;
          const isFlashing = flashPlace === place;

          return (
            <div
              key={place}
              className={`flex flex-col rounded-2xl border-2 ${meta.borderClass} ${meta.bgClass} ${
                canCarry ? 'ring-2 ring-amber-400' : ''
              } ${isFlashing ? 'animate-trade-flash' : ''} overflow-hidden`}
            >
              <div className="px-2.5 py-2 border-b border-black/5 bg-white/75 flex items-center justify-between gap-1">
                <span className={`text-xs font-bold truncate ${meta.textClass}`}>
                  {meta.label}
                </span>
                <span
                  className={`font-math text-base font-bold px-2 py-0.5 rounded-lg bg-white border ${
                    canCarry ? 'border-amber-400 text-amber-700' : 'border-black/10 ' + meta.textClass
                  }`}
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
                {canCarry ? (
                  <button
                    type="button"
                    onClick={() => handleCarry(place)}
                    className="min-h-[44px] w-full px-2 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition-transform"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                    <span>Trade 10 → 1</span>
                  </button>
                ) : (
                  <div className="min-h-[36px] flex items-center justify-center text-[11px] font-medium text-slate-500">
                    {count === 0 ? 'Empty' : `${count} ${count === 1 ? 'block' : 'blocks'}`}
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
