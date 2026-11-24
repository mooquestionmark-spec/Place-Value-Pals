// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import App from './App';

const HOST_ORIGIN = 'https://sproutdesk.app';

interface PostedMessage {
  message: Record<string, unknown>;
  targetOrigin: string;
}

async function setupEmbeddedApp() {
  const posted: PostedMessage[] = [];
  const listeners = new Set<(e: MessageEvent) => void>();

  const fakeParent = {
    postMessage: (message: unknown, targetOrigin: string) => {
      posted.push({ message: message as Record<string, unknown>, targetOrigin });
    },
  };

  Object.defineProperty(window, 'parent', {
    configurable: true,
    get: () => fakeParent,
  });

  const originalAdd = window.addEventListener.bind(window);
  const addSpy = vi
    .spyOn(window, 'addEventListener')
    .mockImplementation(((type: string, fn: EventListenerOrEventListenerObject) => {
      if (type === 'message') listeners.add(fn as (e: MessageEvent) => void);
      return originalAdd(type, fn);
    }) as never);
  const originalRemove = window.removeEventListener.bind(window);
  const removeSpy = vi
    .spyOn(window, 'removeEventListener')
    .mockImplementation(((type: string, fn: EventListenerOrEventListenerObject) => {
      if (type === 'message') listeners.delete(fn as (e: MessageEvent) => void);
      return originalRemove(type, fn);
    }) as never);

  const dispatch = (data: unknown, origin: string) => {
    const event = { data, origin, source: fakeParent } as unknown as MessageEvent;
    act(() => {
      listeners.forEach((fn) => fn(event));
    });
  };

  const container = document.createElement('div');
  document.body.appendChild(container);
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  let root: Root | null = null;
  await act(async () => {
    root = createRoot(container);
    root.render(<App />);
  });

  const clickButton = async (predicate: (b: HTMLButtonElement) => boolean) => {
    const buttons = Array.from(container.querySelectorAll('button'));
    const target = buttons.find(predicate);
    if (!target) {
      throw new Error(
        `No button matched. Available: ${buttons.map((b) => b.textContent).join(' | ')}`
      );
    }
    await act(async () => {
      target.click();
    });
  };

  const hasText = (needle: string) => (b: HTMLButtonElement) =>
    (b.textContent || '').includes(needle);

  return {
    container,
    posted,
    dispatch,
    clickButton,
    hasText,
    cleanup: async () => {
      await act(async () => {
        root?.unmount();
      });
      container.remove();
      addSpy.mockRestore();
      removeSpy.mockRestore();
      // @ts-expect-error test cleanup
      delete window.parent;
      Object.defineProperty(window, 'parent', {
        configurable: true,
        get: () => window,
      });
    },
  };
}

describe('embedded App integration (zero localStorage access)', () => {
  let getSpy: ReturnType<typeof vi.spyOn>;
  let setSpy: ReturnType<typeof vi.spyOn>;
  let removeSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    window.localStorage.clear();
    getSpy = vi.spyOn(Storage.prototype, 'getItem');
    setSpy = vi.spyOn(Storage.prototype, 'setItem');
    removeSpy = vi.spyOn(Storage.prototype, 'removeItem');
  });

  afterEach(async () => {
    getSpy.mockRestore();
    setSpy.mockRestore();
    removeSpy.mockRestore();
  });

  it('mounts, hydrates, plays a lesson, and saves without touching localStorage', async () => {
    const env = await setupEmbeddedApp();
    try {
      // Mount + waiting screen: zero storage access so far.
      expect(env.container.textContent).toContain('Getting your quest ready');
      expect(getSpy).not.toHaveBeenCalled();
      expect(setSpy).not.toHaveBeenCalled();

      // GAME_READY went out to the parent.
      expect(env.posted).toHaveLength(1);
      expect(env.posted[0].message).toEqual({
        protocol: 'sproutdesk-game-v1',
        gameId: 'place_value_pals',
        type: 'GAME_READY',
      });

      env.dispatch(
        {
          type: 'HOST_INIT',
          sessionId: 'sess-int-1',
          studentId: 'stu-int',
          studentName: 'Ada',
          canUnlockNewLevelToday: true,
          progress: { completedLevels: [], extraState: {} },
        },
        HOST_ORIGIN
      );

      // Hub renders for the host student; still zero storage access.
      expect(env.container.textContent).toContain('Hi, Ada!');
      expect(getSpy).not.toHaveBeenCalled();
      expect(setSpy).not.toHaveBeenCalled();

      // Start lesson 1 (build-it) from Today's Quest.
      await env.clickButton(env.hasText('Start Lesson 1'));
      expect(env.container.textContent).toContain('Question 1 of 10');

      // Play all 10 questions: check (wrong), check again (solution shown), next.
      for (let q = 0; q < 10; q += 1) {
        await env.clickButton(env.hasText('Check Answer'));
        await env.clickButton(env.hasText('Check Answer'));
        await env.clickButton(
          (b) =>
            (b.textContent || '').includes('Next Question') ||
            (b.textContent || '').includes('Got It') ||
            (b.textContent || '').includes('See My Stars')
        );
      }

      // Results screen with the embedded save flow; still zero storage access.
      expect(env.container.textContent).toContain('Saving to SproutDesk');
      expect(getSpy).not.toHaveBeenCalled();
      expect(setSpy).not.toHaveBeenCalled();
      expect(removeSpy).not.toHaveBeenCalled();

      // Exactly one GAME_EVENT was posted for lesson 1.
      const gameEvents = env.posted.filter(
        (p) => (p.message as { type?: string }).type === 'GAME_EVENT'
      );
      expect(gameEvents).toHaveLength(1);
      const event = gameEvents[0].message as Record<string, unknown>;
      expect(event.levelId).toBe('lesson_1');
      expect(event.eventType).toBe('LEVEL_COMPLETED');
      expect(gameEvents[0].targetOrigin).toBe(HOST_ORIGIN);

      // Host accepts; the strict accepted === true path shows the saved banner.
      env.dispatch(
        {
          type: 'HOST_STATE_SYNC',
          eventId: event.eventId,
          sessionId: 'sess-int-1',
          accepted: true,
          progress: {
            completedLevels: ['lesson_1'],
            extraState: {},
          },
        },
        HOST_ORIGIN
      );
      expect(env.container.textContent).toContain('Saved to SproutDesk');

      // Full session: not a single localStorage read, write, or removal.
      expect(getSpy).not.toHaveBeenCalled();
      expect(setSpy).not.toHaveBeenCalled();
      expect(removeSpy).not.toHaveBeenCalled();
    } finally {
      await env.cleanup();
    }
  });

  it('ignores HOST_INIT from an untrusted origin and never leaves the waiting screen', async () => {
    const env = await setupEmbeddedApp();
    try {
      env.dispatch(
        {
          type: 'HOST_INIT',
          sessionId: 'sess-evil',
          studentName: 'Evil',
          progress: { completedLevels: [], extraState: {} },
        },
        'https://evil.example'
      );
      expect(env.container.textContent).toContain('Getting your quest ready');
    } finally {
      await env.cleanup();
    }
  });
});
