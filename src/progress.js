/**
 * Phase 1 Progress Saving Module (Placeholder for SproutDesk Firebase Phase 2)
 *
 * Keep all progress saving logic isolated in this file so it can be swapped
 * cleanly to a Firestore write (`collection(db, "progress")`) in Phase 2
 * without changing any game components.
 */

/**
 * Saves a completed round's progress.
 *
 * @param {Object} payload
 * @param {string} payload.studentId - Student ID from URL hash (or 'demo-student')
 * @param {string} payload.game - Always "place-value-pals"
 * @param {string} payload.skill - Activity skill key (e.g. "regrouping", "subtraction-borrowing")
 * @param {number} payload.score - Number of correct answers out of 10
 * @param {number} payload.level - Level number (1–4)
 * @param {number} payload.timeSpent - Elapsed seconds for the round
 * @param {string} payload.date - ISO timestamp string
 * @returns {{ saved: boolean, mode: string, message: string, record: Object }}
 */
export function saveProgress({ studentId, game, skill, score, level, timeSpent, date }) {
  const record = {
    studentId: studentId || 'demo-student',
    game: game || 'place-value-pals',
    skill,
    score,
    level,
    timeSpent,
    date: date || new Date().toISOString(),
  };

  console.log('[Place Value Pals] saveProgress:', record);

  return {
    saved: true,
    mode: 'demo',
    message: 'Progress saved (demo)',
    record,
  };
}
