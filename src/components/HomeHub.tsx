import React from 'react';
import { ArrowLeft, CheckCircle2, Compass, Lock, Play, Shuffle, Star } from 'lucide-react';
import {
  ACTIVITIES,
  CURRICULUM_LESSONS,
  CurriculumLesson,
  LEVELS,
  LevelNumber,
  PLACE_META,
  PLACE_ORDER,
} from '../types/game';
import { LessonCompletionRecord, getTodaysQuest } from '../utils/lessonStore';
import { BaseTenBlock } from './BaseTenBlock';

interface HomeHubProps {
  studentId: string;
  studentName: string;
  preferredLevel: LevelNumber | null;
  selectedLevel: LevelNumber | null;
  completedLessons: Record<string, LessonCompletionRecord>;
  dailyLockActive: boolean;
  dailyLockNotice: string;
  onSelectLevel: (level: LevelNumber | null) => void;
  onStartLesson: (lesson: CurriculumLesson) => void;
  canStartLesson: (lesson: CurriculumLesson) => boolean;
  /** Embedded mode: host-supplied records replace the localStorage lookup. */
  completedOverride?: Record<string, LessonCompletionRecord>;
}

const LEVEL_PASTEL_THEME: Record<
  LevelNumber,
  { unlockedCard: string; accentText: string }
> = {
  1: {
    unlockedCard: 'bg-emerald-50/45 border-emerald-200/90 hover:border-emerald-400',
    accentText: 'text-emerald-700',
  },
  2: {
    unlockedCard: 'bg-sky-50/45 border-sky-200/90 hover:border-sky-400',
    accentText: 'text-sky-700',
  },
  3: {
    unlockedCard: 'bg-amber-50/45 border-amber-200/90 hover:border-amber-400',
    accentText: 'text-amber-700',
  },
  4: {
    unlockedCard: 'bg-purple-50/45 border-purple-200/90 hover:border-purple-400',
    accentText: 'text-purple-700',
  },
};

export const HomeHub: React.FC<HomeHubProps> = ({
  studentId,
  studentName,
  preferredLevel,
  selectedLevel,
  completedLessons,
  dailyLockActive,
  dailyLockNotice,
  onSelectLevel,
  onStartLesson,
  canStartLesson,
  completedOverride,
}) => {
  const levelList: LevelNumber[] = [1, 2, 3, 4];
  const todaysQuest = getTodaysQuest(studentId, preferredLevel, completedOverride);
  const totalLessons = CURRICULUM_LESSONS.length;
  const completedEntries = Object.values(completedLessons);
  const totalCompletedCount = completedEntries.length;
  const totalStars = completedEntries.reduce((sum, rec) => sum + (rec.stars || 0), 0);

  const activeRingLevel: LevelNumber = selectedLevel ?? todaysQuest.level;
  const activeLevelLessons = CURRICULUM_LESSONS.filter((l) => l.level === activeRingLevel);
  const doneInActiveLevel = activeLevelLessons.filter((l) =>
    Boolean(completedLessons[l.key])
  ).length;
  const remainingInActiveLevel = activeLevelLessons.length - doneInActiveLevel;
  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const levelProgressRatio =
    activeLevelLessons.length > 0 ? doneInActiveLevel / activeLevelLessons.length : 0;
  const ringOffset = ringCircumference * (1 - levelProgressRatio);

  const isLessonUnlocked = (lesson: CurriculumLesson): boolean =>
    lesson.lessonNumber <= todaysQuest.lessonNumber || Boolean(completedLessons[lesson.key]);

  const isLessonClickable = (lesson: CurriculumLesson): boolean =>
    canStartLesson ? canStartLesson(lesson) : isLessonUnlocked(lesson);

  const selectedLevelLessons = selectedLevel
    ? CURRICULUM_LESSONS.filter((l) => l.level === selectedLevel)
    : [];
  const selectedMixedLessons = selectedLevelLessons.filter((l) => l.selection === 'mixed');

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      {dailyLockActive && (
        <div
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800"
        >
          {dailyLockNotice ||
            'You finished today’s new quest! A new lesson unlocks tomorrow — replays are always open.'}
        </div>
      )}
      {/* Merged Hero + Today's Quest Start Card with Progress Ring */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-0 items-stretch bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-[0_3px_0_0_rgba(15,23,42,0.05)]">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-amber-700">
            <Compass className="w-4 h-4 shrink-0" />
            <span>Today’s Quest</span>
            <span aria-hidden="true">·</span>
            <span>
              Lesson {todaysQuest.lessonNumber} of {totalLessons}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {LEVELS[todaysQuest.level].title} · {todaysQuest.stageLabel}
            </span>
          </div>

          <div className="space-y-1">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
              Hi, {studentName}!
            </h1>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-700">
              {todaysQuest.title}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onStartLesson(todaysQuest)}
              className="min-h-[54px] px-7 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 active:scale-95 text-slate-950 font-display font-bold text-lg inline-flex items-center gap-2 shadow-[0_3px_0_0_rgba(180,83,9,0.25)] transition-all whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              <span>Start Lesson {todaysQuest.lessonNumber}</span>
            </button>

            {selectedLevel && (
              <button
                type="button"
                onClick={() => onSelectLevel(null)}
                className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-sm font-semibold text-slate-700 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>All Levels</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Zone: Pastel Paper-Cut Progress Ring & Quest Summary */}
        <div className="lg:col-span-5 bg-[#F4F8F4] border-t lg:border-t-0 lg:border-l border-slate-200/80 p-6 sm:p-7 flex flex-col justify-center gap-4">
          <div className="flex items-center gap-5">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  fill="#FFFFFF"
                  stroke="#D1FAE5"
                  strokeWidth="10"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-math text-lg font-bold text-slate-900 leading-none">
                  {doneInActiveLevel}/{activeLevelLessons.length}
                </span>
                <span className="text-[11px] font-semibold text-slate-500 mt-1">
                  Level {activeRingLevel}
                </span>
              </div>
            </div>

            <div className="space-y-1 min-w-0">
              <div className="text-xs font-semibold text-emerald-800">
                {LEVELS[activeRingLevel].castleZone}
              </div>
              <div className="font-display text-lg font-bold text-slate-900 leading-snug">
                {doneInActiveLevel === 0
                  ? 'Ready for Lesson 1'
                  : remainingInActiveLevel === 0
                  ? `Level ${activeRingLevel} Complete`
                  : `${remainingInActiveLevel} lessons to go`}
              </div>
              <p className="text-xs text-slate-600 leading-snug">
                {doneInActiveLevel === 0
                  ? 'Finish today’s 10 questions to fill your ring.'
                  : remainingInActiveLevel === 0
                  ? 'Great work! Replay any skill or move ahead.'
                  : activeRingLevel < 4
                  ? `Complete Level ${activeRingLevel} to unlock Level ${activeRingLevel + 1}.`
                  : 'Keep practicing to master the castle vault.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-emerald-200/70">
            <div className="bg-white/90 rounded-2xl px-3.5 py-2.5">
              <div className="text-[11px] font-semibold text-slate-500">All Quests</div>
              <div className="font-math text-base font-bold text-slate-900 mt-0.5">
                {totalCompletedCount} / {totalLessons}
              </div>
            </div>
            <div className="bg-white/90 rounded-2xl px-3.5 py-2.5">
              <div className="text-[11px] font-semibold text-slate-500">Stars Earned</div>
              <div className="font-math text-base font-bold text-amber-600 mt-0.5 flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500 shrink-0" />
                <span>{totalStars}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Level Picker OR Grouped Lesson Path */}
      {selectedLevel === null ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Castle Levels
            </h2>
            <span className="text-sm font-medium text-slate-500 font-math">
              {totalCompletedCount} of {totalLessons} done
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {levelList.map((lvl) => {
              const meta = LEVELS[lvl];
              const levelLessons = CURRICULUM_LESSONS.filter((l) => l.level === lvl);
              const doneInLevel = levelLessons.filter((l) => Boolean(completedLessons[l.key])).length;
              const firstNum = levelLessons[0]?.lessonNumber ?? 1;
              const lastNum = levelLessons[levelLessons.length - 1]?.lessonNumber ?? 1;
              const levelUnlocked = levelLessons.some(isLessonUnlocked) || preferredLevel === lvl;
              const theme = LEVEL_PASTEL_THEME[lvl];

              return (
                <button
                  key={lvl}
                  type="button"
                  disabled={!levelUnlocked}
                  aria-disabled={!levelUnlocked}
                  onClick={() => levelUnlocked && onSelectLevel(lvl)}
                  className={`text-left rounded-2xl border p-5 transition-all flex flex-col justify-between gap-4 ${
                    levelUnlocked
                      ? `${theme.unlockedCard} shadow-[0_3px_0_0_rgba(15,23,42,0.05)] hover:-translate-y-0.5 active:scale-99`
                      : 'bg-slate-50/90 border-slate-200 opacity-85 cursor-not-allowed'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                      <span>
                        {meta.title} · {meta.focusLabel}
                      </span>
                      <span className="font-math text-slate-500">
                        {firstNum}–{lastNum}
                      </span>
                    </div>
                    <h3
                      className={`font-display text-xl sm:text-2xl font-bold ${
                        levelUnlocked ? 'text-slate-900' : 'text-slate-500'
                      }`}
                    >
                      {meta.castleZone}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200/60">
                    <div className={`flex items-center gap-2 ${levelUnlocked ? '' : 'opacity-60'}`}>
                      {meta.places.map((p) => (
                        <BaseTenBlock key={p} place={p} size="sm" />
                      ))}
                    </div>
                    {levelUnlocked ? (
                      <span
                        className={`text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap ${theme.accentText}`}
                      >
                        <span>
                          {doneInLevel > 0
                            ? `${doneInLevel}/${levelLessons.length}`
                            : `${levelLessons.length} lessons`}
                        </span>
                        <Play className="w-4 h-4 fill-current" />
                      </span>
                    ) : (
                      <span className="text-xs sm:text-sm font-semibold text-slate-500 inline-flex items-center gap-1.5 whitespace-nowrap">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>Unlocks at Lesson {firstNum}</span>
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {LEVELS[selectedLevel].castleZone} · {LEVELS[selectedLevel].title}
            </h2>
            <span className="text-sm font-medium text-slate-500">
              {LEVELS[selectedLevel].focusLabel}
            </span>
          </div>

          {/* 3-Day Skill Rows */}
          <div className="space-y-3">
            {LEVELS[selectedLevel].activities.map((actId) => {
              const act = ACTIVITIES[actId];
              const skillLessons = selectedLevelLessons.filter((l) => l.selection === actId);

              return (
                <div
                  key={actId}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {act.title}
                    </h3>
                    <span className="text-xs font-medium text-slate-500">{act.shortDesc}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {skillLessons.map((lesson) => {
                      const done = completedLessons[lesson.key];
                      const isTodays = todaysQuest.lessonNumber === lesson.lessonNumber;
                      const unlocked = isLessonUnlocked(lesson);
                      const clickable = isLessonClickable(lesson);

                      return (
                        <button
                          key={lesson.lessonNumber}
                          type="button"
                          disabled={!clickable}
                          aria-disabled={!clickable}
                          onClick={() => clickable && onStartLesson(lesson)}
                          className={`min-h-[52px] text-left rounded-xl border px-3.5 py-2 transition-all flex items-center justify-between gap-2 ${
                            !unlocked
                              ? 'border-slate-200 bg-slate-100/80 text-slate-400 cursor-not-allowed'
                              : !clickable
                              ? 'border-amber-200 bg-amber-50/60 text-amber-700 cursor-not-allowed'
                              : isTodays
                              ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-200 active:scale-98'
                              : done
                              ? 'border-emerald-200 bg-emerald-50/50 hover:border-emerald-400 active:scale-98'
                              : 'border-slate-200 bg-slate-50/70 hover:border-amber-400 hover:bg-white active:scale-98'
                          }`}
                        >
                          <div className="min-w-0">
                            <div
                              className={`text-sm font-bold truncate ${
                                unlocked ? 'text-slate-900' : 'text-slate-500'
                              }`}
                            >
                              Lesson {lesson.lessonNumber} · {act.title}
                            </div>
                            <div className="text-xs font-medium text-slate-500">
                              {lesson.stageLabel}
                              {!unlocked
                                ? ' · Locked'
                                : !clickable
                                ? ' · New quest tomorrow'
                                : isTodays
                                ? ' · Up Next'
                                : ''}
                            </div>
                          </div>

                          {!unlocked ? (
                            <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                          ) : done ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{done.stars}★</span>
                            </span>
                          ) : (
                            <Play className="w-4 h-4 text-amber-600 fill-amber-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* 10-Day Mixed Review Finale */}
            <div className="bg-amber-50/60 rounded-2xl border border-amber-200 p-4 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-1.5">
                  <Shuffle className="w-4 h-4 text-amber-700" />
                  <span>Mixed Review</span>
                </h3>
                <span className="text-xs font-medium text-amber-900">10 varied rounds</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {selectedMixedLessons.map((lesson) => {
                  const done = completedLessons[lesson.key];
                  const isTodays = todaysQuest.lessonNumber === lesson.lessonNumber;
                  const unlocked = isLessonUnlocked(lesson);
                  const clickable = isLessonClickable(lesson);

                  return (
                    <button
                      key={lesson.lessonNumber}
                      type="button"
                      disabled={!clickable}
                      aria-disabled={!clickable}
                      onClick={() => clickable && onStartLesson(lesson)}
                      className={`min-h-[52px] text-left rounded-xl border px-3 py-2 transition-all flex flex-col justify-between gap-1 ${
                        !unlocked
                          ? 'border-amber-200/70 bg-white/60 text-slate-400 cursor-not-allowed'
                          : !clickable
                          ? 'border-amber-200/70 bg-white/60 text-slate-400 cursor-not-allowed'
                          : isTodays
                          ? 'border-amber-500 bg-white ring-2 ring-amber-300 active:scale-98'
                          : done
                          ? 'border-emerald-300 bg-white hover:border-emerald-500 active:scale-98'
                          : 'border-amber-200 bg-white hover:border-amber-400 active:scale-98'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-xs font-bold ${
                            unlocked ? 'text-slate-900' : 'text-slate-500'
                          }`}
                        >
                          Lesson {lesson.lessonNumber}
                        </span>
                        {!unlocked ? (
                          <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                        ) : done ? (
                          <span className="text-[11px] font-bold text-emerald-700">
                            {done.stars}★
                          </span>
                        ) : (
                          <Play className="w-3 h-3 text-amber-600 fill-amber-600 shrink-0" />
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">
                        {!unlocked
                          ? 'Locked'
                          : !clickable
                          ? 'New quest tomorrow'
                          : isTodays
                          ? 'Up Next'
                          : lesson.stageLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Compact Place Value Block Guide */}
      <section className="bg-white rounded-2xl border border-slate-200 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-500">Block Guide</span>
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            {[...PLACE_ORDER].reverse().map((place) => {
              const meta = PLACE_META[place];
              return (
                <div key={place} className="flex items-center gap-2">
                  <BaseTenBlock place={place} size="sm" />
                  <div className="leading-tight">
                    <span className={`text-xs font-bold ${meta.textClass}`}>
                      {meta.shortLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
