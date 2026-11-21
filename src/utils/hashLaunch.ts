import {
  ACTIVITIES,
  CURRICULUM_LESSONS,
  LaunchContext,
  LevelNumber,
  RoundSelection,
} from '../types/game';

function resolveSkillParam(raw: string | null): RoundSelection | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'mixed' || normalized === 'mixed-review') {
    return 'mixed';
  }
  if (normalized in ACTIVITIES) {
    return normalized as RoundSelection;
  }
  const bySkillKey = Object.values(ACTIVITIES).find((a) => a.skillKey === normalized);
  return bySkillKey ? bySkillKey.id : null;
}

/**
 * Reads optional SproutDesk launch parameters from window.location.hash, e.g.:
 *   #level=2&student=abc&name=Sam
 *   #level=2&skill=round-it&student=abc&name=Sam
 *   #lesson=4&student=abc&name=Sam
 */
export function parseLaunchHash(hashString?: string): LaunchContext {
  const raw = (hashString ?? (typeof window !== 'undefined' ? window.location.hash : ''))
    .replace(/^#/, '')
    .trim();

  if (!raw) {
    return {
      level: null,
      skill: null,
      lessonNumber: null,
      studentId: 'demo-student',
      studentName: 'Friend',
      hasHashParams: false,
    };
  }

  const params = new URLSearchParams(raw);
  const rawLevel = params.get('level');
  const parsedLevel = rawLevel ? Number(rawLevel) : NaN;
  let validLevel: LevelNumber | null =
    parsedLevel === 1 || parsedLevel === 2 || parsedLevel === 3 || parsedLevel === 4
      ? parsedLevel
      : null;

  let validSkill = resolveSkillParam(params.get('skill'));
  const rawLesson = params.get('lesson');
  const parsedLesson = rawLesson ? Number(rawLesson) : NaN;
  const matchedLesson =
    Number.isInteger(parsedLesson) && parsedLesson >= 1 && parsedLesson <= CURRICULUM_LESSONS.length
      ? CURRICULUM_LESSONS[parsedLesson - 1]
      : null;

  if (matchedLesson) {
    validLevel = matchedLesson.level;
    validSkill = matchedLesson.selection;
  } else if (validLevel && validSkill) {
    // Match first lesson for that level + skill if no explicit lesson number
    const firstMatch = CURRICULUM_LESSONS.find(
      (l) => l.level === validLevel && l.selection === validSkill
    );
    if (firstMatch) {
      // Keep lessonNumber null unless explicitly requested, or resolve cleanly when starting
    }
  }

  const rawStudent = params.get('student')?.trim();
  const rawName = params.get('name')?.trim();

  return {
    level: validLevel,
    skill: validSkill,
    lessonNumber: matchedLesson ? matchedLesson.lessonNumber : null,
    studentId: rawStudent || 'demo-student',
    studentName: rawName || 'Friend',
    hasHashParams: Boolean(rawLevel || params.get('skill') || rawLesson || rawStudent || rawName),
  };
}
