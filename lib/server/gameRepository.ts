import { Prisma } from '@prisma/client';
import { isDatabaseConfigured, prisma } from '@/lib/db/prisma';
import { BADGE_DEFINITIONS } from '@/lib/game/badges';
import { STARTING_GUEST_COINS } from '@/lib/game/rewards';

export interface NotificationPrefs {
  enabled: boolean;
  channel: 'web' | 'email' | 'line';
  time: string; // HH:mm
  maxPerDay: number; // default <= 1 per FX-25
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: false,
  channel: 'email',
  time: '19:00',
  maxPerDay: 1,
};

export interface StoredUser {
  id: string;
  email: string;
  username: string | null;
  displayName: string;
  avatar: string;
  xp: number;
  level: number;
  coins: number;
  goal: string | null;
  dailyMinutes: number;
  experience: string | null;
  onboardingCompleted: boolean;
  timezone: string;
  notificationPrefs: NotificationPrefs;
  leaderboardOptOut: boolean;
}

export interface StoredStreak {
  current: number;
  longest: number;
  lastActiveDate: string | null;
  freezes: number;
  milestonesClaimed: number[];
}

export interface StoredLessonProgress {
  lessonId: string;
  status: 'in_progress' | 'completed';
  attempts: number;
  hintsUsed: number;
  stars: 0 | 1 | 2 | 3;
  lastCode: Record<string, string> | null;
  completedAt: string | null;
}

export interface StoredProject {
  lessonId: string;
  worldId: string;
  title: string;
  files: Record<string, string>;
  updatedAt: string;
}

export interface UserSnapshot {
  user: StoredUser;
  streak: StoredStreak;
  progress: Record<string, StoredLessonProgress>;
  earnedBadges: string[];
  projects: Record<string, StoredProject>;
}

export interface XPEventInput {
  userId: string;
  source: 'lesson' | 'review' | 'streak_milestone' | 'hint_spend' | 'freeze_spend';
  refId: string;
  xp: number;
  coins: number;
}

export interface LeaderboardRow {
  userId: string;
  displayName: string;
  avatar: string;
  xp: number;
  level: number;
}

export interface GameRepository {
  ensureUserByEmail(email: string, displayName?: string): Promise<StoredUser>;
  getUserSnapshot(userId: string): Promise<UserSnapshot | null>;
  updateUserFields(
    userId: string,
    patch: Partial<{
      displayName: string;
      username: string | null;
      avatar: string;
      xp: number;
      level: number;
      coins: number;
      goal: string | null;
      dailyMinutes: number;
      experience: string | null;
      onboardingCompleted: boolean;
      timezone: string;
      notificationPrefs: NotificationPrefs;
      leaderboardOptOut: boolean;
    }>,
  ): Promise<StoredUser>;
  upsertStreak(userId: string, streak: StoredStreak): Promise<StoredStreak>;
  upsertLessonProgress(userId: string, record: StoredLessonProgress): Promise<StoredLessonProgress>;
  /**
   * Atomically inserts an XPEvent guarded by unique (userId, source, refId).
   * Returns `true` if newly inserted, `false` if already claimed (idempotent).
   */
  recordIdempotentXPEvent(event: XPEventInput): Promise<boolean>;
  hasXPEvent(userId: string, source: XPEventInput['source'], refId: string): Promise<boolean>;
  awardBadges(userId: string, badgeIds: string[]): Promise<string[]>;
  upsertProject(userId: string, project: StoredProject): Promise<StoredProject>;
  getWeeklyLeaderboard(limit: number): Promise<LeaderboardRow[]>;
}

function parseNotificationPrefs(raw: unknown): NotificationPrefs {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_NOTIFICATION_PREFS };
  const obj = raw as Record<string, unknown>;
  const channel =
    obj.channel === 'web' || obj.channel === 'email' || obj.channel === 'line'
      ? obj.channel
      : DEFAULT_NOTIFICATION_PREFS.channel;
  const maxPerDay =
    typeof obj.maxPerDay === 'number' && obj.maxPerDay >= 1 && obj.maxPerDay <= 3
      ? Math.floor(obj.maxPerDay)
      : 1;
  return {
    enabled: Boolean(obj.enabled),
    channel,
    time: typeof obj.time === 'string' && /^\d{2}:\d{2}$/.test(obj.time) ? obj.time : '19:00',
    maxPerDay,
  };
}

function parseCodeRecord(raw: unknown): Record<string, string> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string') out[k] = v;
  }
  return out;
}

function clampStars(stars: number): 0 | 1 | 2 | 3 {
  if (stars >= 3) return 3;
  if (stars === 2) return 2;
  if (stars === 1) return 1;
  return 0;
}

function mapPrismaUser(row: {
  id: string;
  email: string | null;
  username: string | null;
  displayName: string | null;
  name: string | null;
  avatar: string;
  xp: number;
  level: number;
  coins: number;
  goal: string | null;
  dailyMinutes: number;
  experience: string | null;
  onboardingCompleted: boolean;
  timezone: string;
  notificationPrefs: unknown;
  leaderboardOptOut: boolean;
}): StoredUser {
  const email = row.email ?? `${row.id}@codekub.local`;
  const fallbackName = email.split('@')[0] ?? 'นักผจญภัย';
  return {
    id: row.id,
    email,
    username: row.username,
    displayName: row.displayName ?? row.name ?? fallbackName,
    avatar: row.avatar,
    xp: row.xp,
    level: row.level,
    coins: row.coins,
    goal: row.goal,
    dailyMinutes: row.dailyMinutes,
    experience: row.experience,
    onboardingCompleted: row.onboardingCompleted,
    timezone: row.timezone,
    notificationPrefs: parseNotificationPrefs(row.notificationPrefs),
    leaderboardOptOut: row.leaderboardOptOut,
  };
}

// ============================================================================
// Prisma PostgreSQL Repository (Neon / Supabase)
// ============================================================================

export class PrismaGameRepository implements GameRepository {
  async ensureUserByEmail(email: string, displayName?: string): Promise<StoredUser> {
    const normalized = email.trim().toLowerCase();
    const defaultName = displayName?.trim() || normalized.split('@')[0] || 'นักผจญภัย';

    const user = await prisma.user.upsert({
      where: { email: normalized },
      update: {},
      create: {
        email: normalized,
        name: defaultName,
        displayName: defaultName,
        coins: STARTING_GUEST_COINS,
        notificationPrefs: DEFAULT_NOTIFICATION_PREFS as unknown as Prisma.InputJsonValue,
        streak: {
          create: {
            current: 0,
            longest: 0,
            lastActiveDate: null,
            freezes: 0,
            milestonesClaimed: [],
          },
        },
      },
    });

    await prisma.streak.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        current: 0,
        longest: 0,
        lastActiveDate: null,
        freezes: 0,
        milestonesClaimed: [],
      },
    });

    return mapPrismaUser(user);
  }

  async getUserSnapshot(userId: string): Promise<UserSnapshot | null> {
    const row = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        streak: true,
        lessonProgress: true,
        badges: true,
        projects: true,
      },
    });
    if (!row) return null;

    const progress: Record<string, StoredLessonProgress> = {};
    for (const p of row.lessonProgress) {
      progress[p.lessonId] = {
        lessonId: p.lessonId,
        status: p.status === 'completed' ? 'completed' : 'in_progress',
        attempts: p.attempts,
        hintsUsed: p.hintsUsed,
        stars: clampStars(p.stars),
        lastCode: parseCodeRecord(p.lastCode),
        completedAt: p.completedAt ? p.completedAt.toISOString() : null,
      };
    }

    const projects: Record<string, StoredProject> = {};
    for (const proj of row.projects) {
      projects[proj.lessonId] = {
        lessonId: proj.lessonId,
        worldId: proj.worldId,
        title: proj.title,
        files: parseCodeRecord(proj.files) ?? {},
        updatedAt: proj.updatedAt.toISOString(),
      };
    }

    return {
      user: mapPrismaUser(row),
      streak: row.streak
        ? {
            current: row.streak.current,
            longest: row.streak.longest,
            lastActiveDate: row.streak.lastActiveDate,
            freezes: row.streak.freezes,
            milestonesClaimed: row.streak.milestonesClaimed,
          }
        : {
            current: 0,
            longest: 0,
            lastActiveDate: null,
            freezes: 0,
            milestonesClaimed: [],
          },
      progress,
      earnedBadges: row.badges.map((b) => b.badgeId),
      projects,
    };
  }

  async updateUserFields(
    userId: string,
    patch: Partial<{
      displayName: string;
      username: string | null;
      avatar: string;
      xp: number;
      level: number;
      coins: number;
      goal: string | null;
      dailyMinutes: number;
      experience: string | null;
      onboardingCompleted: boolean;
      timezone: string;
      notificationPrefs: NotificationPrefs;
      leaderboardOptOut: boolean;
    }>,
  ): Promise<StoredUser> {
    const data: Prisma.UserUpdateInput = {};
    if (patch.displayName !== undefined) {
      data.displayName = patch.displayName;
      data.name = patch.displayName;
    }
    if (patch.username !== undefined) data.username = patch.username;
    if (patch.avatar !== undefined) data.avatar = patch.avatar;
    if (patch.xp !== undefined) data.xp = patch.xp;
    if (patch.level !== undefined) data.level = patch.level;
    if (patch.coins !== undefined) data.coins = patch.coins;
    if (patch.goal !== undefined) data.goal = patch.goal;
    if (patch.dailyMinutes !== undefined) data.dailyMinutes = patch.dailyMinutes;
    if (patch.experience !== undefined) data.experience = patch.experience;
    if (patch.onboardingCompleted !== undefined)
      data.onboardingCompleted = patch.onboardingCompleted;
    if (patch.timezone !== undefined) data.timezone = patch.timezone;
    if (patch.notificationPrefs !== undefined) {
      data.notificationPrefs = patch.notificationPrefs as unknown as Prisma.InputJsonValue;
    }
    if (patch.leaderboardOptOut !== undefined) data.leaderboardOptOut = patch.leaderboardOptOut;

    const updated = await prisma.user.update({
      where: { id: userId },
      data,
    });
    return mapPrismaUser(updated);
  }

  async upsertStreak(userId: string, streak: StoredStreak): Promise<StoredStreak> {
    const saved = await prisma.streak.upsert({
      where: { userId },
      update: {
        current: streak.current,
        longest: streak.longest,
        lastActiveDate: streak.lastActiveDate,
        freezes: streak.freezes,
        milestonesClaimed: streak.milestonesClaimed,
      },
      create: {
        userId,
        current: streak.current,
        longest: streak.longest,
        lastActiveDate: streak.lastActiveDate,
        freezes: streak.freezes,
        milestonesClaimed: streak.milestonesClaimed,
      },
    });

    return {
      current: saved.current,
      longest: saved.longest,
      lastActiveDate: saved.lastActiveDate,
      freezes: saved.freezes,
      milestonesClaimed: saved.milestonesClaimed,
    };
  }

  async upsertLessonProgress(
    userId: string,
    record: StoredLessonProgress,
  ): Promise<StoredLessonProgress> {
    const saved = await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId: record.lessonId } },
      update: {
        status: record.status,
        attempts: record.attempts,
        hintsUsed: record.hintsUsed,
        stars: record.stars,
        lastCode:
          record.lastCode !== null ? (record.lastCode as Prisma.InputJsonValue) : Prisma.JsonNull,
        completedAt: record.completedAt ? new Date(record.completedAt) : null,
      },
      create: {
        userId,
        lessonId: record.lessonId,
        status: record.status,
        attempts: record.attempts,
        hintsUsed: record.hintsUsed,
        stars: record.stars,
        lastCode:
          record.lastCode !== null ? (record.lastCode as Prisma.InputJsonValue) : Prisma.JsonNull,
        completedAt: record.completedAt ? new Date(record.completedAt) : null,
      },
    });

    return {
      lessonId: saved.lessonId,
      status: saved.status === 'completed' ? 'completed' : 'in_progress',
      attempts: saved.attempts,
      hintsUsed: saved.hintsUsed,
      stars: clampStars(saved.stars),
      lastCode: parseCodeRecord(saved.lastCode),
      completedAt: saved.completedAt ? saved.completedAt.toISOString() : null,
    };
  }

  async recordIdempotentXPEvent(event: XPEventInput): Promise<boolean> {
    try {
      await prisma.xPEvent.create({
        data: {
          userId: event.userId,
          source: event.source,
          refId: event.refId,
          xp: event.xp,
          coins: event.coins,
        },
      });
      return true;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return false;
      }
      throw error;
    }
  }

  async hasXPEvent(
    userId: string,
    source: XPEventInput['source'],
    refId: string,
  ): Promise<boolean> {
    const found = await prisma.xPEvent.findUnique({
      where: { userId_source_refId: { userId, source, refId } },
      select: { id: true },
    });
    return Boolean(found);
  }

  async awardBadges(userId: string, badgeIds: string[]): Promise<string[]> {
    const newlyAwarded: string[] = [];
    for (const badgeId of badgeIds) {
      const def = BADGE_DEFINITIONS.find((b) => b.id === badgeId);
      if (!def) continue;

      // Ensure Badge catalog row exists even before manual seed
      await prisma.badge.upsert({
        where: { id: def.id },
        update: {},
        create: {
          id: def.id,
          name: def.nameTh,
          description: def.descriptionTh,
          icon: def.icon,
          criteria: def.criteria as unknown as Prisma.InputJsonValue,
        },
      });

      try {
        await prisma.userBadge.create({
          data: { userId, badgeId },
        });
        newlyAwarded.push(badgeId);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          continue;
        }
        throw error;
      }
    }
    return newlyAwarded;
  }

  async upsertProject(userId: string, project: StoredProject): Promise<StoredProject> {
    const saved = await prisma.project.upsert({
      where: { userId_lessonId: { userId, lessonId: project.lessonId } },
      update: {
        worldId: project.worldId,
        title: project.title,
        files: project.files as Prisma.InputJsonValue,
      },
      create: {
        userId,
        worldId: project.worldId,
        lessonId: project.lessonId,
        title: project.title,
        files: project.files as Prisma.InputJsonValue,
      },
    });

    return {
      lessonId: saved.lessonId,
      worldId: saved.worldId,
      title: saved.title,
      files: parseCodeRecord(saved.files) ?? {},
      updatedAt: saved.updatedAt.toISOString(),
    };
  }

  async getWeeklyLeaderboard(limit: number): Promise<LeaderboardRow[]> {
    const users = await prisma.user.findMany({
      where: { leaderboardOptOut: false },
      orderBy: [{ xp: 'desc' }, { updatedAt: 'asc' }],
      take: limit,
      select: {
        id: true,
        displayName: true,
        name: true,
        email: true,
        avatar: true,
        xp: true,
        level: true,
      },
    });

    return users.map((u) => ({
      userId: u.id,
      displayName: u.displayName ?? u.name ?? u.email?.split('@')[0] ?? 'นักผจญภัย',
      avatar: u.avatar,
      xp: u.xp,
      level: u.level,
    }));
  }
}

// ============================================================================
// In-Memory Repository (Unit tests & CI fallback when DATABASE_URL is unset)
// ============================================================================

export class MemoryGameRepository implements GameRepository {
  private users = new Map<string, StoredUser>();
  private emailToId = new Map<string, string>();
  private streaks = new Map<string, StoredStreak>();
  private progress = new Map<string, Map<string, StoredLessonProgress>>();
  private xpEventKeys = new Set<string>();
  private badges = new Map<string, Set<string>>();
  private projects = new Map<string, Map<string, StoredProject>>();

  reset(): void {
    this.users.clear();
    this.emailToId.clear();
    this.streaks.clear();
    this.progress.clear();
    this.xpEventKeys.clear();
    this.badges.clear();
    this.projects.clear();
  }

  async ensureUserByEmail(email: string, displayName?: string): Promise<StoredUser> {
    const normalized = email.trim().toLowerCase();
    const existingId = this.emailToId.get(normalized);
    if (existingId) {
      const existing = this.users.get(existingId);
      if (existing) return { ...existing };
    }

    const id = `mem_${Buffer.from(normalized).toString('base64url').slice(0, 16)}`;
    const user: StoredUser = {
      id,
      email: normalized,
      username: null,
      displayName: displayName?.trim() || normalized.split('@')[0] || 'นักผจญภัย',
      avatar: 'builder-cat',
      xp: 0,
      level: 1,
      coins: STARTING_GUEST_COINS,
      goal: null,
      dailyMinutes: 10,
      experience: null,
      onboardingCompleted: false,
      timezone: 'Asia/Bangkok',
      notificationPrefs: { ...DEFAULT_NOTIFICATION_PREFS },
      leaderboardOptOut: false,
    };
    this.users.set(id, user);
    this.emailToId.set(normalized, id);
    this.streaks.set(id, {
      current: 0,
      longest: 0,
      lastActiveDate: null,
      freezes: 0,
      milestonesClaimed: [],
    });
    return { ...user };
  }

  async getUserSnapshot(userId: string): Promise<UserSnapshot | null> {
    const user = this.users.get(userId);
    if (!user) return null;
    const userProgress = this.progress.get(userId) ?? new Map<string, StoredLessonProgress>();
    const userProjects = this.projects.get(userId) ?? new Map<string, StoredProject>();
    return {
      user: { ...user, notificationPrefs: { ...user.notificationPrefs } },
      streak: {
        ...(this.streaks.get(userId) ?? {
          current: 0,
          longest: 0,
          lastActiveDate: null,
          freezes: 0,
          milestonesClaimed: [],
        }),
      },
      progress: Object.fromEntries(userProgress.entries()),
      earnedBadges: [...(this.badges.get(userId) ?? new Set<string>())],
      projects: Object.fromEntries(userProjects.entries()),
    };
  }

  async updateUserFields(
    userId: string,
    patch: Partial<{
      displayName: string;
      username: string | null;
      avatar: string;
      xp: number;
      level: number;
      coins: number;
      goal: string | null;
      dailyMinutes: number;
      experience: string | null;
      onboardingCompleted: boolean;
      timezone: string;
      notificationPrefs: NotificationPrefs;
      leaderboardOptOut: boolean;
    }>,
  ): Promise<StoredUser> {
    const existing = this.users.get(userId);
    if (!existing) throw new Error(`User not found: ${userId}`);
    const next: StoredUser = {
      ...existing,
      ...patch,
      notificationPrefs: patch.notificationPrefs
        ? { ...patch.notificationPrefs }
        : existing.notificationPrefs,
    };
    this.users.set(userId, next);
    return { ...next };
  }

  async upsertStreak(userId: string, streak: StoredStreak): Promise<StoredStreak> {
    const next: StoredStreak = {
      ...streak,
      milestonesClaimed: [...streak.milestonesClaimed],
    };
    this.streaks.set(userId, next);
    return { ...next };
  }

  async upsertLessonProgress(
    userId: string,
    record: StoredLessonProgress,
  ): Promise<StoredLessonProgress> {
    let map = this.progress.get(userId);
    if (!map) {
      map = new Map<string, StoredLessonProgress>();
      this.progress.set(userId, map);
    }
    const copy: StoredLessonProgress = {
      ...record,
      lastCode: record.lastCode ? { ...record.lastCode } : null,
    };
    map.set(record.lessonId, copy);
    return copy;
  }

  async recordIdempotentXPEvent(event: XPEventInput): Promise<boolean> {
    const key = `${event.userId}::${event.source}::${event.refId}`;
    if (this.xpEventKeys.has(key)) return false;
    this.xpEventKeys.add(key);
    return true;
  }

  async hasXPEvent(
    userId: string,
    source: XPEventInput['source'],
    refId: string,
  ): Promise<boolean> {
    return this.xpEventKeys.has(`${userId}::${source}::${refId}`);
  }

  async awardBadges(userId: string, badgeIds: string[]): Promise<string[]> {
    let set = this.badges.get(userId);
    if (!set) {
      set = new Set<string>();
      this.badges.set(userId, set);
    }
    const newly: string[] = [];
    for (const id of badgeIds) {
      if (!set.has(id)) {
        set.add(id);
        newly.push(id);
      }
    }
    return newly;
  }

  async upsertProject(userId: string, project: StoredProject): Promise<StoredProject> {
    let map = this.projects.get(userId);
    if (!map) {
      map = new Map<string, StoredProject>();
      this.projects.set(userId, map);
    }
    const copy: StoredProject = { ...project, files: { ...project.files } };
    map.set(project.lessonId, copy);
    return copy;
  }

  async getWeeklyLeaderboard(limit: number): Promise<LeaderboardRow[]> {
    return [...this.users.values()]
      .filter((u) => !u.leaderboardOptOut)
      .sort((a, b) => b.xp - a.xp)
      .slice(0, limit)
      .map((u) => ({
        userId: u.id,
        displayName: u.displayName,
        avatar: u.avatar,
        xp: u.xp,
        level: u.level,
      }));
  }
}

const globalRepoHolder = globalThis as unknown as {
  __codekubPrismaRepo?: PrismaGameRepository;
  __codekubMemoryRepo?: MemoryGameRepository;
};

export function getGameRepository(): GameRepository {
  if (isDatabaseConfigured()) {
    globalRepoHolder.__codekubPrismaRepo ??= new PrismaGameRepository();
    return globalRepoHolder.__codekubPrismaRepo;
  }
  globalRepoHolder.__codekubMemoryRepo ??= new MemoryGameRepository();
  return globalRepoHolder.__codekubMemoryRepo;
}
