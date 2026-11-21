import {
  ActivityId,
  AddItQuestion,
  BlockCounts,
  BuildItQuestion,
  CompareQuestion,
  DayTier,
  ExpandedFormQuestion,
  GameQuestion,
  LEVELS,
  LevelNumber,
  PLACE_ORDER,
  PlaceKey,
  ReadBlocksQuestion,
  RoundItQuestion,
  RoundSelection,
  SubtractItQuestion,
  TradeUpDownQuestion,
} from '../types/game';

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function emptyBlocks(): BlockCounts {
  return {
    tenThousands: 0,
    thousands: 0,
    hundreds: 0,
    tens: 0,
    ones: 0,
  };
}

export function numberToBlocks(n: number): BlockCounts {
  const safe = Math.max(0, Math.floor(n));
  const tenThousands = Math.floor(safe / 10000);
  const thousands = Math.floor((safe % 10000) / 1000);
  const hundreds = Math.floor((safe % 1000) / 100);
  const tens = Math.floor((safe % 100) / 10);
  const ones = safe % 10;
  return { tenThousands, thousands, hundreds, tens, ones };
}

export function blocksToNumber(b: BlockCounts): number {
  return (
    b.tenThousands * 10000 +
    b.thousands * 1000 +
    b.hundreds * 100 +
    b.tens * 10 +
    b.ones
  );
}

export function formatNum(n: number): string {
  return n.toLocaleString('en-US');
}

export function formatExpanded(n: number): string {
  const b = numberToBlocks(n);
  const parts: string[] = [];
  if (b.tenThousands > 0) parts.push(formatNum(b.tenThousands * 10000));
  if (b.thousands > 0) parts.push(formatNum(b.thousands * 1000));
  if (b.hundreds > 0) parts.push(formatNum(b.hundreds * 100));
  if (b.tens > 0) parts.push(formatNum(b.tens * 10));
  if (b.ones > 0 || parts.length === 0) parts.push(formatNum(b.ones));
  return parts.join(' + ');
}

function generateTargetNumber(level: LevelNumber, dayTier: DayTier = 2): number {
  const zeroProb = dayTier === 1 ? 0.05 : dayTier === 2 ? 0.2 : 0.28;
  const maxDigit = dayTier === 1 ? 5 : dayTier === 2 ? 7 : 9;

  if (level === 1) {
    if (dayTier === 1 && Math.random() < 0.45) return randInt(14, 99);
    if (Math.random() < 0.2) return randInt(14, 99);
    const h = randInt(1, maxDigit);
    const t = Math.random() < zeroProb ? 0 : randInt(1, maxDigit);
    const o = Math.random() < zeroProb ? 0 : randInt(1, maxDigit);
    return h * 100 + t * 10 + o;
  }
  if (level === 2 || level === 3) {
    if (dayTier === 1 && Math.random() < 0.35) return randInt(120, 999);
    if (Math.random() < 0.15) return randInt(120, 999);
    const k = randInt(1, maxDigit);
    const h = Math.random() < zeroProb ? 0 : randInt(1, maxDigit);
    const t = Math.random() < zeroProb ? 0 : randInt(1, maxDigit);
    const o = Math.random() < zeroProb ? 0 : randInt(1, maxDigit);
    return k * 1000 + h * 100 + t * 10 + o;
  }
  // Level 4: 10,000 to 99,999
  const tk = randInt(1, maxDigit);
  const k = Math.random() < zeroProb ? 0 : randInt(1, maxDigit);
  const h = Math.random() < zeroProb ? 0 : randInt(1, maxDigit);
  const t = Math.random() < zeroProb ? 0 : randInt(1, maxDigit);
  const o = Math.random() < zeroProb ? 0 : randInt(1, maxDigit);
  return tk * 10000 + k * 1000 + h * 100 + t * 10 + o;
}

function generateBuildIt(level: LevelNumber, dayTier: DayTier = 2): BuildItQuestion {
  const maxSum = dayTier === 1 ? 15 : 22;
  let target = generateTargetNumber(level, dayTier);
  for (let i = 0; i < 12; i++) {
    const b = numberToBlocks(target);
    const totalBlocks = b.tenThousands + b.thousands + b.hundreds + b.tens + b.ones;
    if (totalBlocks >= 3 && totalBlocks <= maxSum) break;
    target = generateTargetNumber(level, dayTier);
  }
  return {
    type: 'build-it',
    level,
    target,
    places: LEVELS[level].places,
  };
}

function generateReadBlocks(level: LevelNumber, dayTier: DayTier = 2): ReadBlocksQuestion {
  const bq = generateBuildIt(level, dayTier);
  return {
    type: 'read-blocks',
    level,
    target: bq.target,
    blocks: numberToBlocks(bq.target),
    places: LEVELS[level].places,
  };
}

function generateExpandedForm(level: LevelNumber, dayTier: DayTier = 2): ExpandedFormQuestion {
  let target = generateTargetNumber(level, dayTier);
  while (formatExpanded(target).split('+').length < 2) {
    target = generateTargetNumber(level, dayTier);
  }

  const correct = formatExpanded(target);
  const b = numberToBlocks(target);
  const distractorSet = new Set<string>();

  const buildCustom = (tk: number, k: number, h: number, t: number, o: number) => {
    const parts: string[] = [];
    if (tk > 0) parts.push(formatNum(tk));
    if (k > 0) parts.push(formatNum(k));
    if (h > 0) parts.push(formatNum(h));
    if (t > 0) parts.push(formatNum(t));
    if (o > 0) parts.push(formatNum(o));
    return parts.join(' + ');
  };

  const candidates = [
    // Off-by-10x error on one place
    buildCustom(
      b.tenThousands * 1000,
      b.thousands * 1000,
      b.hundreds * 100,
      b.tens * 10,
      b.ones
    ),
    buildCustom(
      b.tenThousands * 10000,
      b.thousands * 100,
      b.hundreds * 100,
      b.tens * 10,
      b.ones
    ),
    buildCustom(
      b.tenThousands * 10000,
      b.thousands * 1000,
      b.hundreds * 10,
      b.tens * 100,
      b.ones
    ),
    buildCustom(
      b.tenThousands * 10000,
      b.thousands * 1000,
      b.hundreds * 100,
      b.tens,
      b.ones * 10
    ),
    // Swapped tens and ones
    buildCustom(
      b.tenThousands * 10000,
      b.thousands * 1000,
      b.hundreds * 100,
      b.ones * 10,
      b.tens
    ),
    // Swapped hundreds and tens
    buildCustom(
      b.tenThousands * 10000,
      b.thousands * 1000,
      b.tens * 100,
      b.hundreds * 10,
      b.ones
    ),
  ];

  for (const c of candidates) {
    if (c && c !== correct && distractorSet.size < 3) {
      distractorSet.add(c);
    }
  }

  let guard = 0;
  while (distractorSet.size < 3 && guard < 20) {
    guard++;
    const alt = generateTargetNumber(level);
    const f = formatExpanded(alt);
    if (f !== correct) distractorSet.add(f);
  }

  return {
    type: 'expanded-form',
    level,
    target,
    correctExpanded: correct,
    choices: shuffle([correct, ...Array.from(distractorSet)]),
    places: LEVELS[level].places,
  };
}

function generateCompare(level: LevelNumber, dayTier: DayTier = 2): CompareQuestion {
  const left = generateTargetNumber(level, dayTier);
  let right = left;
  const roll = Math.random();

  if (roll < 0.18) {
    right = left; // Equal case
  } else {
    const b = numberToBlocks(left);
    const active = LEVELS[level].places;
    const tweaked = { ...b };
    // Day 1 alters higher places for clearer contrast; Day 3 alters smaller/adjacent places for close comparisons
    const placePool =
      dayTier === 1 ? active.slice(0, Math.max(1, active.length - 1)) : active;
    const placeToTweak = pickRandom(placePool);
    const delta = pickRandom(dayTier === 1 ? [-3, -2, 2, 3] : [-2, -1, 1, 2]);
    tweaked[placeToTweak] = Math.max(0, Math.min(9, tweaked[placeToTweak] + delta));
    const candidate = blocksToNumber(tweaked);
    right = candidate > 0 ? candidate : left + randInt(1, 25);
    if (right === left) {
      right = left + pickRandom([10, 100, -10]).valueOf();
      if (right <= 0) right = left + 10;
    }
  }

  const answer: '<' | '=' | '>' = left < right ? '<' : left > right ? '>' : '=';
  return {
    type: 'compare',
    level,
    left,
    right,
    answer,
    places: LEVELS[level].places,
  };
}

function generateRoundIt(level: LevelNumber, dayTier: DayTier = 2): RoundItQuestion {
  let roundTo: 10 | 100 | 1000 = 10;
  if (level === 2 || level === 3) {
    roundTo = dayTier === 1 ? 10 : Math.random() < 0.5 ? 10 : 100;
  } else if (level === 4) {
    roundTo = dayTier === 1 ? 1000 : Math.random() < 0.65 ? 1000 : 100;
  }

  let target = generateTargetNumber(level, dayTier);
  if (target % roundTo === 0) {
    target += pickRandom([3, 5, 7, roundTo / 2, Math.floor(roundTo * 0.7)]);
  }
  // Day 2 & 3 test exact midpoint 5 rounding up more often
  const midpointChance = dayTier === 1 ? 0.05 : dayTier === 2 ? 0.2 : 0.35;
  if (Math.random() < midpointChance) {
    const base = Math.floor(target / roundTo) * roundTo;
    target = base + roundTo / 2;
  }

  const low = Math.floor(target / roundTo) * roundTo;
  const high = low + roundTo;
  const mid = low + roundTo / 2;
  const answer = target - low >= roundTo / 2 ? high : low;

  return {
    type: 'round-it',
    level,
    target,
    roundTo,
    low,
    mid,
    high,
    answer,
  };
}

function generateTradeUpDown(level: LevelNumber, dayTier: DayTier = 2): TradeUpDownQuestion {
  const places = LEVELS[level].places;
  const direction: 'up' | 'down' = Math.random() < 0.5 ? 'up' : 'down';

  if (direction === 'up') {
    const lowerChoices: PlaceKey[] =
      level === 1
        ? dayTier === 1
          ? ['ones']
          : ['ones', 'tens']
        : level === 2 || level === 3
        ? dayTier === 1
          ? ['ones', 'tens']
          : ['ones', 'tens', 'hundreds']
        : ['ones', 'tens', 'hundreds', 'thousands'];
    const fromPlace = pickRandom(lowerChoices);
    const fromIdx = PLACE_ORDER.indexOf(fromPlace);
    const toPlace = PLACE_ORDER[fromIdx - 1];

    const base = emptyBlocks();
    for (const p of places) {
      if (p !== fromPlace && p !== toPlace) {
        base[p] = randInt(0, dayTier === 1 ? 2 : 4);
      }
    }
    base[toPlace] = randInt(1, 5);
    base[fromPlace] = randInt(10, dayTier === 1 ? 13 : 15);

    if (base[places[0]] === 0) {
      base[places[0]] = randInt(1, 4);
    }

    // Day 3 (and Level 4 Day 2+) introduces two overloaded columns for multi-step packing
    if (((level === 4 && dayTier >= 2) || dayTier === 3) && Math.random() < 0.45 && fromIdx >= 2) {
      base[toPlace] = randInt(10, 12);
    }

    const totalValue = blocksToNumber(base);
    const targetBlocks = numberToBlocks(totalValue);

    const goalText =
      level === 1
        ? `Pack 10 → 1, then type the number!`
        : `Messy Treasure Chest! Pack every tray with 10+ blocks by trading 10 → 1, then type the real number.`;

    return {
      type: 'trade-up-down',
      level,
      direction: 'up',
      totalValue,
      expectedAnswer: totalValue,
      initialBlocks: base,
      targetBlocks,
      goalText,
      places,
    };
  } else {
    // Trade Down: Pay a Castle Toll to practice subtraction borrowing
    const tollChoices: PlaceKey[] =
      level === 1
        ? ['ones', 'tens']
        : level === 2 || level === 3
        ? ['ones', 'tens', 'hundreds']
        : ['ones', 'tens', 'hundreds', 'thousands'];
    const tollPlace = pickRandom(tollChoices);
    const tollIdxInPlaces = places.indexOf(tollPlace);
    const unitValue =
      tollPlace === 'thousands'
        ? 1000
        : tollPlace === 'hundreds'
        ? 100
        : tollPlace === 'tens'
        ? 10
        : 1;

    const base = emptyBlocks();
    for (let i = 0; i < places.length; i++) {
      const p = places[i];
      if (i < tollIdxInPlaces) {
        base[p] = randInt(1, 6);
      } else if (i === tollIdxInPlaces) {
        base[p] = randInt(0, 3);
      } else {
        base[p] = randInt(0, 5);
      }
    }

    // Guarantee at least one donor column strictly to the left has >= 1 block
    const donorIdx = Math.max(0, tollIdxInPlaces - 1);
    if (base[places[donorIdx]] === 0) {
      base[places[donorIdx]] = randInt(2, 5);
    }

    // Across-zero tolls appear in Day 3 (and Level 4 Day 2+)
    const acrossZeroChance = level === 4 ? (dayTier === 1 ? 0.15 : 0.55) : dayTier === 3 ? 0.35 : 0;
    if (tollIdxInPlaces >= 2 && Math.random() < acrossZeroChance) {
      base[places[tollIdxInPlaces - 1]] = 0;
      base[places[tollIdxInPlaces - 2]] = randInt(2, 6);
    }

    const minToll = Math.max(4, base[tollPlace] + 2);
    const tollAmount = randInt(Math.min(9, minToll), 9);
    const totalValue = blocksToNumber(base);
    const tollTotalValue = tollAmount * unitValue;
    const expectedAnswer = totalValue - tollTotalValue;
    const targetBlocks = numberToBlocks(expectedAnswer);

    const placeWord =
      tollPlace === 'thousands'
        ? 'Thousands'
        : tollPlace === 'hundreds'
        ? 'Hundreds'
        : tollPlace === 'tens'
        ? 'Tens'
        : 'Ones';

    const goalText =
      level === 1
        ? `Pay ${tollAmount} ${placeWord}! Break 1 bigger block first.`
        : `Bridge Toll: Pay ${tollAmount} ${placeWord} (${formatNum(tollTotalValue)})! You only have ${base[tollPlace]}, so break a bigger block first.`;

    return {
      type: 'trade-up-down',
      level,
      direction: 'down',
      totalValue,
      expectedAnswer,
      initialBlocks: base,
      targetBlocks,
      tollPlace,
      tollAmount,
      tollTotalValue,
      goalText,
      places,
    };
  }
}

function countCarries(a: number, b: number): number {
  let carries = 0;
  let carry = 0;
  let x = a;
  let y = b;
  while (x > 0 || y > 0) {
    const sum = (x % 10) + (y % 10) + carry;
    if (sum >= 10) {
      carries++;
      carry = 1;
    } else {
      carry = 0;
    }
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return carries;
}

function generateAddIt(level: LevelNumber, dayTier: DayTier = 2): AddItQuestion {
  let a = 0;
  let b = 0;
  const minCarries = level === 4 ? (dayTier === 1 ? 1 : 2) : dayTier === 3 ? 2 : 1;

  for (let tries = 0; tries < 60; tries++) {
    if (level === 3) {
      const useThreeDigit = dayTier === 1 ? Math.random() < 0.3 : Math.random() < 0.75;
      a = useThreeDigit ? randInt(125, 689) : randInt(28, 89);
      b = useThreeDigit ? randInt(115, 589) : randInt(19, 89);
    } else {
      const crossTenK = dayTier === 1 ? false : Math.random() < (dayTier === 3 ? 0.6 : 0.35);
      if (crossTenK) {
        a = randInt(5240, 7985);
        b = randInt(4850, 6895);
      } else {
        a = randInt(1245, dayTier === 1 ? 3485 : 4885);
        b = randInt(1185, dayTier === 1 ? 3295 : 4595);
      }
    }
    if (countCarries(a, b) >= minCarries) break;
  }

  const answer = a + b;
  const places: PlaceKey[] =
    answer >= 10000
      ? ['tenThousands', 'thousands', 'hundreds', 'tens', 'ones']
      : answer >= 1000
      ? ['thousands', 'hundreds', 'tens', 'ones']
      : ['hundreds', 'tens', 'ones'];

  return {
    type: 'add-it',
    level,
    a,
    b,
    answer,
    places,
  };
}

function countBorrows(a: number, b: number): number {
  let borrows = 0;
  let borrow = 0;
  let x = a;
  let y = b;
  while (x > 0 || y > 0) {
    const dx = (x % 10) - borrow;
    const dy = y % 10;
    if (dx < dy) {
      borrows++;
      borrow = 1;
    } else {
      borrow = 0;
    }
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return borrows;
}

function generateSubtractIt(level: LevelNumber, dayTier: DayTier = 2): SubtractItQuestion {
  let a = 0;
  let b = 0;

  for (let tries = 0; tries < 80; tries++) {
    if (level === 3) {
      const useThreeDigit = dayTier === 1 ? Math.random() < 0.35 : Math.random() < 0.75;
      if (useThreeDigit) {
        a = randInt(212, 854);
        b = randInt(115, a - 25);
      } else {
        a = randInt(42, 95);
        b = randInt(15, a - 12);
      }
      const targetBorrows = dayTier === 3 ? 2 : 1;
      if (a > b && countBorrows(a, b) >= targetBorrows) break;
    } else {
      const acrossZeroChance = dayTier === 1 ? 0.1 : dayTier === 2 ? 0.45 : 0.7;
      const acrossZero = Math.random() < acrossZeroChance;
      if (acrossZero) {
        const k = randInt(2, 6);
        const o = randInt(1, 6);
        a = k * 1000 + (Math.random() < 0.5 ? 0 : randInt(1, 3) * 10) + o;
        b = randInt(1125, a - 250);
      } else {
        a = randInt(2120, 8450);
        b = randInt(1135, a - 250);
      }
      if (a > b && countBorrows(a, b) >= (dayTier === 1 ? 1 : 2)) break;
    }
  }

  // Absolute safety invariant: never allow negative answer
  if (a <= b) {
    a = 542;
    b = 268;
  }

  const answer = a - b;
  const places: PlaceKey[] =
    a >= 10000
      ? ['tenThousands', 'thousands', 'hundreds', 'tens', 'ones']
      : a >= 1000
      ? ['thousands', 'hundreds', 'tens', 'ones']
      : ['hundreds', 'tens', 'ones'];

  return {
    type: 'subtract-it',
    level,
    a,
    b,
    answer,
    places,
  };
}

export function generateQuestion(
  level: LevelNumber,
  activity: ActivityId,
  dayTier: DayTier = 2
): GameQuestion {
  switch (activity) {
    case 'build-it':
      return generateBuildIt(level, dayTier);
    case 'read-blocks':
      return generateReadBlocks(level, dayTier);
    case 'expanded-form':
      return generateExpandedForm(level, dayTier);
    case 'compare':
      return generateCompare(level, dayTier);
    case 'round-it':
      return generateRoundIt(level, dayTier);
    case 'trade-up-down':
      return generateTradeUpDown(level, dayTier);
    case 'add-it':
      return generateAddIt(level, dayTier);
    case 'subtract-it':
      return generateSubtractIt(level, dayTier);
  }
}

export function generateRoundQuestions(
  level: LevelNumber,
  selection: RoundSelection,
  count = 10,
  dayTier: DayTier = 2
): GameQuestion[] {
  const unlocked = LEVELS[level].activities;
  const questions: GameQuestion[] = [];
  const seenKeys = new Set<string>();

  for (let i = 0; i < count; i++) {
    const activity: ActivityId =
      selection === 'mixed' ? unlocked[i % unlocked.length] : selection;

    let q = generateQuestion(level, activity, dayTier);
    for (let attempt = 0; attempt < 8; attempt++) {
      const key = JSON.stringify(q);
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        break;
      }
      q = generateQuestion(level, activity, dayTier);
    }
    questions.push(q);
  }

  return selection === 'mixed' ? shuffle(questions) : questions;
}

export function getQuestionHint(q: GameQuestion, currentBlocks?: BlockCounts): string {
  switch (q.type) {
    case 'build-it': {
      const targetBlocks = numberToBlocks(q.target);
      const curr = currentBlocks || emptyBlocks();
      for (const p of q.places) {
        if (curr[p] !== targetBlocks[p]) {
          const diff = targetBlocks[p] - curr[p];
          const action = diff > 0 ? `Add ${diff}` : `Take away ${Math.abs(diff)}`;
          if (q.level === 1) {
            return `${action} in the ${p} tray to make ${targetBlocks[p]}!`;
          }
          return `Look at the ${p === 'tenThousands' ? 'ten-thousands' : p} digit in ${formatNum(q.target)}. ${action} more in that tray so it has ${targetBlocks[p]}.`;
        }
      }
      return q.level === 1
        ? `It matches ${formatNum(q.target)}! Tap Check Answer.`
        : `Every tray matches ${formatNum(q.target)}! Tap Check Answer.`;
    }
    case 'read-blocks': {
      const parts: string[] = [];
      for (const p of q.places) {
        const count = q.blocks[p];
        const label = p === 'tenThousands' ? '10K tray' : p === 'thousands' ? 'thousand' : p === 'hundreds' ? 'hundred' : p === 'tens' ? 'ten' : 'one';
        if (count > 0) parts.push(`${count} ${label}${count === 1 ? '' : 's'}`);
      }
      if (q.level === 1) {
        return `Count left to right: ${parts.join(', ')}. Use 0 for empty trays!`;
      }
      return `Count each color from left to right: ${parts.join(', ')}. Don't forget a 0 if a tray is empty!`;
    }
    case 'expanded-form':
      if (q.level === 1) {
        return `What is each digit worth in ${formatNum(q.target)}?`;
      }
      return `Stretch ${formatNum(q.target)} into the value of each digit. For example, a 4 in the hundreds spot means 400!`;
    case 'compare': {
      const l = numberToBlocks(q.left);
      const r = numberToBlocks(q.right);
      for (const p of q.places) {
        if (l[p] !== r[p]) {
          if (q.level === 1) {
            return `Check the ${p} first: ${l[p]} vs ${r[p]}.`;
          }
          return `Start from the biggest place! Compare the ${p === 'tenThousands' ? 'ten-thousands' : p}: ${l[p]} vs ${r[p]}. Remember the mouth eats the bigger number!`;
        }
      }
      return q.level === 1
        ? `Both numbers have the same digits!`
        : `Check every place from left to right—both numbers have the exact same digits!`;
    }
    case 'round-it': {
      const half = q.roundTo / 2;
      const rem = q.target % q.roundTo;
      return `Look at where ${formatNum(q.target)} sits on the number line. Halfway is ${formatNum(q.mid)}. Since ${rem} is ${rem >= half ? 'at or past halfway' : 'before halfway'}, round ${rem >= half ? 'up' : 'down'}!`;
    }
    case 'trade-up-down':
      if (q.direction === 'up') {
        return q.level === 1
          ? `Tap "Trade 10 → 1" on trays with 10+. Then type the number!`
          : `Tap "Trade 10 → 1" on any tray with 10 or more blocks. Once every tray has 9 or fewer, read the digits from left to right and type the number!`;
      }
      return q.level === 1
        ? `Tap "Break 1 → 10", then tap Pay ${q.tollAmount} and type what is left!`
        : `To pay ${q.tollAmount} ${q.tollPlace}, tap "Break 1 → 10" on a glowing tray to the left until you have at least ${q.tollAmount} blocks, then tap Pay Toll and type what is left!`;
    case 'add-it':
      return `Start on the green Ones tray on the right! Whenever a tray has 10 or more blocks, tap "Trade 10 → 1" to carry 1 to the next tray left.`;
    case 'subtract-it':
      return q.level === 4
        ? `Start on the green Ones tray! If a column needs more, tap "Borrow 1 → 10" from the nearest non-zero tray to the left (even across zeros) before taking blocks away.`
        : `Start on the green Ones tray! If you don't have enough blocks to take away, tap "Borrow 1 → 10" on a tray to the left to break 1 big block into 10 smaller blocks.`;
  }
}
