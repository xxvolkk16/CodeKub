'use client';

import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { UserSnapshot } from '@/lib/server/gameRepository';
import { useGameStore } from '@/lib/store/gameStore';
import { flushSyncQueue, loadSyncQueue } from '@/lib/store/syncQueue';

interface MeResponse {
  authenticated: boolean;
  snapshot: UserSnapshot | null;
}

export async function fetchMeSnapshot(): Promise<MeResponse> {
  const res = await fetch('/api/me', { cache: 'no-store' });
  if (!res.ok) {
    return { authenticated: false, snapshot: null };
  }
  return (await res.json()) as MeResponse;
}

/**
 * Builds the guest merge payload from current local Zustand store.
 */
export function buildGuestMergePayload() {
  const state = useGameStore.getState();
  return {
    lessonProgress: state.lessonProgress,
    profile: state.profile,
    streak: {
      current: state.streak.current,
      longest: state.streak.longest,
      lastActiveDate: state.streak.lastActiveDate,
      freezes: state.streak.freezes,
      milestonesClaimed: state.streak.claimedMilestones,
    },
    timezone: state.timezone,
    bossProjects: state.bossProjects,
  };
}

export function hasLocalGuestDataToMerge(): boolean {
  const state = useGameStore.getState();
  return (
    Object.keys(state.lessonProgress).length > 0 ||
    state.profile.onboardingCompleted ||
    Object.keys(state.bossProjects).length > 0
  );
}

/**
 * Syncs authenticated user state on mount and flushes queued offline mutations on reconnect.
 */
export function AccountSyncBridge() {
  const queryClient = useQueryClient();
  const hasHydrated = useGameStore((s) => s.hasHydrated);
  const mergedForUserId = useGameStore((s) => s.mergedForUserId);
  const hydrateFromServerSnapshot = useGameStore((s) => s.hydrateFromServerSnapshot);
  const clearAuthUser = useGameStore((s) => s.clearAuthUser);
  const markMergedForUser = useGameStore((s) => s.markMergedForUser);
  const setSyncStatus = useGameStore((s) => s.setSyncStatus);

  const mergingRef = useRef<string | null>(null);

  const { data } = useQuery({
    queryKey: ['me'],
    queryFn: fetchMeSnapshot,
    enabled: hasHydrated,
    staleTime: 15_000,
  });

  useEffect(() => {
    if (!hasHydrated || !data) return;

    if (!data.authenticated || !data.snapshot) {
      clearAuthUser();
      return;
    }

    const userId = data.snapshot.user.id;
    let cancelled = false;

    async function syncSession(initialSnapshot: UserSnapshot) {
      // Step 1: If local Guest store has unmerged data for a fresh login, merge into account first
      if (
        mergedForUserId !== userId &&
        mergingRef.current !== userId &&
        hasLocalGuestDataToMerge()
      ) {
        mergingRef.current = userId;
        setSyncStatus('syncing');
        try {
          const mergeRes = await fetch('/api/guest/merge', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(buildGuestMergePayload()),
          });
          if (!cancelled && mergeRes.ok) {
            const mergeData = (await mergeRes.json()) as { snapshot?: UserSnapshot };
            markMergedForUser(userId);
            if (mergeData.snapshot) {
              hydrateFromServerSnapshot(mergeData.snapshot);
              queryClient.setQueryData<MeResponse>(['me'], {
                authenticated: true,
                snapshot: mergeData.snapshot,
              });
              setSyncStatus('synced');
              mergingRef.current = null;
              return;
            }
          }
        } catch {
          // Will retry on next mount / reconnect
        } finally {
          mergingRef.current = null;
        }
      } else if (mergedForUserId !== userId) {
        markMergedForUser(userId);
      }

      if (cancelled) return;

      // Step 2: Flush any pending offline queue actions before hydrating final truth
      if (loadSyncQueue().length > 0) {
        setSyncStatus('syncing');
        const flushed = await flushSyncQueue();
        if (cancelled) return;
        if (flushed.latestSnapshot) {
          hydrateFromServerSnapshot(flushed.latestSnapshot);
          queryClient.setQueryData<MeResponse>(['me'], {
            authenticated: true,
            snapshot: flushed.latestSnapshot,
          });
          setSyncStatus(flushed.remainingCount > 0 ? 'offline_queued' : 'synced');
          return;
        }
        if (flushed.remainingCount > 0) {
          setSyncStatus('offline_queued');
        }
      }

      // Step 3: Hydrate store from authoritative server snapshot
      hydrateFromServerSnapshot(initialSnapshot);
      setSyncStatus('synced');
    }

    void syncSession(data.snapshot);

    return () => {
      cancelled = true;
    };
  }, [
    hasHydrated,
    data,
    mergedForUserId,
    clearAuthUser,
    hydrateFromServerSnapshot,
    markMergedForUser,
    queryClient,
    setSyncStatus,
  ]);

  // Listen for browser reconnect events to replay offline queue automatically (NX-08)
  useEffect(() => {
    const handleOnline = () => {
      const authUser = useGameStore.getState().authUser;
      if (!authUser) return;
      if (loadSyncQueue().length === 0) return;

      setSyncStatus('syncing');
      void flushSyncQueue().then((res) => {
        if (res.latestSnapshot) {
          hydrateFromServerSnapshot(res.latestSnapshot);
          queryClient.setQueryData<MeResponse>(['me'], {
            authenticated: true,
            snapshot: res.latestSnapshot,
          });
        }
        setSyncStatus(res.remainingCount > 0 ? 'offline_queued' : 'synced');
      });
    };

    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [hydrateFromServerSnapshot, queryClient, setSyncStatus]);

  return null;
}
