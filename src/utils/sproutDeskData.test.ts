// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  FIRST_HALF_END,
  TOTAL_LESSONS,
  buildEmbeddedCompletedRecords,
  castleStarsForScore,
  decideEventType,
  gameKeyToHostId,
  hostIdToGameKey,
  hostIdToNumber,
  isLessonStartable,
  mergeExtraState,
  numberToHostId,
  decodeExtraState,
} from './sproutDeskData';

const BLANK_EXTRA = {
  stars_1_56: '0'.repeat(56),
  stars_57_112: '0'.repeat(56),
  scores_1_56: '-'.repeat(56),
  scores_57_112: '-'.repeat(56),
};

describe('lesson ID mapping (all 112 lessons, reversible)', () => {
  it('maps every lesson number to lesson_N and back', () => {
    for (let n = 1; n <= TOTAL_LESSONS; n += 1) {
      const hostId = numberToHostId(n);
      expect(hostId).toBe(`lesson_${n}`);
      expect(hostIdToNumber(hostId)).toBe(n);
      expect(hostIdToGameKey(hostId!)).toBe(`lesson:${n}`);
      expect(gameKeyToHostId(`lesson:${n}`)).toBe(`lesson_${n}`);
    }
  });

  it('never produces IDs containing colons', () => {
    for (let n = 1; n <= TOTAL_LESSONS; n += 1) {
      expect(numberToHostId(n)).not.toContain(':');
    }
  });

  it('rejects invalid lesson numbers', () => {
    expect(numberToHostId(0)).toBeNull();
    expect(numberToHostId(113)).toBeNull();
    expect(numberToHostId(-1)).toBeNull();
    expect(numberToHostId(1.5)).toBeNull();
    expect(numberToHostId(NaN)).toBeNull();
  });

  it('rejects invalid host IDs and game keys', () => {
    expect(hostIdToNumber('lesson:12')).toBeNull();
    expect(hostIdToNumber('lesson_0')).toBeNull();
    expect(hostIdToNumber('lesson_113')).toBeNull();
    expect(hostIdToNumber('lesson_abc')).toBeNull();
    expect(hostIdToNumber('')).toBeNull();
    expect(gameKeyToHostId('lesson_12')).toBeNull();
    expect(gameKeyToHostId('lesson:0')).toBeNull();
    expect(gameKeyToHostId('lesson:113')).toBeNull();
    expect(gameKeyToHostId('levels:12')).toBeNull();
  });
});

describe('castle stars', () => {
  it('maps scores to 1-3 stars', () => {
    expect(castleStarsForScore(0)).toBe(1);
    expect(castleStarsForScore(5)).toBe(1);
    expect(castleStarsForScore(6)).toBe(2);
    expect(castleStarsForScore(8)).toBe(2);
    expect(castleStarsForScore(9)).toBe(3);
    expect(castleStarsForScore(10)).toBe(3);
  });
});

describe('new lesson vs replay decision', () => {
  it('sends LEVEL_COMPLETED only for lessons SproutDesk has not recorded', () => {
    const completed = ['lesson_1', 'lesson_2', 'lesson_57'];
    expect(decideEventType(completed, 3)).toBe('LEVEL_COMPLETED');
    expect(decideEventType(completed, 112)).toBe('LEVEL_COMPLETED');
  });

  it('sends REPLAY_COMPLETED for lessons SproutDesk has recorded', () => {
    const completed = ['lesson_1', 'lesson_57', 'lesson_112'];
    expect(decideEventType(completed, 1)).toBe('REPLAY_COMPLETED');
    expect(decideEventType(completed, 57)).toBe('REPLAY_COMPLETED');
    expect(decideEventType(completed, 112)).toBe('REPLAY_COMPLETED');
  });

  it('never sends REPLAY_COMPLETED when progress is empty', () => {
    for (let n = 1; n <= TOTAL_LESSONS; n += 1) {
      expect(decideEventType([], n)).toBe('LEVEL_COMPLETED');
    }
  });
});

describe('extraState encoding (11 keys)', () => {
  it('produces exactly the 11 supported keys', () => {
    const merged = mergeExtraState(null, {
      lessonNumber: 1,
      score: 8,
      castleStars: 2,
      level: 1,
      skill: 'build-it',
      stage: 'Warm-Up',
      completedAt: '2026-11-22T00:00:00.000Z',
    });
    expect(Object.keys(merged).sort()).toEqual(
      [
        'lastCastleStars',
        'lastCompletedAt',
        'lastLevel',
        'lastLessonNum',
        'lastScore',
        'lastSkill',
        'lastStage',
        'scores_1_56',
        'scores_57_112',
        'stars_1_56',
        'stars_57_112',
      ].sort()
    );
  });

  it('encodes star and score strings at exactly 56 characters each', () => {
    const merged = mergeExtraState(null, {
      lessonNumber: 56,
      score: 10,
      castleStars: 3,
      level: 1,
      skill: 'build-it',
      stage: 'Warm-Up',
      completedAt: '2026-11-22T00:00:00.000Z',
    });
    expect(merged.stars_1_56).toHaveLength(56);
    expect(merged.scores_1_56).toHaveLength(56);
    expect(String(merged.stars_1_56).charAt(55)).toBe('3');
    expect(String(merged.scores_1_56).charAt(55)).toBe('A');
    expect(merged.stars_57_112).toBe('0'.repeat(56));
  });

  it('encodes score 10 as A and second-half lessons in the 57_112 strings', () => {
    const merged = mergeExtraState(null, {
      lessonNumber: 57,
      score: 10,
      castleStars: 3,
      level: 2,
      skill: 'rounding',
      stage: 'Practice',
      completedAt: '2026-11-22T00:00:00.000Z',
    });
    expect(String(merged.scores_57_112).charAt(0)).toBe('A');
    expect(String(merged.stars_57_112).charAt(0)).toBe('3');
    expect(merged.scores_1_56).toBe('-'.repeat(56));
  });

  it('preserves best stars and best scores across replays', () => {
    const first = mergeExtraState(null, {
      lessonNumber: 12,
      score: 10,
      castleStars: 3,
      level: 1,
      skill: 'build-it',
      stage: 'Warm-Up',
      completedAt: '2026-11-22T00:00:00.000Z',
    });
    const second = mergeExtraState(first, {
      lessonNumber: 12,
      score: 3,
      castleStars: 1,
      level: 1,
      skill: 'build-it',
      stage: 'Warm-Up',
      completedAt: '2026-11-22T01:00:00.000Z',
    });

    const decoded = decodeExtraState(second);
    expect(decoded.bestStars['lesson:12']).toBe(3);
    expect(decoded.bestScores['lesson:12']).toBe(10);
  });

  it('raises a lower earlier result when a replay does better', () => {
    const first = mergeExtraState(null, {
      lessonNumber: 90,
      score: 2,
      castleStars: 1,
      level: 3,
      skill: 'regrouping',
      stage: 'Practice',
      completedAt: '2026-11-22T00:00:00.000Z',
    });
    const second = mergeExtraState(first, {
      lessonNumber: 90,
      score: 9,
      castleStars: 3,
      level: 3,
      skill: 'regrouping',
      stage: 'Practice',
      completedAt: '2026-11-22T01:00:00.000Z',
    });

    const decoded = decodeExtraState(second);
    expect(decoded.bestStars['lesson:90']).toBe(3);
    expect(decoded.bestScores['lesson:90']).toBe(9);
  });

  it('merges with authoritative extraState so earlier lessons survive', () => {
    const lesson1 = mergeExtraState(null, {
      lessonNumber: 1,
      score: 7,
      castleStars: 2,
      level: 1,
      skill: 'build-it',
      stage: 'Warm-Up',
      completedAt: '2026-11-22T00:00:00.000Z',
    });
    const lesson2 = mergeExtraState(lesson1, {
      lessonNumber: 2,
      score: 9,
      castleStars: 3,
      level: 1,
      skill: 'build-it',
      stage: 'Practice',
      completedAt: '2026-11-22T01:00:00.000Z',
    });

    const decoded = decodeExtraState(lesson2);
    expect(decoded.bestStars['lesson:1']).toBe(2);
    expect(decoded.bestScores['lesson:1']).toBe(7);
    expect(decoded.bestStars['lesson:2']).toBe(3);
    expect(decoded.bestScores['lesson:2']).toBe(9);
  });

  it('stores last* fields with documented types and limits', () => {
    const merged = mergeExtraState(null, {
      lessonNumber: 112,
      score: 6,
      castleStars: 2,
      level: 4,
      skill: 'mixed-review',
      stage: 'Review 10 of 10',
      completedAt: '2026-11-22T00:00:00.000Z',
    });
    expect(merged.lastLessonNum).toBe(112);
    expect(merged.lastLevel).toBe(4);
    expect(typeof merged.lastSkill).toBe('string');
    expect((merged.lastSkill as string).length).toBeLessThanOrEqual(60);
    expect((merged.lastStage as string).length).toBeLessThanOrEqual(60);
    expect(merged.lastScore).toBe(6);
    expect(merged.lastCastleStars).toBe(2);
    expect(merged.lastCompletedAt).toBe('2026-11-22T00:00:00.000Z');
  });

  it('returns a valid blank 11-key state for invalid lesson numbers', () => {
    const merged = mergeExtraState(null, {
      lessonNumber: 999,
      score: 5,
      castleStars: 1,
      level: 1,
      skill: 'x',
      stage: 'y',
      completedAt: '2026-11-22T00:00:00.000Z',
    });
    expect(Object.keys(merged)).toHaveLength(11);
    expect(merged.stars_1_56).toBe('0'.repeat(56));
    expect(merged.scores_1_56).toBe('-'.repeat(56));
  });
});

describe('embedded hydration from HOST_INIT', () => {
  it('builds completion records only from completedLevels IDs', () => {
    const extraState = mergeExtraState(null, {
      lessonNumber: 3,
      score: 8,
      castleStars: 2,
      level: 1,
      skill: 'build-it',
      stage: 'Warm-Up',
      completedAt: '2026-11-22T00:00:00.000Z',
    });
    const records = buildEmbeddedCompletedRecords(['lesson_1', 'lesson_3', 'lesson_bogus'], extraState);
    expect(Object.keys(records).sort()).toEqual(['lesson:1', 'lesson:3']);
    expect(records['lesson:3'].stars).toBe(2);
    expect(records['lesson:3'].score).toBe(8);
  });

  it('treats blank extraState as all-uncompleted', () => {
    const records = buildEmbeddedCompletedRecords(['lesson_5'], BLANK_EXTRA);
    expect(records['lesson:5'].stars).toBe(1);
    expect(records['lesson:5'].score).toBe(0);
  });
});

describe('daily pacing gate', () => {
  it('allows completed replays even when the daily lock is active', () => {
    expect(
      isLessonStartable({ unlocked: true, completed: true, dailyLockActive: true })
    ).toBe(true);
  });

  it('blocks new lessons when the daily lock is active', () => {
    expect(
      isLessonStartable({ unlocked: true, completed: false, dailyLockActive: true })
    ).toBe(false);
  });

  it('allows new lessons when unlocked for today', () => {
    expect(
      isLessonStartable({ unlocked: true, completed: false, dailyLockActive: false })
    ).toBe(true);
  });

  it('never allows locked lessons', () => {
    expect(
      isLessonStartable({ unlocked: false, completed: false, dailyLockActive: false })
    ).toBe(false);
  });
});

describe('half-boundary sanity', () => {
  it('splits 112 lessons into two 56-char strings', () => {
    expect(FIRST_HALF_END).toBe(56);
    const merged = mergeExtraState(null, {
      lessonNumber: 56,
      score: 0,
      castleStars: 1,
      level: 1,
      skill: 'compare',
      stage: 'Mastery',
      completedAt: '2026-11-22T00:00:00.000Z',
    });
    const next = mergeExtraState(merged, {
      lessonNumber: 57,
      score: 0,
      castleStars: 1,
      level: 2,
      skill: 'compare',
      stage: 'Warm-Up',
      completedAt: '2026-11-22T01:00:00.000Z',
    });
    expect(String(next.stars_1_56).charAt(55)).toBe('1');
    expect(String(next.stars_57_112).charAt(0)).toBe('1');
  });
});

// Standalone localStorage behavior must remain unchanged (lessonStore).
describe('standalone localStorage compatibility', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lessonStore markLessonCompleted persists per-student records', async () => {
    const store = await import('./lessonStore');
    const updated = store.markLessonCompleted('student-a', 4, 9);
    expect(updated['lesson:4'].stars).toBe(3);
    expect(updated['lesson:4'].score).toBe(9);

    const raw = window.localStorage.getItem('pvp_lessons_v2_student-a');
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed['lesson:4'].stars).toBe(3);

    // Best-result semantics on replay
    store.markLessonCompleted('student-a', 4, 2);
    const again = store.getCompletedLessons('student-a');
    expect(again['lesson:4'].stars).toBe(3);
    expect(again['lesson:4'].score).toBe(9);
  });
});
