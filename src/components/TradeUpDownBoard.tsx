import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Coins, RotateCcw } from 'lucide-react';
import {
  BlockCounts,
  PLACE_META,
  PLACE_ORDER,
  PlaceKey,
  TradeUpDownQuestion,
} from '../types/game';
import { blocksToNumber, formatNum } from '../engine/mathEngine';
import { BaseTenBlock } from './BaseTenBlock';
import { soundEngine } from '../utils/sound';

interface TradeUpDownBoardProps {
  question: TradeUpDownQuestion;
  onReadyToAnswerChange: (ready: boolean) => void;
  showSolution: boolean;
}

export const TradeUpDownBoard: React.FC<TradeUpDownBoardProps> = ({
  question,
  onReadyToAnswerChange,
  showSolution,
}) => {
  const {
    direction,
    totalValue,
    expectedAnswer,
    initialBlocks,
    targetBlocks,
    tollPlace,
    tollAmount,
    tollTotalValue,
    places,
  } = question;

  const [blocks, setBlocks] = useState<BlockCounts>(() => ({ ...initialBlocks }));
  const [tollPaid, setTollPaid] = useState(false);
  const [flashPlace, setFlashPlace] = useState<PlaceKey | null>(null);

  useEffect(() => {
    setBlocks({ ...initialBlocks });
    setTollPaid(false);
    setFlashPlace(null);
  }, [question, initialBlocks]);

  const isPacked = places.every((p) => blocks[p] <= 9);
  const isReadyToType = direction === 'up' ? isPacked : tollPaid;

  useEffect(() => {
    onReadyToAnswerChange(isReadyToType);
  }, [isReadyToType, onReadyToAnswerChange]);

  const handleTradeUp = (fromPlace: PlaceKey) => {
    if (showSolution) return;
    const idx = PLACE_ORDER.indexOf(fromPlace);
    if (idx <= 0 || blocks[fromPlace] < 10) return;
    const toPlace = PLACE_ORDER[idx - 1];
    soundEngine.playTrade();
    setBlocks((prev) => ({
      ...prev,
      [fromPlace]: prev[fromPlace] - 10,
      [toPlace]: prev[toPlace] + 1,
    }));
    setFlashPlace(toPlace);
    setTimeout(() => setFlashPlace(null), 260);
  };

  const handleBreakDown = (fromPlace: PlaceKey) => {
    if (showSolution || tollPaid) return;
    const idx = PLACE_ORDER.indexOf(fromPlace);
    if (idx >= PLACE_ORDER.length - 1 || blocks[fromPlace] < 1) return;
    const toPlace = PLACE_ORDER[idx + 1];
    soundEngine.playTrade();
    setBlocks((prev) => ({
      ...prev,
      [fromPlace]: prev[fromPlace] - 1,
      [toPlace]: prev[toPlace] + 10,
    }));
    setFlashPlace(toPlace);
    setTimeout(() => setFlashPlace(null), 260);
  };

  const handlePayToll = () => {
    if (showSolution || tollPaid || !tollPlace || !tollAmount) return;
    if (blocks[tollPlace] < tollAmount) return;
    soundEngine.playBlockRemove();
    setBlocks((prev) => ({
      ...prev,
      [tollPlace]: prev[tollPlace] - tollAmount,
    }));
    setTollPaid(true);
    setFlashPlace(tollPlace);
    setTimeout(() => setFlashPlace(null), 260);
  };

  const handleReset = () => {
    setBlocks({ ...initialBlocks });
    setTollPaid(false);
  };

  // For Trade Down: find nearest non-zero donor left of tollPlace when more blocks are needed
  let donorIdx = -1;
  const tollIdxInPlaces = tollPlace ? places.indexOf(tollPlace) : -1;
  const needMoreForToll =
    direction === 'down' &&
    !tollPaid &&
    tollPlace !== undefined &&
    tollAmount !== undefined &&
    blocks[tollPlace] < tollAmount;

  if (needMoreForToll) {
    for (let i = tollIdxInPlaces - 1; i >= 0; i--) {
      if (blocks[places[i]] > 0) {
        donorIdx = i;
        break;
      }
    }
  }

  const displayBlocks = showSolution ? targetBlocks : blocks;

  const colsClass =
    places.length === 5
      ? 'grid-cols-2 sm:grid-cols-5'
      : places.length === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-3';

  return (
    <div className="space-y-4 w-full">
      {/* Purpose Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        {direction === 'up' ? (
          <div className="space-y-1">
            <div className="text-xs font-semibold text-amber-700">
              Messy Treasure Chest · Pack &amp; Name
            </div>
            {showSolution ? (
              <div className="font-math text-xl sm:text-2xl font-bold text-emerald-700">
                Packed Number = {formatNum(expectedAnswer)}
              </div>
            ) : isPacked ? (
              <div className="text-sm sm:text-base font-bold text-emerald-700 flex items-center gap-1.5">
                <Check className="w-4 h-4 shrink-0" />
                <span>Every tray is packed! Now type the number on the keypad.</span>
              </div>
            ) : (
              <div className="text-sm sm:text-base font-semibold text-slate-800">
                Tap <strong className="text-amber-700">Trade 10 → 1</strong> on any tray with 10+ blocks to pack the pile!
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            <div className="text-xs font-semibold text-purple-700">
              Castle Bridge Toll · Borrow to Pay
            </div>
            <div className="font-math text-xl sm:text-2xl font-bold text-slate-900">
              {formatNum(totalValue)} − {formatNum(tollTotalValue || 0)} ={' '}
              <span className={showSolution ? 'text-emerald-700' : 'text-amber-600'}>
                {showSolution ? formatNum(expectedAnswer) : '?'}
              </span>
            </div>
            {!showSolution && (
              <div className="text-xs sm:text-sm font-medium text-slate-600">
                {tollPaid ? (
                  <span className="text-emerald-700 font-bold">
                    Toll paid! Count the leftover blocks and type the answer.
                  </span>
                ) : needMoreForToll && tollPlace ? (
                  <span>
                    Need <strong>{tollAmount} {PLACE_META[tollPlace].label}</strong> (you have {blocks[tollPlace]}). Tap{' '}
                    <strong className="text-purple-700">Break 1 → 10</strong> on the glowing tray!
                  </span>
                ) : tollPlace ? (
                  <span className="text-emerald-700 font-bold">
                    You have enough! Tap Pay {tollAmount} {PLACE_META[tollPlace].label} below.
                  </span>
                ) : null}
              </div>
            )}
          </div>
        )}

        {!showSolution && (
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[11px] font-semibold text-slate-500">Blocks Equal</div>
              <div className="font-math text-base font-bold text-slate-800">
                {formatNum(blocksToNumber(blocks))}
              </div>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        )}
      </div>

      {/* Block Columns */}
      <div className={`grid ${colsClass} gap-2.5 w-full`}>
        {places.map((place, idx) => {
          const meta = PLACE_META[place];
          const count = displayBlocks[place];
          const orderIdx = PLACE_ORDER.indexOf(place);
          const isFlashing = flashPlace === place;

          const canTradeUp =
            !showSolution && direction === 'up' && count >= 10 && orderIdx > 0;

          const isTollCol = direction === 'down' && place === tollPlace;
          const canPayToll =
            !showSolution &&
            isTollCol &&
            !tollPaid &&
            tollAmount !== undefined &&
            count >= tollAmount;
          const isDonor = !showSolution && direction === 'down' && idx === donorIdx;
          const isHighlighted = canTradeUp || canPayToll || isDonor;

          return (
            <div
              key={place}
              className={`flex flex-col rounded-2xl border-2 transition-all ${meta.borderClass} ${
                meta.bgClass
              } ${isHighlighted ? 'ring-2 ring-amber-400' : ''} ${
                isFlashing ? 'animate-trade-flash' : ''
              } overflow-hidden`}
            >
              <div className="px-2.5 py-2 border-b border-black/5 bg-white/75 flex items-center justify-between gap-1">
                <div className="min-w-0">
                  <div className={`text-xs font-bold truncate ${meta.textClass}`}>
                    {meta.label}
                  </div>
                  {!showSolution && isTollCol && !tollPaid && tollAmount !== undefined && (
                    <div className="text-[11px] font-math font-bold text-purple-700">
                      Pay {tollAmount}
                    </div>
                  )}
                </div>
                <span
                  className={`font-math text-base font-bold px-2 py-0.5 rounded-lg bg-white border ${
                    canTradeUp ? 'border-amber-400 text-amber-700' : 'border-black/10 ' + meta.textClass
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
                {showSolution ? (
                  <div className="min-h-[36px] flex items-center justify-center text-[11px] font-semibold text-emerald-700">
                    {count} {count === 1 ? 'block' : 'blocks'}
                  </div>
                ) : canTradeUp ? (
                  <button
                    type="button"
                    onClick={() => handleTradeUp(place)}
                    className="min-h-[44px] w-full px-2 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition-transform"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                    <span>Trade 10 → 1</span>
                  </button>
                ) : isDonor ? (
                  <button
                    type="button"
                    onClick={() => handleBreakDown(place)}
                    className="min-h-[44px] w-full px-2 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition-transform"
                  >
                    <span>Break 1 → 10</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                ) : canPayToll && tollAmount !== undefined ? (
                  <button
                    type="button"
                    onClick={handlePayToll}
                    className="min-h-[44px] w-full px-2 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition-transform"
                  >
                    <Coins className="w-3.5 h-3.5 shrink-0" />
                    <span>Pay {tollAmount}</span>
                  </button>
                ) : (
                  <div className="min-h-[44px] flex items-center justify-center text-[11px] font-medium text-slate-400 text-center">
                    {direction === 'up'
                      ? count <= 9
                        ? 'Packed'
                        : 'Ready'
                      : tollPaid
                      ? `${count} left`
                      : isTollCol
                      ? `Need ${tollAmount}`
                      : 'No action'}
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
