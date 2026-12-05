export const AUTOSAVE_DEBOUNCE_MS = 2_000;
const DRAFT_KEY_PREFIX = 'codequest:draft:';
const LAST_LESSON_KEY = 'codequest:last-lesson';

export interface LessonDraft {
  files?: Record<string, string>;
  selectedOptionId?: string | null;
  blocksOrder?: string[];
  fillAnswers?: Record<string, string>;
  updatedAt: number;
}

export interface LastVisitedLesson {
  lessonId: string;
  title: string;
  updatedAt: number;
}

function isStorageAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadLessonDraft(lessonId: string): LessonDraft | null {
  if (!isStorageAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(`${DRAFT_KEY_PREFIX}${lessonId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LessonDraft;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLessonDraft(lessonId: string, draft: Omit<LessonDraft, 'updatedAt'>): void {
  if (!isStorageAvailable()) return;
  try {
    const payload: LessonDraft = {
      ...draft,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(`${DRAFT_KEY_PREFIX}${lessonId}`, JSON.stringify(payload));
  } catch {
    // Gracefully ignore storage quota / private mode errors
  }
}

export function clearLessonDraft(lessonId: string): void {
  if (!isStorageAvailable()) return;
  try {
    window.localStorage.removeItem(`${DRAFT_KEY_PREFIX}${lessonId}`);
  } catch {
    // Ignore
  }
}

export function saveLastVisitedLesson(lessonId: string, title: string): void {
  if (!isStorageAvailable()) return;
  try {
    const payload: LastVisitedLesson = {
      lessonId,
      title,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(LAST_LESSON_KEY, JSON.stringify(payload));
  } catch {
    // Ignore
  }
}

export function loadLastVisitedLesson(): LastVisitedLesson | null {
  if (!isStorageAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(LAST_LESSON_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LastVisitedLesson;
    if (!parsed || typeof parsed.lessonId !== 'string' || typeof parsed.title !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
