// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SproutDeskBridge } from './sproutDeskBridge';

const HOST_ORIGIN = 'https://sproutdesk.test';

function makeBridge(handlers: { onHostInit: ReturnType<typeof vi.fn>; onStateSync: ReturnType<typeof vi.fn> }) {
  // Tests run against a fake origin, so trust it explicitly.
  return new SproutDeskBridge(handlers, { trustedOrigins: [HOST_ORIGIN] });
}

function fakeEmbeddedWindow() {
  // Simulate being framed: window.parent must !== window and postMessage must
  // be routed to a capture list.
  const posted: Array<{ message: unknown; targetOrigin: string }> = [];
  const listeners = new Set<(e: MessageEvent) => void>();

  const fakeParent = {
    postMessage: (message: unknown, targetOrigin: string) => {
      posted.push({ message, targetOrigin });
    },
  };

  Object.defineProperty(window, 'parent', {
    configurable: true,
    get: () => fakeParent,
  });

  const originalAdd = window.addEventListener.bind(window);
  vi.spyOn(window, 'addEventListener').mockImplementation(((type: string, fn: EventListenerOrEventListenerObject) => {
    if (type === 'message') listeners.add(fn as (e: MessageEvent) => void);
    return originalAdd(type, fn);
  }) as never);
  const originalRemove = window.removeEventListener.bind(window);
  vi.spyOn(window, 'removeEventListener').mockImplementation(((type: string, fn: EventListenerOrEventListenerObject) => {
    if (type === 'message') listeners.delete(fn as (e: MessageEvent) => void);
    return originalRemove(type, fn);
  }) as never);

  const dispatch = (data: unknown, origin: string) => {
    const event = { data, origin, source: fakeParent } as unknown as MessageEvent;
    listeners.forEach((fn) => fn(event));
  };

  return { posted, listeners, dispatch, fakeParent };
}

function restoreWindow() {
  vi.restoreAllMocks();
  // @ts-expect-error test cleanup
  delete window.parent;
  Object.defineProperty(window, 'parent', {
    configurable: true,
    get: () => window,
  });
}

const SAMPLE_RESULT = {
  lessonNumber: 7,
  score: 9,
  castleStars: 3,
  level: 1,
  skill: 'build-it',
  stage: 'Warm-Up',
  completedAt: '2026-11-22T00:00:00.000Z',
};

describe('SproutDeskBridge protocol', () => {
  let env: ReturnType<typeof fakeEmbeddedWindow>;

  beforeEach(() => {
    env = fakeEmbeddedWindow();
  });

  afterEach(() => {
    restoreWindow();
  });

  it('sends GAME_READY with exact protocol and gameId using *', () => {
    const bridge = makeBridge({ onHostInit: vi.fn(), onStateSync: vi.fn() });
    bridge.start();

    expect(env.posted).toHaveLength(1);
    const { message, targetOrigin } = env.posted[0];
    expect(targetOrigin).toBe('*');
    expect(message).toEqual({
      protocol: 'sproutdesk-game-v1',
      gameId: 'place_value_pals',
      type: 'GAME_READY',
    });
    bridge.stop();
  });

  it('hydrates from HOST_INIT and reports embedded state', () => {
    const onHostInit = vi.fn();
    const bridge = makeBridge({ onHostInit, onStateSync: vi.fn() });
    bridge.start();

    env.dispatch(
      {
        type: 'HOST_INIT',
        sessionId: 'sess-1',
        studentId: 'stu-9',
        studentName: 'Ada',
        canUnlockNewLevelToday: false,
        progress: {
          completedLevels: ['lesson_1', 'lesson_2'],
          extraState: {},
        },
      },
      HOST_ORIGIN
    );

    expect(onHostInit).toHaveBeenCalledTimes(1);
    const state = onHostInit.mock.calls[0][0];
    expect(state.studentId).toBe('stu-9');
    expect(state.studentName).toBe('Ada');
    expect(state.canUnlockNewLevelToday).toBe(false);
    expect(state.completedLevels).toEqual(['lesson_1', 'lesson_2']);
    bridge.stop();
  });

  it('ignores HOST_INIT from an unexpected origin', () => {
    const onHostInit = vi.fn();
    const bridge = makeBridge({ onHostInit, onStateSync: vi.fn() });
    bridge.start();

    env.dispatch(
      { type: 'HOST_INIT', sessionId: 's', progress: { completedLevels: [] } },
      'https://evil.example'
    );

    expect(onHostInit).not.toHaveBeenCalled();
    bridge.stop();
  });

  it('sends GAME_EVENT to the captured host origin with sessionId and unique eventIds', () => {
    const bridge = makeBridge({ onHostInit: vi.fn(), onStateSync: vi.fn() });
    bridge.start();
    env.dispatch(
      {
        type: 'HOST_INIT',
        sessionId: 'sess-42',
        canUnlockNewLevelToday: true,
        progress: { completedLevels: [], extraState: {} },
      },
      HOST_ORIGIN
    );

    const e1 = bridge.sendLessonEvent('LEVEL_COMPLETED', SAMPLE_RESULT);
    const e2 = bridge.sendLessonEvent('LEVEL_COMPLETED', {
      ...SAMPLE_RESULT,
      lessonNumber: 8,
    });

    expect(e1).not.toBeNull();
    expect(e2).not.toBeNull();
    expect(e1!.eventId).not.toBe(e2!.eventId);
    expect(e1!.sessionId).toBe('sess-42');

    const gameEvents = env.posted.filter(
      (p) => (p.message as { type?: string }).type === 'GAME_EVENT'
    );
    expect(gameEvents).toHaveLength(2);
    const levelIds = gameEvents.map(
      (g) => (g.message as { levelId: string }).levelId
    );
    expect(levelIds).toEqual(['lesson_7', 'lesson_8']);
    for (const g of gameEvents) {
      expect(g.targetOrigin).toBe(HOST_ORIGIN);
      const msg = g.message as Record<string, unknown>;
      expect(msg.protocol).toBe('sproutdesk-game-v1');
      expect(msg.gameId).toBe('place_value_pals');
      expect(msg.sessionId).toBe('sess-42');
      expect(msg.eventType).toBe('LEVEL_COMPLETED');
    }
    bridge.stop();
  });

  it('treats only accepted === true as success (strict)', () => {
    const onStateSync = vi.fn();
    const bridge = makeBridge({ onHostInit: vi.fn(), onStateSync });
    bridge.start();
    env.dispatch(
      {
        type: 'HOST_INIT',
        sessionId: 'sess-1',
        canUnlockNewLevelToday: true,
        progress: { completedLevels: [], extraState: {} },
      },
      HOST_ORIGIN
    );
    const event = bridge.sendLessonEvent('LEVEL_COMPLETED', SAMPLE_RESULT)!;

    // "1" is truthy but not strictly true — must be treated as rejected.
    env.dispatch(
      {
        type: 'HOST_STATE_SYNC',
        eventId: event.eventId,
        sessionId: 'sess-1',
        accepted: '1',
      },
      HOST_ORIGIN
    );
    expect(onStateSync).toHaveBeenCalledTimes(1);
    expect(onStateSync.mock.calls[0][1]).toBe(false);

    // Strict true — accepted. A fresh event, since the host already answered
    // (and rejected) the first one; that pending entry is consumed.
    const retry = bridge.sendLessonEvent('LEVEL_COMPLETED', {
      ...SAMPLE_RESULT,
      completedAt: '2026-11-22T01:00:00.000Z',
    })!;
    env.dispatch(
      {
        type: 'HOST_STATE_SYNC',
        eventId: retry.eventId,
        sessionId: 'sess-1',
        accepted: true,
        progress: { completedLevels: ['lesson_7'], extraState: {} },
      },
      HOST_ORIGIN
    );
    expect(onStateSync).toHaveBeenCalledTimes(2);
    expect(onStateSync.mock.calls[1][1]).toBe(true);
    bridge.stop();
  });

  it('rejects HOST_STATE_SYNC from a different origin after HOST_INIT', () => {
    const onStateSync = vi.fn();
    const bridge = makeBridge({ onHostInit: vi.fn(), onStateSync });
    bridge.start();
    env.dispatch(
      {
        type: 'HOST_INIT',
        sessionId: 'sess-1',
        canUnlockNewLevelToday: true,
        progress: { completedLevels: [], extraState: {} },
      },
      HOST_ORIGIN
    );
    const event = bridge.sendLessonEvent('LEVEL_COMPLETED', SAMPLE_RESULT)!;

    env.dispatch(
      { type: 'HOST_STATE_SYNC', eventId: event.eventId, sessionId: 'sess-1', accepted: true },
      'https://evil.example'
    );
    expect(onStateSync).not.toHaveBeenCalled();

    env.dispatch(
      { type: 'HOST_STATE_SYNC', eventId: event.eventId, sessionId: 'sess-1', accepted: true },
      HOST_ORIGIN
    );
    expect(onStateSync).toHaveBeenCalledTimes(1);
    bridge.stop();
  });

  it('ignores sync responses for unknown eventIds', () => {
    const onStateSync = vi.fn();
    const bridge = makeBridge({ onHostInit: vi.fn(), onStateSync });
    bridge.start();
    env.dispatch(
      {
        type: 'HOST_INIT',
        sessionId: 'sess-1',
        canUnlockNewLevelToday: true,
        progress: { completedLevels: [], extraState: {} },
      },
      HOST_ORIGIN
    );
    env.dispatch(
      { type: 'HOST_STATE_SYNC', eventId: 'unknown-id', sessionId: 'sess-1', accepted: true },
      HOST_ORIGIN
    );
    expect(onStateSync).not.toHaveBeenCalled();
    bridge.stop();
  });

  it('does not use localStorage while embedded', () => {
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');
    const getSpy = vi.spyOn(Storage.prototype, 'getItem');

    const bridge = makeBridge({ onHostInit: vi.fn(), onStateSync: vi.fn() });
    bridge.start();
    env.dispatch(
      {
        type: 'HOST_INIT',
        sessionId: 'sess-1',
        canUnlockNewLevelToday: true,
        progress: { completedLevels: [], extraState: {} },
      },
      HOST_ORIGIN
    );
    bridge.sendLessonEvent('LEVEL_COMPLETED', SAMPLE_RESULT);
    env.dispatch(
      {
        type: 'HOST_STATE_SYNC',
        eventId: (bridge as unknown as { pending: Map<string, unknown> }).pending.keys().next().value,
        sessionId: 'sess-1',
        accepted: true,
        progress: { completedLevels: ['lesson_7'], extraState: {} },
      },
      HOST_ORIGIN
    );

    expect(setSpy).not.toHaveBeenCalled();
    expect(getSpy).not.toHaveBeenCalled();
    bridge.stop();
  });

  it('cleans up listeners on stop()', () => {
    const bridge = makeBridge({ onHostInit: vi.fn(), onStateSync: vi.fn() });
    bridge.start();
    expect(env.listeners.size).toBeGreaterThan(0);
    bridge.stop();
    expect(env.listeners.size).toBe(0);
  });

  it('sends REPLAY_COMPLETED eventType when instructed', () => {
    const bridge = makeBridge({ onHostInit: vi.fn(), onStateSync: vi.fn() });
    bridge.start();
    env.dispatch(
      {
        type: 'HOST_INIT',
        sessionId: 'sess-1',
        canUnlockNewLevelToday: false,
        progress: { completedLevels: ['lesson_7'], extraState: {} },
      },
      HOST_ORIGIN
    );
    bridge.sendLessonEvent('REPLAY_COMPLETED', SAMPLE_RESULT);
    const last = env.posted[env.posted.length - 1];
    expect((last.message as { eventType: string }).eventType).toBe('REPLAY_COMPLETED');
    bridge.stop();
  });
});
