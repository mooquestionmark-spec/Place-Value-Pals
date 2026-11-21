import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Volume2, VolumeX } from 'lucide-react';
import {
  CURRICULUM_LESSONS,
  CurriculumLesson,
  GameQuestion,
  LaunchContext,
  LevelNumber,
} from './types/game';
import { parseLaunchHash } from './utils/hashLaunch';
import { generateRoundQuestions } from './engine/mathEngine';
import { LessonCompletionRecord, getCompletedLessons } from './utils/lessonStore';
import { soundEngine } from './utils/sound';
import { HomeHub } from './components/HomeHub';
import { RoundView } from './components/RoundView';
import { ResultsView } from './components/ResultsView';

/**
 * Change this single URL variable to point "Back to SproutDesk"
 * to your live SproutDesk homeschool dashboard URL.
 */
export const SPROUTDESK_URL = 'https://sproutdesk.app';

type AppScreen = 'hub' | 'playing' | 'results';

function resolveLaunchLesson(ctx: LaunchContext): CurriculumLesson | null {
  if (ctx.lessonNumber) {
    return CURRICULUM_LESSONS.find((l) => l.lessonNumber === ctx.lessonNumber) || null;
  }
  if (ctx.level && ctx.skill) {
    return (
      CURRICULUM_LESSONS.find(
        (l) => l.level === ctx.level && l.selection === ctx.skill
      ) || null
    );
  }
  return null;
}

export default function App() {
  const [initialLaunch] = useState<LaunchContext>(() => parseLaunchHash());
  const [launchContext, setLaunchContext] = useState<LaunchContext>(initialLaunch);
  const [selectedLevel, setSelectedLevel] = useState<LevelNumber | null>(initialLaunch.level);

  const initialDirectLesson = resolveLaunchLesson(initialLaunch);
  const [screen, setScreen] = useState<AppScreen>(initialDirectLesson ? 'playing' : 'hub');
  const [activeLesson, setActiveLesson] = useState<CurriculumLesson | null>(initialDirectLesson);
  const [roundQuestions, setRoundQuestions] = useState<GameQuestion[]>(() =>
    initialDirectLesson
      ? generateRoundQuestions(
          initialDirectLesson.level,
          initialDirectLesson.selection,
          10,
          initialDirectLesson.dayTier
        )
      : []
  );

  const [completedLessons, setCompletedLessons] = useState<
    Record<string, LessonCompletionRecord>
  >(() => getCompletedLessons(initialLaunch.studentId));
  const [roundScore, setRoundScore] = useState(0);
  const [roundTimeSpent, setRoundTimeSpent] = useState(0);
  const [roundKey, setRoundKey] = useState(0);
  const [muted, setMuted] = useState(false);

  // React to hash changes if SproutDesk navigates with updated hash params
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseLaunchHash();
      setLaunchContext(parsed);
      setCompletedLessons(getCompletedLessons(parsed.studentId));

      const directLesson = resolveLaunchLesson(parsed);
      if (directLesson) {
        const qs = generateRoundQuestions(
          directLesson.level,
          directLesson.selection,
          10,
          directLesson.dayTier
        );
        setSelectedLevel(directLesson.level);
        setActiveLesson(directLesson);
        setRoundQuestions(qs);
        setRoundKey((k) => k + 1);
        setScreen('playing');
      } else if (parsed.level) {
        setSelectedLevel(parsed.level);
        setScreen('hub');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleStartLesson = useCallback((lesson: CurriculumLesson) => {
    const qs = generateRoundQuestions(lesson.level, lesson.selection, 10, lesson.dayTier);
    setSelectedLevel(lesson.level);
    setActiveLesson(lesson);
    setRoundQuestions(qs);
    setRoundKey((k) => k + 1);
    setScreen('playing');
  }, []);

  const handleFinishRound = useCallback((score: number, elapsedSeconds: number) => {
    setRoundScore(score);
    setRoundTimeSpent(elapsedSeconds);
    setScreen('results');
  }, []);

  const handleGoHome = () => {
    setScreen('hub');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={handleGoHome}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 hover:text-amber-700 transition-colors whitespace-nowrap shrink-0"
          >
            Place Value Pals
          </button>

          {/* Zone 2: Quiet Student Context */}
          {(launchContext.studentName !== 'Friend' || selectedLevel !== null) && (
            <nav className="hidden sm:flex items-center gap-3 text-sm font-medium text-slate-600">
              {launchContext.studentName !== 'Friend' && (
                <span className="whitespace-nowrap">
                  Playing as <strong className="text-slate-900">{launchContext.studentName}</strong>
                </span>
              )}
              {launchContext.studentName !== 'Friend' && selectedLevel !== null && (
                <span aria-hidden="true">·</span>
              )}
              {selectedLevel !== null && (
                <button
                  type="button"
                  onClick={() => setScreen('hub')}
                  className="hover:text-slate-900 hover:underline whitespace-nowrap"
                >
                  Level {selectedLevel}
                </button>
              )}
            </nav>
          )}

          {/* Zone 3: Sound Mute + Back to SproutDesk Action */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {muted ? (
                <>
                  <VolumeX className="w-4 h-4 text-slate-500" />
                  <span className="hidden sm:inline">Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-amber-600" />
                  <span className="hidden sm:inline">Sound On</span>
                </>
              )}
            </button>

            <a
              href={SPROUTDESK_URL}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>Back to SproutDesk</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {screen === 'hub' && (
          <HomeHub
            studentId={launchContext.studentId}
            studentName={launchContext.studentName}
            preferredLevel={launchContext.level}
            selectedLevel={selectedLevel}
            completedLessons={completedLessons}
            onSelectLevel={setSelectedLevel}
            onStartLesson={handleStartLesson}
          />
        )}

        {screen === 'playing' && activeLesson && (
          <RoundView
            key={roundKey}
            level={activeLesson.level}
            selection={activeLesson.selection}
            lessonLabel={`${activeLesson.title} (${activeLesson.stageLabel})`}
            questions={roundQuestions}
            studentName={launchContext.studentName}
            onFinish={handleFinishRound}
            onExitToActivities={() => setScreen('hub')}
          />
        )}

        {screen === 'results' && activeLesson && (
          <ResultsView
            studentId={launchContext.studentId}
            studentName={launchContext.studentName}
            lesson={activeLesson}
            score={roundScore}
            totalQuestions={roundQuestions.length}
            timeSpent={roundTimeSpent}
            sproutDeskUrl={SPROUTDESK_URL}
            onLessonCompleted={setCompletedLessons}
            onPlayAgain={() => handleStartLesson(activeLesson)}
            onPickActivity={() => setScreen('hub')}
          />
        )}
      </main>
    </div>
  );
}
