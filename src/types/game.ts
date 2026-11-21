export type LevelNumber = 1 | 2 | 3 | 4;

export type PlaceKey = 'tenThousands' | 'thousands' | 'hundreds' | 'tens' | 'ones';

export type ActivityId =
  | 'build-it'
  | 'read-blocks'
  | 'expanded-form'
  | 'compare'
  | 'round-it'
  | 'trade-up-down'
  | 'add-it'
  | 'subtract-it';

export type RoundSelection = ActivityId | 'mixed';

export interface BlockCounts {
  tenThousands: number;
  thousands: number;
  hundreds: number;
  tens: number;
  ones: number;
}

export interface PlaceMeta {
  key: PlaceKey;
  value: number;
  label: string;
  shortLabel: string;
  blockName: string;
  colorHex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  btnClass: string;
}

export const PLACE_ORDER: PlaceKey[] = [
  'tenThousands',
  'thousands',
  'hundreds',
  'tens',
  'ones',
];

export const PLACE_META: Record<PlaceKey, PlaceMeta> = {
  tenThousands: {
    key: 'tenThousands',
    value: 10000,
    label: 'Ten-Thousands',
    shortLabel: '10K',
    blockName: 'Gold Tray',
    colorHex: '#D97706',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-300',
    textClass: 'text-amber-800',
    btnClass: 'bg-amber-600 hover:bg-amber-700 text-white',
  },
  thousands: {
    key: 'thousands',
    value: 1000,
    label: 'Thousands',
    shortLabel: '1,000',
    blockName: 'Big Cube',
    colorHex: '#7C3AED',
    bgClass: 'bg-purple-50',
    borderClass: 'border-purple-300',
    textClass: 'text-purple-800',
    btnClass: 'bg-purple-600 hover:bg-purple-700 text-white',
  },
  hundreds: {
    key: 'hundreds',
    value: 100,
    label: 'Hundreds',
    shortLabel: '100',
    blockName: 'Flat',
    colorHex: '#EA580C',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-300',
    textClass: 'text-orange-800',
    btnClass: 'bg-orange-600 hover:bg-orange-700 text-white',
  },
  tens: {
    key: 'tens',
    value: 10,
    label: 'Tens',
    shortLabel: '10',
    blockName: 'Rod',
    colorHex: '#2563EB',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-300',
    textClass: 'text-blue-800',
    btnClass: 'bg-blue-600 hover:bg-blue-700 text-white',
  },
  ones: {
    key: 'ones',
    value: 1,
    label: 'Ones',
    shortLabel: '1',
    blockName: 'Unit Cube',
    colorHex: '#16A34A',
    bgClass: 'bg-green-50',
    borderClass: 'border-green-300',
    textClass: 'text-green-800',
    btnClass: 'bg-green-600 hover:bg-green-700 text-white',
  },
};

export interface ActivityMeta {
  id: ActivityId;
  title: string;
  skillKey: string;
  shortDesc: string;
}

export const ACTIVITIES: Record<ActivityId, ActivityMeta> = {
  'build-it': {
    id: 'build-it',
    title: 'Build It',
    skillKey: 'build-it',
    shortDesc: 'Stack blocks to match the number.',
  },
  'read-blocks': {
    id: 'read-blocks',
    title: 'Read the Blocks',
    skillKey: 'read-blocks',
    shortDesc: 'Count the blocks and type the number.',
  },
  'expanded-form': {
    id: 'expanded-form',
    title: 'Expanded Form',
    skillKey: 'expanded-form',
    shortDesc: 'Match a number to its expanded sum.',
  },
  compare: {
    id: 'compare',
    title: 'Compare',
    skillKey: 'compare',
    shortDesc: 'Pick <, =, or > between two numbers.',
  },
  'round-it': {
    id: 'round-it',
    title: 'Round It',
    skillKey: 'rounding',
    shortDesc: 'Round using the castle number line.',
  },
  'trade-up-down': {
    id: 'trade-up-down',
    title: 'Trade Up / Trade Down',
    skillKey: 'regrouping',
    shortDesc: 'Pack messy piles or break blocks for tolls.',
  },
  'add-it': {
    id: 'add-it',
    title: 'Add It',
    skillKey: 'addition-regrouping',
    shortDesc: 'Add with blocks and carry tens.',
  },
  'subtract-it': {
    id: 'subtract-it',
    title: 'Subtract It',
    skillKey: 'subtraction-borrowing',
    shortDesc: 'Borrow blocks to subtract.',
  },
};

export interface LevelMeta {
  level: LevelNumber;
  title: string;
  focusLabel: string;
  castleZone: string;
  description: string;
  maxNumber: number;
  places: PlaceKey[];
  activities: ActivityId[];
}

export const LEVELS: Record<LevelNumber, LevelMeta> = {
  1: {
    level: 1,
    title: 'Level 1',
    focusLabel: 'Up to 999',
    castleZone: 'Courtyard Gate',
    description: 'Up to 999',
    maxNumber: 999,
    places: ['hundreds', 'tens', 'ones'],
    activities: ['build-it', 'read-blocks', 'expanded-form', 'compare', 'trade-up-down'],
  },
  2: {
    level: 2,
    title: 'Level 2',
    focusLabel: 'Up to 9,999',
    castleZone: 'Knight’s Armory',
    description: 'Up to 9,999',
    maxNumber: 9999,
    places: ['thousands', 'hundreds', 'tens', 'ones'],
    activities: ['build-it', 'read-blocks', 'expanded-form', 'compare', 'round-it', 'trade-up-down'],
  },
  3: {
    level: 3,
    title: 'Level 3',
    focusLabel: 'Add & Borrow',
    castleZone: 'Lantern Hall',
    description: 'Add & Borrow',
    maxNumber: 9999,
    places: ['thousands', 'hundreds', 'tens', 'ones'],
    activities: ['add-it', 'subtract-it', 'trade-up-down', 'compare', 'round-it'],
  },
  4: {
    level: 4,
    title: 'Level 4',
    focusLabel: 'Up to 99,999',
    castleZone: 'Royal Dragon Vault',
    description: 'Up to 99,999',
    maxNumber: 99999,
    places: ['tenThousands', 'thousands', 'hundreds', 'tens', 'ones'],
    activities: [
      'build-it',
      'read-blocks',
      'expanded-form',
      'compare',
      'round-it',
      'trade-up-down',
      'add-it',
      'subtract-it',
    ],
  },
};

export type DayTier = 1 | 2 | 3;

export interface CurriculumLesson {
  lessonNumber: number;
  key: string;
  level: LevelNumber;
  selection: RoundSelection;
  title: string;
  shortTitle: string;
  dayInBlock: number;
  blockSize: number;
  dayTier: DayTier;
  stageLabel: string;
  shortDesc: string;
}

export function getLessonKey(lessonNumber: number): string {
  return `lesson:${lessonNumber}`;
}

export const CURRICULUM_LESSONS: CurriculumLesson[] = (() => {
  const list: CurriculumLesson[] = [];
  let num = 1;
  const stageNames: Record<DayTier, string> = {
    1: 'Warm-Up',
    2: 'Practice',
    3: 'Mastery',
  };

  ([1, 2, 3, 4] as LevelNumber[]).forEach((lvl) => {
    const meta = LEVELS[lvl];

    // 3 sequential days per skill
    meta.activities.forEach((actId) => {
      const act = ACTIVITIES[actId];
      ([1, 2, 3] as DayTier[]).forEach((day) => {
        const lessonNum = num++;
        list.push({
          lessonNumber: lessonNum,
          key: getLessonKey(lessonNum),
          level: lvl,
          selection: actId,
          title: `Lesson ${lessonNum} · ${act.title}`,
          shortTitle: act.title,
          dayInBlock: day,
          blockSize: 3,
          dayTier: day,
          stageLabel: stageNames[day],
          shortDesc: act.shortDesc,
        });
      });
    });

    // 10 varied Mixed Review lessons at the end of each level
    for (let rev = 1; rev <= 10; rev++) {
      const lessonNum = num++;
      const tier: DayTier = rev <= 3 ? 1 : rev <= 7 ? 2 : 3;
      list.push({
        lessonNumber: lessonNum,
        key: getLessonKey(lessonNum),
        level: lvl,
        selection: 'mixed',
        title: `Lesson ${lessonNum} · Mixed Review`,
        shortTitle: 'Mixed Review',
        dayInBlock: rev,
        blockSize: 10,
        dayTier: tier,
        stageLabel: `Review ${rev} of 10`,
        shortDesc: `10-question varied review of all ${meta.castleZone} skills.`,
      });
    }
  });

  return list;
})();

export interface BuildItQuestion {
  type: 'build-it';
  level: LevelNumber;
  target: number;
  places: PlaceKey[];
}

export interface ReadBlocksQuestion {
  type: 'read-blocks';
  level: LevelNumber;
  target: number;
  blocks: BlockCounts;
  places: PlaceKey[];
}

export interface ExpandedFormQuestion {
  type: 'expanded-form';
  level: LevelNumber;
  target: number;
  correctExpanded: string;
  choices: string[];
  places: PlaceKey[];
}

export interface CompareQuestion {
  type: 'compare';
  level: LevelNumber;
  left: number;
  right: number;
  answer: '<' | '=' | '>';
  places: PlaceKey[];
}

export interface RoundItQuestion {
  type: 'round-it';
  level: LevelNumber;
  target: number;
  roundTo: 10 | 100 | 1000;
  low: number;
  mid: number;
  high: number;
  answer: number;
}

export interface TradeUpDownQuestion {
  type: 'trade-up-down';
  level: LevelNumber;
  direction: 'up' | 'down';
  totalValue: number;
  expectedAnswer: number;
  initialBlocks: BlockCounts;
  targetBlocks: BlockCounts;
  tollPlace?: PlaceKey;
  tollAmount?: number;
  tollTotalValue?: number;
  goalText: string;
  places: PlaceKey[];
}

export interface AddItQuestion {
  type: 'add-it';
  level: LevelNumber;
  a: number;
  b: number;
  answer: number;
  places: PlaceKey[];
}

export interface SubtractItQuestion {
  type: 'subtract-it';
  level: LevelNumber;
  a: number;
  b: number;
  answer: number;
  places: PlaceKey[];
}

export type GameQuestion =
  | BuildItQuestion
  | ReadBlocksQuestion
  | ExpandedFormQuestion
  | CompareQuestion
  | RoundItQuestion
  | TradeUpDownQuestion
  | AddItQuestion
  | SubtractItQuestion;

export interface LaunchContext {
  level: LevelNumber | null;
  skill: RoundSelection | null;
  lessonNumber: number | null;
  studentId: string;
  studentName: string;
  hasHashParams: boolean;
}
