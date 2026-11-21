import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle } from 'lucide-react';
import {
  ACTIVITIES,
  BlockCounts,
  GameQuestion,
  LevelNumber,
  PLACE_META,
  PlaceKey,
  RoundSelection,
} from '../types/game';
import {
  blocksToNumber,
  emptyBlocks,
  formatExpanded,
  formatNum,
  getQuestionHint,
  numberToBlocks,
} from '../engine/mathEngine';
import { soundEngine } from '../utils/sound';
import { MascotMood, SirPipMascot } from './SirPipMascot';
import { PlaceValueColumns } from './PlaceValueColumns';
import { NumberKeypad } from './NumberKeypad';
import { NumberLineRounder } from './NumberLineRounder';
import { AddItBoard } from './AddItBoard';
import { SubtractItBoard } from './SubtractItBoard';
import { TradeUpDownBoard } from './TradeUpDownBoard';
import { BaseTenBlock } from './BaseTenBlock';

interface RoundViewProps {
  level: LevelNumber;
  selection: RoundSelection;
  lessonLabel?: string;
  questions: GameQuestion[];
  studentName: string;
  onFinish: (score: number, elapsedSeconds: number) => void;
  onExitToActivities: () => void;
}

type QuestionPhase = 'answering' | 'retry' | 'correct' | 'solution';

export const RoundView: React.FC<RoundViewProps> = ({
  level,
  selection,
  lessonLabel,
  questions,
  studentName,
  onFinish,
  onExitToActivities,
}) => {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [attempt, setAttempt] = useState<1 | 2>(1);
  const [phase, setPhase] = useState<QuestionPhase>('answering');
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [mascotMsg, setMascotMsg] = useState('');
  const [resultsLog, setResultsLog] = useState<Array<'correct' | 'missed' | null>>(
    () => Array(questions.length).fill(null)
  );
  const [startTime] = useState(() => Date.now());

  // Per-question interactive state
  const [buildBlocks, setBuildBlocks] = useState<BlockCounts>(emptyBlocks);
  const [typedNumber, setTypedNumber] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [selectedCompare, setSelectedCompare] = useState<'<' | '=' | '>' | null>(null);
  const [selectedRound, setSelectedRound] = useState<number | null>(null);
  const [tradeReady, setTradeReady] = useState(false);
  const [addNeedsRegroup, setAddNeedsRegroup] = useState(false);
  const [subStepsComplete, setSubStepsComplete] = useState(false);

  const q = questions[index];

  const getDefaultPrompt = useCallback(
    (question: GameQuestion): string => {
      if (question.level === 1) {
        switch (question.type) {
          case 'build-it':
            return `Build ${formatNum(question.target)} with blocks!`;
          case 'read-blocks':
            return `Count the blocks. Type the number!`;
          case 'expanded-form':
            return `Which sum equals ${formatNum(question.target)}?`;
          case 'compare':
            return `Pick <, =, or > for ${formatNum(question.left)} and ${formatNum(question.right)}.`;
          case 'round-it':
            return `Round ${formatNum(question.target)} to the nearest ${formatNum(question.roundTo)}.`;
          case 'trade-up-down':
            return question.goalText;
          case 'add-it':
            return `Add ${formatNum(question.a)} + ${formatNum(question.b)}.`;
          case 'subtract-it':
            return `Subtract ${formatNum(question.a)} − ${formatNum(question.b)}.`;
        }
      }

      switch (question.type) {
        case 'build-it':
          return `Build ${formatNum(question.target)} using the place-value trays, ${studentName}.`;
        case 'read-blocks':
          return `Count each place-value tray carefully and enter the number.`;
        case 'expanded-form':
          return `Match ${formatNum(question.target)} to its expanded form.`;
        case 'compare':
          return `Compare ${formatNum(question.left)} and ${formatNum(question.right)} using <, =, or >.`;
        case 'round-it':
          return `Use the number line to round ${formatNum(question.target)} to the nearest ${formatNum(question.roundTo)}.`;
        case 'trade-up-down':
          return question.goalText;
        case 'add-it':
          return `Add ${formatNum(question.a)} + ${formatNum(question.b)}. Trade 10 blocks left whenever a tray fills up.`;
        case 'subtract-it':
          return question.level === 4
            ? `Subtract ${formatNum(question.a)} − ${formatNum(question.b)}. Borrow from the left (even across zeros) when a tray needs more.`
            : `Subtract ${formatNum(question.a)} − ${formatNum(question.b)}. Borrow 1 → 10 from the left whenever a tray needs more.`;
      }
    },
    [studentName]
  );

  // Reset per-question controls when question index changes
  useEffect(() => {
    if (!q) return;
    setAttempt(1);
    setPhase('answering');
    setMascotMood('idle');
    setMascotMsg(getDefaultPrompt(q));
    setBuildBlocks(emptyBlocks());
    setTypedNumber('');
    setSelectedChoice(null);
    setSelectedCompare(null);
    setSelectedRound(null);
    setTradeReady(false);
    setAddNeedsRegroup(false);
    setSubStepsComplete(false);
  }, [index, q, getDefaultPrompt]);

  if (!q) return null;

  const isLocked = phase === 'correct' || phase === 'solution';

  const markCorrect = () => {
    soundEngine.playCorrect();
    setPhase('correct');
    setMascotMood('correct');
    setMascotMsg(`Awesome job, ${studentName}! That is spot on!`);
    setScore((s) => s + 1);
    setResultsLog((prev) => {
      const next = [...prev];
      next[index] = 'correct';
      return next;
    });
  };

  const markWrong = (retryMessage: string, solutionMessage: string) => {
    if (attempt === 1) {
      soundEngine.playRetry();
      setAttempt(2);
      setPhase('retry');
      setMascotMood('retry');
      setMascotMsg(retryMessage);
    } else {
      soundEngine.playRetry();
      setPhase('solution');
      setMascotMood('solution');
      setMascotMsg(solutionMessage);
      setResultsLog((prev) => {
        const next = [...prev];
        next[index] = 'missed';
        return next;
      });
    }
  };

  const handleHint = () => {
    soundEngine.playHint();
    setMascotMood('hint');
    const blocksForHint = q.type === 'build-it' ? buildBlocks : undefined;
    setMascotMsg(getQuestionHint(q, blocksForHint));
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      const elapsedSeconds = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      onFinish(score, elapsedSeconds);
    } else {
      setIndex((i) => i + 1);
    }
  };

  // Interactive handlers for Build It
  const handleAddBlock = (place: PlaceKey) => {
    if (isLocked) return;
    soundEngine.playBlockAdd(place);
    setBuildBlocks((prev) => ({
      ...prev,
      [place]: Math.min(9, prev[place] + 1),
    }));
  };

  const handleRemoveBlock = (place: PlaceKey) => {
    if (isLocked) return;
    soundEngine.playBlockRemove();
    setBuildBlocks((prev) => ({
      ...prev,
      [place]: Math.max(0, prev[place] - 1),
    }));
  };

  const handleCheckAnswer = () => {
    if (isLocked) return;

    switch (q.type) {
      case 'build-it': {
        const builtValue = blocksToNumber(buildBlocks);
        if (builtValue === q.target) {
          markCorrect();
        } else {
          const diffHint =
            builtValue < q.target
              ? `Your blocks equal ${formatNum(builtValue)}, which is too small for ${formatNum(q.target)}. Try adding more!`
              : `Your blocks equal ${formatNum(builtValue)}, which is more than ${formatNum(q.target)}. Try taking some away!`;
          markWrong(
            diffHint,
            `Here is how the blocks make ${formatNum(q.target)}: ${formatExpanded(q.target)}.`
          );
        }
        break;
      }

      case 'read-blocks': {
        if (!typedNumber) return;
        const val = Number(typedNumber);
        if (val === q.target) {
          markCorrect();
        } else {
          markWrong(
            `You typed ${formatNum(val)}. Count each colored tray again—check for any empty 0 trays!`,
            `The blocks show ${formatNum(q.target)} (${formatExpanded(q.target)}).`
          );
        }
        break;
      }

      case 'expanded-form': {
        if (!selectedChoice) return;
        if (selectedChoice === q.correctExpanded) {
          markCorrect();
        } else {
          markWrong(
            `Not quite! Check the place value of each digit in ${formatNum(q.target)} and try one more time.`,
            `${formatNum(q.target)} stretches out to ${q.correctExpanded}.`
          );
        }
        break;
      }

      case 'compare': {
        if (!selectedCompare) return;
        if (selectedCompare === q.answer) {
          markCorrect();
        } else {
          markWrong(
            `Compare the biggest place value on the left first! Remember > means greater than and < means less than.`,
            `${formatNum(q.left)} ${q.answer} ${formatNum(q.right)} is true!`
          );
        }
        break;
      }

      case 'round-it': {
        if (selectedRound === null) return;
        if (selectedRound === q.answer) {
          markCorrect();
        } else {
          markWrong(
            `Check the halfway mark (${formatNum(q.mid)}) on the number line. Is ${formatNum(q.target)} closer to ${formatNum(q.low)} or ${formatNum(q.high)}?`,
            `${formatNum(q.target)} rounds to ${formatNum(q.answer)} because it is ${
              q.target >= q.mid ? 'at or past' : 'before'
            } halfway (${formatNum(q.mid)}).`
          );
        }
        break;
      }

      case 'trade-up-down': {
        if (!tradeReady) {
          soundEngine.playHint();
          setMascotMood('hint');
          setMascotMsg(
            q.direction === 'up'
              ? `First tap "Trade 10 → 1" on every tray with 10 or more blocks!`
              : `First break a bigger block and tap "Pay ${q.tollAmount}" on the toll tray!`
          );
          return;
        }
        if (!typedNumber) return;
        const val = Number(typedNumber);
        if (val === q.expectedAnswer) {
          markCorrect();
        } else {
          const retryText =
            q.direction === 'up'
              ? `Count each packed tray from left to right and type the number again!`
              : `Count the blocks left after paying ${formatNum(q.tollTotalValue || 0)} and try again!`;
          const solText =
            q.direction === 'up'
              ? `After packing, the messy treasure equals ${formatNum(q.expectedAnswer)}.`
              : `${formatNum(q.totalValue)} − ${formatNum(q.tollTotalValue || 0)} = ${formatNum(q.expectedAnswer)}.`;
          markWrong(retryText, solText);
        }
        break;
      }

      case 'add-it': {
        if (addNeedsRegroup) {
          soundEngine.playHint();
          setMascotMood('hint');
          setMascotMsg(`First tap "Trade 10 → 1" on every tray with 10 or more blocks!`);
          return;
        }
        if (!typedNumber) return;
        const val = Number(typedNumber);
        if (val === q.answer) {
          markCorrect();
        } else {
          markWrong(
            `Check the regrouped blocks in each tray and count the total again!`,
            `${formatNum(q.a)} + ${formatNum(q.b)} = ${formatNum(q.answer)}.`
          );
        }
        break;
      }

      case 'subtract-it': {
        if (!subStepsComplete) {
          soundEngine.playHint();
          setMascotMood('hint');
          setMascotMsg(`Finish borrowing and taking away blocks from right to left first!`);
          return;
        }
        if (!typedNumber) return;
        const val = Number(typedNumber);
        if (val === q.answer) {
          markCorrect();
        } else {
          markWrong(
            `Count the blocks left in each tray from left to right and try again!`,
            `${formatNum(q.a)} − ${formatNum(q.b)} = ${formatNum(q.answer)}.`
          );
        }
        break;
      }
    }
  };

  const canSubmit = (() => {
    if (isLocked) return false;
    switch (q.type) {
      case 'build-it':
        return true;
      case 'trade-up-down':
        return tradeReady && typedNumber.length > 0;
      case 'read-blocks':
        return typedNumber.length > 0;
      case 'expanded-form':
        return selectedChoice !== null;
      case 'compare':
        return selectedCompare !== null;
      case 'round-it':
        return selectedRound !== null;
      case 'add-it':
        return !addNeedsRegroup && typedNumber.length > 0;
      case 'subtract-it':
        return subStepsComplete && typedNumber.length > 0;
    }
  })();

  const activityTitle =
    lessonLabel ??
    (selection === 'mixed'
      ? `Level ${level} · Mixed Review`
      : `Level ${level} · ${ACTIVITIES[q.type].title}`);

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 space-y-5">
      {/* Round Progress Header */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitToActivities}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs sm:text-sm font-semibold text-slate-700 transition-colors"
          >
            ← Lessons
          </button>
          <div>
            <div className="text-xs font-semibold text-slate-500">{activityTitle}</div>
            <div className="font-display text-base sm:text-lg font-bold text-slate-900">
              Question {index + 1} of {questions.length}
            </div>
          </div>
        </div>

        {/* Visual 10-pip Progress Bar */}
        <div className="flex items-center gap-1.5 flex-1 max-w-xs min-w-[160px]" aria-label="Round progress">
          {questions.map((_, idx) => {
            const status = resultsLog[idx];
            const isCurrent = idx === index;
            return (
              <div
                key={idx}
                className={`h-3 flex-1 rounded-full transition-colors ${
                  status === 'correct'
                    ? 'bg-emerald-500'
                    : status === 'missed'
                    ? 'bg-amber-400'
                    : isCurrent
                    ? 'bg-blue-600 ring-2 ring-blue-200'
                    : 'bg-slate-200'
                }`}
              />
            );
          })}
        </div>

        <div className="font-math text-sm font-bold text-slate-700">
          Score: <span className="text-emerald-700">{score}</span>/{questions.length}
        </div>
      </div>

      {/* Sir Pip Mascot + Speech Bubble */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex-1">
          <SirPipMascot message={mascotMsg} mood={mascotMood} />
        </div>
        <button
          type="button"
          onClick={handleHint}
          disabled={isLocked}
          className="min-h-[48px] px-4 py-2.5 rounded-2xl border-2 border-amber-300 bg-amber-50 hover:bg-amber-100 active:scale-95 text-amber-900 font-semibold text-sm flex items-center justify-center gap-2 shrink-0 transition-transform disabled:opacity-45"
        >
          <HelpCircle className="w-5 h-5 text-amber-600" />
          <span>Hint</span>
        </button>
      </div>

      {/* Main Interactive Stage */}
      <div className="bg-stone-100/70 rounded-3xl border border-stone-200 p-4 sm:p-6 space-y-5">
        {/* BUILD IT */}
        {q.type === 'build-it' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-slate-600 mb-0.5">Build This Number</div>
                <div className="font-math text-4xl sm:text-5xl font-bold text-slate-900">
                  {formatNum(q.target)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold text-slate-600 mb-0.5">Your Total</div>
                <div
                  className={`font-math text-4xl sm:text-5xl font-bold ${
                    blocksToNumber(buildBlocks) === q.target ? 'text-emerald-600' : 'text-blue-700'
                  }`}
                >
                  {formatNum(blocksToNumber(buildBlocks))}
                </div>
              </div>
            </div>

            <PlaceValueColumns
              places={q.places}
              blocks={phase === 'solution' ? numberToBlocks(q.target) : buildBlocks}
              mode={phase === 'solution' ? 'readonly' : 'build'}
              onAdd={handleAddBlock}
              onRemove={handleRemoveBlock}
            />
          </div>
        )}

        {/* READ THE BLOCKS */}
        {q.type === 'read-blocks' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8">
              <PlaceValueColumns places={q.places} blocks={q.blocks} mode="readonly" />
              {phase === 'solution' && (
                <div className="mt-3 rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-center font-math text-xl font-bold text-blue-900">
                  Answer: {formatNum(q.target)}
                </div>
              )}
            </div>
            <div className="lg:col-span-4">
              <NumberKeypad
                value={typedNumber}
                onChange={setTypedNumber}
                onSubmit={handleCheckAnswer}
                disabled={isLocked}
              />
            </div>
          </div>
        )}

        {/* EXPANDED FORM */}
        {q.type === 'expanded-form' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center">
              <div className="text-sm font-semibold text-slate-600 mb-1">Match This Number</div>
              <div className="font-math text-4xl sm:text-5xl font-bold text-slate-900">
                {formatNum(q.target)}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {q.choices.map((choice) => {
                const isChosen = selectedChoice === choice;
                const isRight = phase === 'solution' && choice === q.correctExpanded;
                return (
                  <button
                    key={choice}
                    type="button"
                    disabled={isLocked}
                    onClick={() => {
                      soundEngine.playBlockAdd('tens');
                      setSelectedChoice(choice);
                    }}
                    className={`min-h-[64px] px-5 py-4 rounded-2xl border-2 font-math text-lg sm:text-xl font-bold transition-all active:scale-98 ${
                      isRight
                        ? 'border-emerald-600 bg-emerald-100 text-emerald-900 ring-2 ring-emerald-400'
                        : isChosen
                        ? 'border-amber-500 bg-amber-100 text-slate-900 ring-2 ring-amber-400'
                        : 'border-slate-200 bg-white hover:border-amber-400 hover:bg-amber-50 text-slate-800 shadow-xs'
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>

            {phase === 'solution' && (
              <PlaceValueColumns
                places={q.places}
                blocks={numberToBlocks(q.target)}
                mode="readonly"
                compact
              />
            )}
          </div>
        )}

        {/* COMPARE */}
        {q.type === 'compare' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
              {/* Left Number Card */}
              <div className="md:col-span-4 bg-white rounded-2xl border-2 border-slate-200 p-4 text-center space-y-3">
                <div className="font-math text-4xl sm:text-5xl font-bold text-slate-900">
                  {formatNum(q.left)}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-slate-100">
                  {q.places.map((p) => {
                    const cnt = numberToBlocks(q.left)[p];
                    if (cnt === 0) return null;
                    return (
                      <div key={p} className="flex items-center gap-0.5 bg-slate-50 px-1.5 py-1 rounded-lg border border-slate-200">
                        <BaseTenBlock place={p} size="sm" />
                        <span className={`font-math text-xs font-bold ${PLACE_META[p].textClass}`}>
                          ×{cnt}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Operator Buttons */}
              <div className="md:col-span-3 flex items-center justify-center gap-2.5">
                {(['<', '=', '>'] as const).map((op) => {
                  const isChosen = selectedCompare === op;
                  const isRight = phase === 'solution' && q.answer === op;
                  return (
                    <button
                      key={op}
                      type="button"
                      disabled={isLocked}
                      onClick={() => {
                        soundEngine.playBlockAdd('hundreds');
                        setSelectedCompare(op);
                      }}
                      className={`w-16 h-16 rounded-2xl border-2 font-math text-3xl font-bold transition-all active:scale-95 ${
                        isRight
                          ? 'border-emerald-600 bg-emerald-100 text-emerald-900 ring-2 ring-emerald-400'
                          : isChosen
                          ? 'border-amber-500 bg-amber-100 text-slate-900 ring-2 ring-amber-400'
                          : 'border-slate-300 bg-white hover:border-amber-400 hover:bg-amber-50 text-slate-900 shadow-xs'
                      }`}
                    >
                      {op}
                    </button>
                  );
                })}
              </div>

              {/* Right Number Card */}
              <div className="md:col-span-4 bg-white rounded-2xl border-2 border-slate-200 p-4 text-center space-y-3">
                <div className="font-math text-3xl sm:text-4xl font-bold text-slate-900">
                  {formatNum(q.right)}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-slate-100">
                  {q.places.map((p) => {
                    const cnt = numberToBlocks(q.right)[p];
                    if (cnt === 0) return null;
                    return (
                      <div key={p} className="flex items-center gap-0.5 bg-slate-50 px-1.5 py-1 rounded-lg border border-slate-200">
                        <BaseTenBlock place={p} size="sm" />
                        <span className={`font-math text-xs font-bold ${PLACE_META[p].textClass}`}>
                          ×{cnt}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ROUND IT */}
        {q.type === 'round-it' && (
          <NumberLineRounder
            question={q}
            selected={selectedRound}
            onSelect={(val) => {
              soundEngine.playBlockAdd('tens');
              setSelectedRound(val);
            }}
            disabled={isLocked}
            showSolution={phase === 'solution' || phase === 'correct'}
          />
        )}

        {/* TRADE UP / TRADE DOWN */}
        {q.type === 'trade-up-down' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8">
              <TradeUpDownBoard
                question={q}
                onReadyToAnswerChange={setTradeReady}
                showSolution={phase === 'solution'}
              />
            </div>
            <div className="lg:col-span-4">
              <NumberKeypad
                value={typedNumber}
                onChange={setTypedNumber}
                onSubmit={handleCheckAnswer}
                disabled={isLocked || !tradeReady}
              />
            </div>
          </div>
        )}

        {/* ADD IT */}
        {q.type === 'add-it' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8">
              <AddItBoard
                question={q}
                onRegroupStatusChange={setAddNeedsRegroup}
                showSolution={phase === 'solution'}
              />
            </div>
            <div className="lg:col-span-4">
              <NumberKeypad
                value={typedNumber}
                onChange={setTypedNumber}
                onSubmit={handleCheckAnswer}
                disabled={isLocked || addNeedsRegroup}
              />
            </div>
          </div>
        )}

        {/* SUBTRACT IT */}
        {q.type === 'subtract-it' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8">
              <SubtractItBoard
                question={q}
                onStepsCompleteChange={setSubStepsComplete}
                showSolution={phase === 'solution'}
              />
            </div>
            <div className="lg:col-span-4">
              <NumberKeypad
                value={typedNumber}
                onChange={setTypedNumber}
                onSubmit={handleCheckAnswer}
                disabled={isLocked || !subStepsComplete}
              />
            </div>
          </div>
        )}

        {/* Action Footer */}
        <div className="flex items-center justify-end pt-2">
          {!isLocked ? (
            <button
              type="button"
              onClick={handleCheckAnswer}
              disabled={!canSubmit}
              className="min-h-[54px] px-7 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-display text-lg font-bold flex items-center gap-2 shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Check Answer</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[54px] px-7 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-display text-lg font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <span>
                {index + 1 >= questions.length
                  ? 'See My Stars!'
                  : phase === 'solution'
                  ? 'Got It — Next Question'
                  : 'Next Question'}
              </span>
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
