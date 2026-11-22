import { getLessonKey } from '../types/game';

export const PROTOCOL_ID = 'sproutdesk-game-v1';
export const GAME_ID = 'place_value_pals';
export const TOTAL_LESSONS = 112;
export const FIRST_HALF_END = 56;

export type HostEventType = 'LEVEL_COMPLETED' | 'REPLAY_COMPLETED';

const HOST_ID_PATTERN = /^lesson_(\d+)$/;
const GAME_KEY_PATTERN = /^lesson:(\d+)$/;

export function numberToHostId(lessonNumber: number): string | null {
  if (!Number.isInteger(lessonNumber)) return null;
  if (lessonNumber < 1 || lessonNumber > TOTAL_LESSONS) return null;
  return `lesson_${lessonNumber}`;
}

export function gameKeyToHostId(key: string): string | null {
  const m = GAME_KEY_PATTERN.exec(key);
  if (!m) return null;
  return numberToHostId(Number(m[1]));
}

export function hostIdToNumber(hostId: unknown): number | null {
  if (typeof hostId !== 'string') return null;
  const m = HOST_ID_PATTERN.exec(hostId);
  if (!m) return null;
  const n = Number(m[1]);
  if (n < 1 || n > TOTAL_LESSONS) return null;
  return n;
}

export function hostIdToGameKey(hostId: string): string | null {
  const n = hostIdToNumber(hostId);
  return n === null ? null : getLessonKey(n);
}

export function castleStarsForScore(score: number): number {
  if (score >= 9) return 3;
  if (score >= 6) return 2;
  return 1;
}

export interface LessonRoundResult {
  lessonNumber: number;
  score: number;
  castleStars: number;
  level: number;
  skill: string;
  stage: string;
  completedAt: string;
}

export const EXTRA_STATE_KEYS = [
  'stars_1_56',
  'stars_57_112',
  'scores_1_56',
  'scores_57_112',
  'lastLessonNum',
  'lastLevel',
  'lastSkill',
  'lastStage',
  'lastScore',
  'lastCastleStars',
  'lastCompletedAt',
] as const;

export type ExtraStateValue = string | number;
export type ExtraStateMap = Record<string, ExtraStateValue>;

const STAR_CHARS = '0123';
const SCORE_CHARS = '-0123456789A';

function readCharString(value: unknown, fill: string, allowed: string): string {
  let out = '';
  const raw = typeof value === 'string' ? value : '';
  for (let i = 0; i < FIRST_HALF_END; i += 1) {
    const ch = raw.charAt(i);
    out += ch && allowed.includes(ch) ? ch : fill;
  }
  return out;
}

function blankExtraState(): ExtraStateMap {
  return {
    stars_1_56: '0'.repeat(FIRST_HALF_END),
    stars_57_112: '0'.repeat(FIRST_HALF_END),
    scores_1_56: '-'.repeat(FIRST_HALF_END),
    scores_57_112: '-'.repeat(FIRST_HALF_END),
    lastLessonNum: 0,
    lastLevel: 0,
    lastSkill: '',
    lastStage: '',
    lastScore: 0,
    lastCastleStars: 0,
    lastCompletedAt: '',
  };
}

function encodeStarChar(stars: number): string {
  const clamped = Math.min(3, Math.max(0, Math.round(stars)));
  return String(clamped);
}

function decodeStarChar(ch: string): number {
  return STAR_CHARS.includes(ch) ? Number(ch) : 0;
}

function encodeScoreChar(score: number): string {
  if (!Number.isFinite(score)) return '-';
  const clamped = Math.min(10, Math.max(0, Math.round(score)));
  return clamped === 10 ? 'A' : String(clamped);
}

function decodeScoreChar(ch: string): number | null {
  if (ch === 'A') return 10;
  if (ch >= '0' && ch <= '9') return Number(ch);
  return null;
}

function clampLastText(value: string): string {
  return typeof value === 'string' ? value.slice(0, 60) : '';
}

/**
 * Merges a round result into the authoritative extraState, keeping the best
 * castle stars and best score per lesson. Returns exactly the 11 supported
 * keys with only string/number values.
 */
export function mergeExtraState(
  existing: Record<string, unknown> | null | undefined,
  result: LessonRoundResult
): ExtraStateMap {
  const prevStarsA = readCharString(existing?.['stars_1_56'], '0', STAR_CHARS);
  const prevStarsB = readCharString(existing?.['stars_57_112'], '0', STAR_CHARS);
  const prevScoresA = readCharString(existing?.['scores_1_56'], '-', SCORE_CHARS);
  const prevScoresB = readCharString(existing?.['scores_57_112'], '-', SCORE_CHARS);

  const out: ExtraStateMap = {
    ...blankExtraState(),
    stars_1_56: prevStarsA,
    stars_57_112: prevStarsB,
    scores_1_56: prevScoresA,
    scores_57_112: prevScoresB,
  };

  const n = result.lessonNumber;
  if (!Number.isInteger(n) || n < 1 || n > TOTAL_LESSONS) return out;

  const firstHalf = n <= FIRST_HALF_END;
  const idx = firstHalf ? n - 1 : n - FIRST_HALF_END - 1;
  const starsKey = firstHalf ? 'stars_1_56' : 'stars_57_112';
  const scoresKey = firstHalf ? 'scores_1_56' : 'scores_57_112';

  const prevStars = decodeStarChar(String(out[starsKey]).charAt(idx));
  const nextStars = Math.min(3, Math.max(1, Math.round(result.castleStars)));
  const mergedStars = encodeStarChar(Math.max(prevStars, nextStars));
  out[starsKey] =
    String(out[starsKey]).slice(0, idx) + mergedStars + String(out[starsKey]).slice(idx + 1);

  const prevScore = decodeScoreChar(String(out[scoresKey]).charAt(idx));
  const nextScore = Math.min(10, Math.max(0, Math.round(result.score)));
  const mergedScore =
    prevScore === null ? nextScore : Math.max(prevScore, nextScore);
  const mergedScoreChar = encodeScoreChar(mergedScore);
  out[scoresKey] =
    String(out[scoresKey]).slice(0, idx) + mergedScoreChar + String(out[scoresKey]).slice(idx + 1);

  out.lastLessonNum = n;
  out.lastLevel = Math.min(4, Math.max(1, Math.round(result.level)));
  out.lastSkill = clampLastText(result.skill);
  out.lastStage = clampLastText(result.stage);
  out.lastScore = nextScore;
  out.lastCastleStars = Math.min(3, Math.max(1, Math.round(result.castleStars)));
  out.lastCompletedAt =
    typeof result.completedAt === 'string' ? result.completedAt : '';

  return out;
}

export interface DecodedLastResult {
  lessonNum: number | null;
  level: number | null;
  skill: string | null;
  stage: string | null;
  score: number | null;
  castleStars: number | null;
  completedAt: string | null;
}

export interface DecodedHostExtra {
  bestStars: Record<string, number>;
  bestScores: Record<string, number>;
  last: DecodedLastResult;
}

export function decodeExtraState(
  raw: Record<string, unknown> | null | undefined
): DecodedHostExtra {
  const starsA = readCharString(raw?.['stars_1_56'], '0', STAR_CHARS);
  const starsB = readCharString(raw?.['stars_57_112'], '0', STAR_CHARS);
  const scoresA = readCharString(raw?.['scores_1_56'], '-', SCORE_CHARS);
  const scoresB = readCharString(raw?.['scores_57_112'], '-', SCORE_CHARS);

  const bestStars: Record<string, number> = {};
  const bestScores: Record<string, number> = {};

  for (let n = 1; n <= TOTAL_LESSONS; n += 1) {
    const firstHalf = n <= FIRST_HALF_END;
    const idx = firstHalf ? n - 1 : n - FIRST_HALF_END - 1;
    const stars = decodeStarChar((firstHalf ? starsA : starsB).charAt(idx));
    const score = decodeScoreChar((firstHalf ? scoresA : scoresB).charAt(idx));
    const key = getLessonKey(n);
    if (stars > 0) bestStars[key] = stars;
    if (score !== null) bestScores[key] = score;
  }

  const rawLast = raw?.['lastLessonNum'];
  const lastLessonNum =
    typeof rawLast === 'number' && Number.isInteger(rawLast) && rawLast >= 1 && rawLast <= TOTAL_LESSONS
      ? rawLast
      : null;

  const last: DecodedLastResult = {
    lessonNum: lastLessonNum,
    level: typeof raw?.['lastLevel'] === 'number' ? raw['lastLevel'] : null,
    skill: typeof raw?.['lastSkill'] === 'string' ? raw['lastSkill'] : null,
    stage: typeof raw?.['lastStage'] === 'string' ? raw['lastStage'] : null,
    score: typeof raw?.['lastScore'] === 'number' ? raw['lastScore'] : null,
    castleStars:
      typeof raw?.['lastCastleStars'] === 'number' ? raw['lastCastleStars'] : null,
    completedAt:
      typeof raw?.['lastCompletedAt'] === 'string' ? raw['lastCompletedAt'] : null,
  };

  return { bestStars, bestScores, last };
}

export interface EmbeddedLessonRecord {
  stars: number;
  score: number;
  completedAt: string;
}

export function buildEmbeddedCompletedRecords(
  completedLevels: unknown,
  extraState: Record<string, unknown> | null | undefined
): Record<string, EmbeddedLessonRecord> {
  const decoded = decodeExtraState(extraState);
  const ids = Array.isArray(completedLevels) ? completedLevels : [];
  const records: Record<string, EmbeddedLessonRecord> = {};

  for (const id of ids) {
    const n = hostIdToNumber(id);
    if (n === null) continue;
    const key = getLessonKey(n);
    const completedAt =
      decoded.last.lessonNum === n ? decoded.last.completedAt || '' : '';
    records[key] = {
      stars: decoded.bestStars[key] || 1,
      score: decoded.bestScores[key] ?? 0,
      completedAt,
    };
  }

  return records;
}

export function decideEventType(
  completedLevels: unknown,
  lessonNumber: number
): HostEventType {
  const ids = Array.isArray(completedLevels) ? completedLevels : [];
  for (const id of ids) {
    if (hostIdToNumber(id) === lessonNumber) return 'REPLAY_COMPLETED';
  }
  return 'LEVEL_COMPLETED';
}

export function isLessonStartable(opts: {
  unlocked: boolean;
  completed: boolean;
  dailyLockActive: boolean;
}): boolean {
  if (!opts.unlocked) return false;
  if (opts.completed) return true;
  return !opts.dailyLockActive;
}
