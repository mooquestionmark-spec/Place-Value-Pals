import { useCallback, useEffect, useRef, useState } from 'react';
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
import {
  EmbeddedLessonRecord,
  buildEmbeddedCompletedRecords,
} from './utils/sproutDeskData';
import {
  EmbeddedHostState,
  SproutDeskBridge,
} from './utils/sproutDeskBridge';
import {
  LessonRoundResult,
  castleStarsForScore,
  decideEventType,
} from './utils/sproutDeskData';
import { markLessonCompleted } from './utils/lessonStore';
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

  // Standalone completion records (localStorage). Not used once embedded.
  const [standaloneCompleted, setStandaloneCompleted] = useState<
    Record<string, LessonCompletionRecord>
  >(() => getCompletedLessons(initialLaunch.studentId));

  // Embedded host state (SproutDesk as source of truth once HOST_INIT lands).
  const [embeddedHostState, setEmbeddedHostState] = useState<EmbeddedHostState | null>(null);
  const [embeddedRecords, setEmbeddedRecords] = useState<Record<string, EmbeddedLessonRecord>>({});
  const [awaitingHostInit, setAwaitingHostInit] = useState<boolean>(
    typeof window !== 'undefined' && window.parent !== window
  );
  const [saveState, setSaveState] = useState<'idle' | 'pending' | 'saved' | 'rejected'>('idle');
  const [syncNotice, setSyncNotice] = useState<string>('');
  const bridgeRef = useRef<SproutDeskBridge | null>(null);
  const pendingEventRef = useRef<string | null>(null);

  const hydrateFromHost = useCallback((state: EmbeddedHostState) => {
    setEmbeddedHostState(state);
    setAwaitingHostInit(false);
    setEmbeddedRecords(
      buildEmbeddedCompletedRecords(state.completedLevels, state.extraState)
    );
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.parent === window) return; // standalone

    const bridge = new SproutDeskBridge({
      onHostInit: hydrateFromHost,
      onStateSync: (state, accepted, eventId, reason) => {
        hydrateFromHost(state);
        if (pendingEventRef.current && eventId !== pendingEventRef.current) return;
        if (accepted) {
          pendingEventRef.current = null;
          setSyncNotice('');
          setSaveState('saved');
        } else {
          pendingEventRef.current = null;
          setSaveState('rejected');
          setSyncNotice(
            reason
              ? `SproutDesk could not save this result: ${reason}`
              : 'SproutDesk could not save this result right now. Try again in a moment.'
          );
        }
      },
    });
    bridgeRef.current = bridge;
    bridge.start();
    return () => bridge.stop();
  }, [hydrateFromHost]);

  const isEmbedded = embeddedHostState !== null;
  const activeStudentId = isEmbedded
    ? embeddedHostState.studentId
    : launchContext.studentId;
  const activeStudentName = isEmbedded
    ? embeddedHostState.studentName
    : launchContext.studentName;

  const completedLessons: Record<string, LessonCompletionRecord> = isEmbedded
    ? embeddedRecords
    : standaloneCompleted;

  const dailyLockActive = isEmbedded ? !embeddedHostState.canUnlockNewLevelToday : false;

  // React to hash changes if SproutDesk navigates with updated hash params
  useEffect(() => {
    const onHashChange = () => {
      if (bridgeRef.current?.isEmbeddedEstablished) return; // host owns state
      const parsed = parseLaunchHash();
      setLaunchContext(parsed);
      setCompletedLessonsSafe(getCompletedLessons(parsed.studentId));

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

  const setCompletedLessonsSafe = (updated: Record<string, LessonCompletionRecord>) => {
    setStandaloneCompleted(updated);
  };

  const [roundScore, setRoundScore] = useState(0);
  const [roundTimeSpent, setRoundTimeSpent] = useState(0);
  const [roundKey, setRoundKey] = useState(0);
  const [muted, setMuted] = useState(false);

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

  const handleRoundResult = useCallback(
    (score: number) => {
      if (!activeLesson) return;
      const castleStars = castleStarsForScore(score);

      if (bridgeRef.current?.isEmbeddedEstablished && embeddedHostState) {
        const result: LessonRoundResult = {
          lessonNumber: activeLesson.lessonNumber,
          score,
          castleStars,
          level: activeLesson.level,
          skill:
            activeLesson.selection === 'mixed'
              ? 'mixed-review'
              : activeLesson.selection,
          stage: activeLesson.stageLabel,
          completedAt: new Date().toISOString(),
        };
        const eventType = decideEventType(
          embeddedHostState.completedLevels,
          activeLesson.lessonNumber
        );
        const event = bridgeRef.current.sendLessonEvent(eventType, result);
        pendingEventRef.current = event ? event.eventId : null;
        setSaveState(event ? 'pending' : 'rejected');
        if (!event) {
          setSyncNotice('SproutDesk could not save this result right now.');
        }
        return;
      }

      // Standalone: keep the existing localStorage behavior untouched.
      const updated = markLessonCompleted(
        launchContext.studentId,
        activeLesson.lessonNumber,
        score
      );
      setStandaloneCompleted(updated);
      setSaveState('saved');
    },
    [activeLesson, embeddedHostState, launchContext.studentId]
  );

  const handleGoHome = () => {
    setScreen('hub');
  };

  const canStartLesson = (lesson: CurriculumLesson): boolean => {
    const completed = Boolean(completedLessons[lesson.key]);
    if (completed) return true; // replays always allowed
    return !dailyLockActive;
  };

  if (awaitingHostInit) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F5F0] text-slate-900">
        <div className="text-center space-y-3 px-6">
          <div className="font-display text-2xl font-bold">Getting your quest ready…</div>
          <p className="text-sm text-slate-600">Talking to SproutDesk.</p>
        </div>
      </div>
    );
  }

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
          {(activeStudentName !== 'Friend' || selectedLevel !== null) && (
            <nav className="hidden sm:flex items-center gap-3 text-sm font-medium text-slate-600">
              {activeStudentName !== 'Friend' && (
                <span className="whitespace-nowrap">
                  Playing as <strong className="text-slate-900">{activeStudentName}</strong>
                </span>
              )}
              {activeStudentName !== 'Friend' && selectedLevel !== null && (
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

          {/* Zone 3: Sound Mute + Back/Close Action */}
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

            {!isEmbedded && (
              <a
                href={SPROUTDESK_URL}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <span>Back to SproutDesk</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {isEmbedded && (
              <button
                type="button"
                onClick={() => {
                  if (bridgeRef.current && embeddedHostState) {
                    // Ask host to close by signaling via hash navigation back; safest is postMessage-free: just go to hub
                    setScreen('hub');
                  }
                }}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <span>Back to SproutDesk</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {screen === 'hub' && (
          <HomeHub
            studentId={activeStudentId}
            studentName={activeStudentName}
            preferredLevel={launchContext.level}
            selectedLevel={selectedLevel}
            completedLessons={completedLessons}
            dailyLockActive={dailyLockActive}
            onSelectLevel={setSelectedLevel}
            onStartLesson={handleStartLesson}
            canStartLesson={canStartLesson}
            dailyLockNotice={
              dailyLockActive
                ? 'You finished today’s new quest! Ask a parent to unlock another one, or replay a favorite lesson. A new lesson unlocks tomorrow.'
                : ''
            }
          />
        )}

        {screen === 'playing' && activeLesson && (
          <RoundView
            key={roundKey}
            level={activeLesson.level}
            selection={activeLesson.selection}
            lessonLabel={`${activeLesson.title} (${activeLesson.stageLabel})`}
            questions={roundQuestions}
            studentName={activeStudentName}
            onFinish={handleFinishRound}
            onExitToActivities={() => setScreen('hub')}
          />
        )}

        {screen === 'results' && activeLesson && (
          <ResultsView
            studentId={activeStudentId}
            studentName={activeStudentName}
            lesson={activeLesson}
            score={roundScore}
            totalQuestions={roundQuestions.length}
            timeSpent={roundTimeSpent}
            sproutDeskUrl={SPROUTDESK_URL}
            isEmbedded={isEmbedded}
            saveState={saveState}
            syncNotice={syncNotice}
            onResult={handleRoundResult}
            onPlayAgain={() => handleStartLesson(activeLesson)}
            onPickActivity={() => setScreen('hub')}
          />
        )}
      </main>
    </div>
  );
}
