import React, { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Home, RotateCcw, Star } from 'lucide-react';
import { ACTIVITIES, CurriculumLesson, LEVELS } from '../types/game';
import { saveProgress } from '../progress.js';
import { LessonCompletionRecord, markLessonCompleted } from '../utils/lessonStore';
import { soundEngine } from '../utils/sound';
import { SirPipBadge } from './SirPipMascot';

interface ResultsViewProps {
  studentId: string;
  studentName: string;
  lesson: CurriculumLesson;
  score: number;
  totalQuestions: number;
  timeSpent: number;
  sproutDeskUrl: string;
  onLessonCompleted: (updated: Record<string, LessonCompletionRecord>) => void;
  onPlayAgain: () => void;
  onPickActivity: () => void;
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  studentId,
  studentName,
  lesson,
  score,
  totalQuestions,
  timeSpent,
  sproutDeskUrl,
  onLessonCompleted,
  onPlayAgain,
  onPickActivity,
}) => {
  const stars = score >= 9 ? 3 : score >= 6 ? 2 : 1;
  const skillKey =
    lesson.selection === 'mixed' ? 'mixed-review' : ACTIVITIES[lesson.selection].skillKey;

  const [saveMessage, setSaveMessage] = useState<string>('');
  const savedOnceRef = useRef(false);

  useEffect(() => {
    if (savedOnceRef.current) return;
    savedOnceRef.current = true;

    soundEngine.playFanfare(stars);

    const updated = markLessonCompleted(studentId, lesson.lessonNumber, score);
    onLessonCompleted(updated);

    const res = saveProgress({
      studentId,
      game: 'place-value-pals',
      skill: skillKey,
      score,
      level: lesson.level,
      timeSpent,
      date: new Date().toISOString(),
    });
    if (res && res.message) {
      setSaveMessage(res.message);
    }
  }, [studentId, skillKey, lesson.lessonNumber, lesson.level, score, timeSpent, stars, onLessonCompleted]);

  const headline =
    stars === 3
      ? `Lesson ${lesson.lessonNumber} Complete, ${studentName}!`
      : stars === 2
      ? `Great Quest Today, ${studentName}!`
      : `Nice Effort Today, ${studentName}!`;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 text-center shadow-[0_3px_0_0_rgba(15,23,42,0.05)] space-y-6">
        <div className="flex justify-center">
          <SirPipBadge size="lg" />
        </div>

        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-500">
            {LEVELS[lesson.level].title} · {LEVELS[lesson.level].castleZone} · {lesson.shortTitle} ({lesson.stageLabel})
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            {headline}
          </h2>
          <p className="text-sm text-slate-600">
            You finished today’s 10-question lesson!
          </p>
        </div>

        {/* 1-3 Stars */}
        <div
          className="flex items-center justify-center gap-3 py-2"
          aria-label={`${stars} out of 3 stars`}
        >
          {[1, 2, 3].map((idx) => {
            const earned = idx <= stars;
            return (
              <Star
                key={idx}
                className={`w-12 h-12 sm:w-14 sm:h-14 transition-transform ${
                  earned
                    ? 'text-amber-400 fill-amber-400 drop-shadow-xs scale-105'
                    : 'text-slate-200 fill-slate-100'
                }`}
              />
            );
          })}
        </div>

        {/* Score Summary */}
        <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-500">Final Score</div>
            <div className="font-math text-3xl font-bold text-slate-900 mt-1">
              {score} / {totalQuestions}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-500">Stars Earned</div>
            <div className="font-math text-3xl font-bold text-amber-600 mt-1 flex items-center justify-center gap-1">
              <Award className="w-6 h-6" />
              <span>{stars}</span>
            </div>
          </div>
        </div>

        {/* Phase 1 Demo Progress Saved Confirmation */}
        {saveMessage && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveMessage}</span>
          </div>
        )}

        {/* Primary CTA: Back to SproutDesk + Quiet Secondary Actions */}
        <div className="space-y-3 pt-2">
          <a
            href={sproutDeskUrl}
            className="min-h-[56px] w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-display text-lg font-bold inline-flex items-center justify-center gap-2.5 shadow-sm transition-transform"
          >
            <Home className="w-5 h-5" />
            <span>Lesson Complete · Back to SproutDesk</span>
          </a>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm inline-flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>

            <button
              type="button"
              onClick={onPickActivity}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors"
            >
              More Quests
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
