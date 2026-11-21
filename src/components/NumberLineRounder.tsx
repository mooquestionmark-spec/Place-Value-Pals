import React from 'react';
import { Flag } from 'lucide-react';
import { RoundItQuestion } from '../types/game';
import { formatNum } from '../engine/mathEngine';

interface NumberLineRounderProps {
  question: RoundItQuestion;
  selected: number | null;
  onSelect: (val: number) => void;
  disabled?: boolean;
  showSolution?: boolean;
}

export const NumberLineRounder: React.FC<NumberLineRounderProps> = ({
  question,
  selected,
  onSelect,
  disabled = false,
  showSolution = false,
}) => {
  const { target, low, mid, high, roundTo, answer } = question;
  const pct = Math.max(2, Math.min(98, ((target - low) / (high - low)) * 100));

  const renderEndpoint = (val: number, align: 'left' | 'right') => {
    const isChosen = selected === val;
    const isCorrectTarget = showSolution && answer === val;

    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => onSelect(val)}
        className={`min-h-[56px] px-4 sm:px-6 py-3 rounded-2xl border-2 font-math text-xl sm:text-2xl font-bold transition-all active:scale-95 ${
          isCorrectTarget
            ? 'border-emerald-600 bg-emerald-100 text-emerald-900 ring-2 ring-emerald-400'
            : isChosen
            ? 'border-amber-500 bg-amber-100 text-slate-900 ring-2 ring-amber-400'
            : 'border-slate-300 bg-white hover:border-amber-400 hover:bg-amber-50 text-slate-900 shadow-xs'
        } ${align === 'left' ? 'text-left' : 'text-right'}`}
      >
        {formatNum(val)}
      </button>
    );
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs">
      <div className="text-center mb-5">
        <div className="text-sm font-semibold text-slate-600 mb-1">
          Round to the nearest <span className="font-math font-bold text-slate-900">{formatNum(roundTo)}</span>
        </div>
        <div className="font-math text-4xl sm:text-5xl font-bold text-slate-900 tracking-tight">
          {formatNum(target)}
        </div>
      </div>

      {/* Interactive Number Line */}
      <div className="relative pt-12 pb-6 px-4 sm:px-8">
        {/* Target Flag */}
        <div
          className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-200"
          style={{ left: `calc(${pct}% * 0.88 + 6%)` }}
        >
          <div className="px-2.5 py-1 rounded-lg bg-amber-500 text-white font-math text-sm font-bold shadow-sm flex items-center gap-1 whitespace-nowrap">
            <Flag className="w-3.5 h-3.5" />
            <span>{formatNum(target)}</span>
          </div>
          <div className="w-0.5 h-4 bg-amber-500" />
        </div>

        {/* Track */}
        <div className="relative h-3 bg-slate-200 rounded-full">
          {/* Distance fill to closer endpoint when showing solution */}
          {showSolution && (
            <div
              className="absolute top-0 bottom-0 bg-emerald-400 rounded-full transition-all"
              style={
                answer === low
                  ? { left: '0%', width: `${pct}%` }
                  : { left: `${pct}%`, width: `${100 - pct}%` }
              }
            />
          )}

          {/* Tick marks (10 segments) */}
          {Array.from({ length: 11 }).map((_, idx) => {
            const isMid = idx === 5;
            const isEnd = idx === 0 || idx === 10;
            return (
              <div
                key={idx}
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full ${
                  isEnd
                    ? 'w-3.5 h-3.5 bg-slate-700'
                    : isMid
                    ? 'w-1 h-6 bg-amber-600'
                    : 'w-0.5 h-3.5 bg-slate-400'
                }`}
                style={{ left: `${idx * 10}%` }}
              />
            );
          })}
        </div>

        {/* Midpoint Label */}
        <div className="mt-3 text-center">
          <span className="text-xs font-semibold text-amber-700">
            Halfway: <span className="font-math font-bold">{formatNum(mid)}</span>
          </span>
        </div>
      </div>

      {/* Tap Endpoint Buttons */}
      <div className="flex items-center justify-between gap-4 mt-2">
        <div className="flex flex-col items-start gap-1">
          <span className="text-xs font-semibold text-slate-500">Round Down</span>
          {renderEndpoint(low, 'left')}
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-xs font-semibold text-slate-500">Round Up</span>
          {renderEndpoint(high, 'right')}
        </div>
      </div>
    </div>
  );
};
