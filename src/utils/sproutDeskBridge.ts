import {
  GAME_ID,
  PROTOCOL_ID,
  HostEventType,
  LessonRoundResult,
  numberToHostId,
} from './sproutDeskData';

export interface HostInitProgress {
  completedLevels?: string[];
  extraState?: Record<string, unknown>;
}

export interface HostInit {
  studentId: string;
  studentName: string;
  canUnlockNewLevelToday: boolean;
  progress: HostInitProgress;
}

export interface EmbeddedHostState {
  studentId: string;
  studentName: string;
  canUnlockNewLevelToday: boolean;
  completedLevels: string[];
  extraState: Record<string, unknown>;
  lastResult: LessonRoundResult | null;
}

export interface PendingGameEvent {
  eventId: string;
  sessionId: string;
  eventType: HostEventType;
  lessonHostId: string;
  result: LessonRoundResult;
}

type HostIncomingMessage =
  | { type: 'HOST_INIT'; sessionId?: string; progress?: HostInitProgress; studentId?: string; studentName?: string; canUnlockNewLevelToday?: boolean }
  | { type: 'HOST_STATE_SYNC'; eventId?: string; sessionId?: string; accepted?: unknown; progress?: HostInitProgress; canUnlockNewLevelToday?: boolean; reason?: string };

interface HostSyncPayload {
  eventId?: string;
  sessionId?: string;
  accepted?: unknown;
  progress?: HostInitProgress;
  canUnlockNewLevelToday?: boolean;
  reason?: string;
}

type HostIncomingMessage =
  | { type: 'HOST_INIT'; sessionId?: string; progress?: HostInitProgress; studentId?: string; studentName?: string; canUnlockNewLevelToday?: boolean }
  | ({ type: 'HOST_STATE_SYNC' } & HostSyncPayload);

function isValidHostInitPayload(msg: unknown): msg is HostIncomingMessage {
  return (
    typeof msg === 'object' &&
    msg !== null &&
    (msg as { type?: unknown }).type === 'HOST_INIT'
  );
}

function looksLikeHostSync(msg: unknown): msg is ({ type: 'HOST_STATE_SYNC' } & HostSyncPayload) {
  return (
    typeof msg === 'object' &&
    msg !== null &&
    (msg as { type?: unknown }).type === 'HOST_STATE_SYNC'
  );
}

let eventIdCounter = 0;

function nextEventId(): string {
  eventIdCounter += 1;
  return `pvp_${Date.now()}_${eventIdCounter}_${Math.random().toString(36).slice(2, 8)}`;
}

export const DEFAULT_TRUSTED_HOST_ORIGINS = ['https://sproutdesk.app'];

export interface SproutDeskBridgeOptions {
  trustedOrigins?: string[];
}

export interface BridgeHandlers {
  onHostInit: (init: EmbeddedHostState) => void;
  onStateSync: (state: EmbeddedHostState, accepted: boolean, eventId: string, reason?: string) => void;
}

export class SproutDeskBridge {
  private hostOrigin: string | null = null;
  private sessionId: string | null = null;
  private hostState: EmbeddedHostState | null = null;
  private pending: Map<string, PendingGameEvent> = new Map();
  private listener: ((e: MessageEvent) => void) | null = null;
  private handlers: BridgeHandlers;
  private trustedOrigins: string[];

  constructor(handlers: BridgeHandlers, options: SproutDeskBridgeOptions = {}) {
    this.handlers = handlers;
    this.trustedOrigins = options.trustedOrigins ?? DEFAULT_TRUSTED_HOST_ORIGINS;
  }

  get isEmbeddedEstablished(): boolean {
    return this.hostState !== null;
  }

  get currentHostState(): EmbeddedHostState | null {
    return this.hostState;
  }

  start(): void {
    if (typeof window === 'undefined') return;
    if (window.parent === window) return; // standalone — no handshake

    this.listener = (e: MessageEvent) => this.handleMessage(e);
    window.addEventListener('message', this.listener);
    this.sendGameReady();
  }

  stop(): void {
    if (this.listener && typeof window !== 'undefined') {
      window.removeEventListener('message', this.listener);
    }
    this.listener = null;
    this.pending.clear();
  }

  private sendGameReady(): void {
    // GAME_READY goes out before we know the host origin, so '*' is required.
    window.parent.postMessage(
      {
        protocol: PROTOCOL_ID,
        gameId: GAME_ID,
        type: 'GAME_READY',
      },
      '*'
    );
  }

  private handleMessage(e: MessageEvent): void {
    if (e.source !== window.parent) return;
    if (!this.trustedOrigins.includes(e.origin)) return;
    const msg = e.data as HostIncomingMessage | null;
    if (!msg || typeof msg !== 'object') return;

    if (isValidHostInitPayload(msg)) {
      if (this.hostOrigin !== null) return; // ignore duplicate HOST_INIT
      this.hostOrigin = e.origin;
      this.sessionId = typeof msg.sessionId === 'string' ? msg.sessionId : nextEventId();
      this.hostState = {
        studentId: typeof msg.studentId === 'string' ? msg.studentId : 'demo-student',
        studentName: typeof msg.studentName === 'string' ? msg.studentName : 'Friend',
        canUnlockNewLevelToday: msg.canUnlockNewLevelToday === true,
        completedLevels: Array.isArray(msg.progress?.completedLevels)
          ? [...msg.progress!.completedLevels!]
          : [],
        extraState: msg.progress?.extraState && typeof msg.progress.extraState === 'object'
          ? { ...msg.progress.extraState }
          : {},
        lastResult: null,
      };
      this.handlers.onHostInit(this.hostState);
      return;
    }

    if (looksLikeHostSync(msg)) {
      if (this.hostOrigin === null || e.origin !== this.hostOrigin) return;
      if (typeof msg.sessionId === 'string' && this.sessionId !== null && msg.sessionId !== this.sessionId) return;
      if (typeof msg.eventId !== 'string') return;

      const pendingEvent = this.pending.get(msg.eventId);
      if (!pendingEvent) return;
      this.pending.delete(msg.eventId);

      const accepted = msg.accepted === true; // strict check, no truthy coercion

      if (accepted) {
        if (msg.progress?.extraState && typeof msg.progress.extraState === 'object') {
          this.hostState = {
            ...this.hostState!,
            extraState: { ...msg.progress.extraState },
          };
        }
        if (Array.isArray(msg.progress?.completedLevels)) {
          this.hostState = {
            ...this.hostState!,
            completedLevels: [...msg.progress.completedLevels],
          };
        }
        if (typeof msg.canUnlockNewLevelToday === 'boolean') {
          this.hostState = {
            ...this.hostState!,
            canUnlockNewLevelToday: msg.canUnlockNewLevelToday,
          };
        }
      }

      this.handlers.onStateSync(this.hostState!, accepted, msg.eventId, msg.reason);
    }
  }

  sendLessonEvent(
    eventType: HostEventType,
    result: LessonRoundResult
  ): PendingGameEvent | null {
    if (this.hostOrigin === null || this.hostState === null) return null;
    const hostId = numberToHostId(result.lessonNumber);
    if (!hostId) return null;

    const event: PendingGameEvent = {
      eventId: nextEventId(),
      sessionId: this.sessionId ?? '',
      eventType,
      lessonHostId: hostId,
      result,
    };

    this.pending.set(event.eventId, event);

    window.parent.postMessage(
      {
        protocol: PROTOCOL_ID,
        gameId: GAME_ID,
        type: 'GAME_EVENT',
        eventId: event.eventId,
        sessionId: event.sessionId,
        eventType: event.eventType,
        levelId: event.lessonHostId,
        payload: {
          score: event.result.score,
          skill: event.result.skill,
          castleStars: event.result.castleStars,
          level: event.result.level,
          stage: event.result.stage,
          timeSpentSeconds: 0,
          completedAt: event.result.completedAt,
        },
      },
      this.hostOrigin
    );

    return event;
  }
}
