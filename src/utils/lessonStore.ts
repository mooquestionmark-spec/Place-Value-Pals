import {
  CURRICULUM_LESSONS,
  CurriculumLesson,
  LevelNumber,
  getLessonKey,
} from '../types/game';

export interface LessonCompletionRecord {
  stars: number;
  score: number;
  completedAt: string;
}

const STORAGE_PREFIX = 'pvp_lessons_v2_';

function storageKey(studentId: string): string {
  const safeId = (studentId || 'demo-student').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${STORAGE_PREFIX}${safeId}`;
}

export function getCompletedLessons(
  studentId: string
): Record<string, LessonCompletionRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(storageKey(studentId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function markLessonCompleted(
  studentId: string,
  lessonNumber: number,
  score: number
): Record<string, LessonCompletionRecord> {
  const stars = score >= 9 ? 3 : score >= 6 ? 2 : 1;
  const key = getLessonKey(lessonNumber);
  const current = getCompletedLessons(studentId);
  const prev = current[key];

  const updated: Record<string, LessonCompletionRecord> = {
    ...current,
    [key]: {
      stars: prev ? Math.max(prev.stars, stars) : stars,
      score: prev ? Math.max(prev.score, score) : score,
      completedAt: new Date().toISOString(),
    },
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey(studentId), JSON.stringify(updated));
    } catch {
      // Ignore storage quota issues safely
    }
  }
  return updated;
}

/**
 * Picks the student's next uncompleted lesson in the 112-lesson sequence.
 * If preferredLevel is set (e.g., #level=2 from SproutDesk) and has remaining lessons,
 * picks the next uncompleted lesson in that level first.
 * Pass completedOverride to skip the localStorage read (embedded host state).
 */
export function getTodaysQuest(
  studentId: string,
  preferredLevel: LevelNumber | null = null,
  completedOverride?: Record<string, LessonCompletionRecord>
): CurriculumLesson {
  const completed = completedOverride ?? getCompletedLessons(studentId);

  if (preferredLevel) {
    const inLevel = CURRICULUM_LESSONS.find(
      (l) => l.level === preferredLevel && !completed[l.key]
    );
    if (inLevel) return inLevel;
    const firstInLevel = CURRICULUM_LESSONS.find((l) => l.level === preferredLevel);
    if (firstInLevel) return firstInLevel;
  }

  const nextOverall = CURRICULUM_LESSONS.find((l) => !completed[l.key]);
  return nextOverall || CURRICULUM_LESSONS[0];
}
