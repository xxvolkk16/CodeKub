'use client';

import type { NotificationPrefs, UserSnapshot } from '@/lib/server/gameRepository';

export const SYNC_QUEUE_STORAGE_KEY = 'codekub:sync-queue-v1';

export type SyncAction =
  | {
      id: string;
      type: 'attempt';
      lessonId: string;
      payload: {
        code?: Record<string, string>;
        passed?: boolean;
        hintsUsed?: number;
      };
      createdAt: string;
    }
  | {
      id: string;
      type: 'complete';
      lessonId: string;
      payload: {
        attempts: number;
        hintsUsed: number;
        code?: Record<string, string>;
        selectedOptionId?: string;
        blocksOrder?: string[];
        fillAnswers?: Record<string, string>;
      };
      createdAt: string;
    }
  | {
      id: string;
      type: 'hint';
      lessonId: string;
      level: 1 | 2 | 3;
      createdAt: string;
    }
  | {
      id: string;
      type: 'profile';
      payload: {
        displayName?: string;
        avatar?: string;
        goal?: 'build-shop' | 'career-switch' | 'fun-hobby' | null;
        dailyMinutes?: number;
        experience?: 'none' | 'little' | 'some' | null;
        onboardingCompleted?: boolean;
        timezone?: string;
        leaderboardOptOut?: boolean;
        notificationPrefs?: NotificationPrefs;
      };
      createdAt: string;
    };

export type SyncActionInput =
  | Omit<Extract<SyncAction, { type: 'attempt' }>, 'id' | 'createdAt'>
  | Omit<Extract<SyncAction, { type: 'complete' }>, 'id' | 'createdAt'>
  | Omit<Extract<SyncAction, { type: 'hint' }>, 'id' | 'createdAt'>
  | Omit<Extract<SyncAction, { type: 'profile' }>, 'id' | 'createdAt'>;

export interface SyncActionResult {
  ok: boolean;
  networkError?: boolean;
  snapshot?: UserSnapshot;
}

function createActionId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadSyncQueue(): SyncAction[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SYNC_QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SyncAction[]) : [];
  } catch {
    return [];
  }
}

export function saveSyncQueue(actions: SyncAction[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (actions.length === 0) {
      window.localStorage.removeItem(SYNC_QUEUE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SYNC_QUEUE_STORAGE_KEY, JSON.stringify(actions));
    }
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function enqueueSyncAction(action: SyncActionInput): SyncAction {
  const fullAction = {
    ...action,
    id: createActionId(),
    createdAt: new Date().toISOString(),
  } as SyncAction;

  const existing = loadSyncQueue();
  saveSyncQueue([...existing, fullAction]);
  return fullAction;
}

export function clearSyncQueue(): void {
  saveSyncQueue([]);
}

async function executeSyncAction(action: SyncAction): Promise<SyncActionResult> {
  try {
    let url = '';
    let method: 'POST' | 'PATCH' = 'POST';
    let body: unknown;

    switch (action.type) {
      case 'attempt':
        url = `/api/progress/${encodeURIComponent(action.lessonId)}/attempt`;
        body = action.payload;
        break;
      case 'complete':
        url = `/api/progress/${encodeURIComponent(action.lessonId)}/complete`;
        body = action.payload;
        break;
      case 'hint':
        url = `/api/hints/${encodeURIComponent(action.lessonId)}/${action.level}`;
        body = {};
        break;
      case 'profile':
        url = '/api/me';
        method = 'PATCH';
        body = action.payload;
        break;
    }

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (response.status === 401) {
      // User is no longer authenticated; drop action cleanly
      return { ok: true };
    }

    if (response.status >= 500 || response.status === 429) {
      return { ok: false, networkError: true };
    }

    if (!response.ok) {
      // Permanent 4xx error (e.g. validation or already insufficient) — do not retry infinitely
      return { ok: true };
    }

    const data = (await response.json()) as { snapshot?: UserSnapshot };
    return { ok: true, snapshot: data.snapshot };
  } catch {
    return { ok: false, networkError: true };
  }
}

/**
 * Sends a single mutation immediately; if offline/5xx, enqueues it in localStorage
 * for automatic retry when connectivity returns (NX-05, NX-08).
 */
export async function sendOrQueueSyncAction(
  actionInput: SyncActionInput,
): Promise<SyncActionResult> {
  const fullAction = {
    ...actionInput,
    id: createActionId(),
    createdAt: new Date().toISOString(),
  } as SyncAction;

  const result = await executeSyncAction(fullAction);
  if (!result.ok && result.networkError) {
    const existing = loadSyncQueue();
    saveSyncQueue([...existing, fullAction]);
  }
  return result;
}

/**
 * Replays queued mutations in FIFO order. Stops at first network error and preserves remaining items.
 */
export async function flushSyncQueue(): Promise<{
  flushedCount: number;
  remainingCount: number;
  latestSnapshot: UserSnapshot | null;
}> {
  const queue = loadSyncQueue();
  if (queue.length === 0) {
    return { flushedCount: 0, remainingCount: 0, latestSnapshot: null };
  }

  let flushedCount = 0;
  let latestSnapshot: UserSnapshot | null = null;
  const remaining: SyncAction[] = [];

  for (let i = 0; i < queue.length; i += 1) {
    const item = queue[i]!;
    const res = await executeSyncAction(item);
    if (!res.ok && res.networkError) {
      remaining.push(...queue.slice(i));
      break;
    }
    flushedCount += 1;
    if (res.snapshot) {
      latestSnapshot = res.snapshot;
    }
  }

  saveSyncQueue(remaining);
  return {
    flushedCount,
    remainingCount: remaining.length,
    latestSnapshot,
  };
}
