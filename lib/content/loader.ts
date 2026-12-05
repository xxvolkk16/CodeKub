import rawLessons from './generated/lessons.json';
import { lessonsCollectionSchema, type Lesson } from './schema';

const validatedLessons: Lesson[] = lessonsCollectionSchema.parse(rawLessons);

const lessonsById = new Map<string, Lesson>(
  validatedLessons.map((lesson) => [lesson.id, lesson]),
);

export function getAllLessons(): Lesson[] {
  return validatedLessons;
}

export function getLessonById(id: string): Lesson | undefined {
  return lessonsById.get(id);
}

export function getLessonsByWorld(world: number): Lesson[] {
  return validatedLessons.filter((lesson) => lesson.world === world);
}

export function getNextLesson(currentId: string): Lesson | undefined {
  const index = validatedLessons.findIndex((lesson) => lesson.id === currentId);
  if (index === -1 || index + 1 >= validatedLessons.length) {
    return undefined;
  }
  return validatedLessons[index + 1];
}

export function getPreviousLesson(currentId: string): Lesson | undefined {
  const index = validatedLessons.findIndex((lesson) => lesson.id === currentId);
  if (index <= 0) {
    return undefined;
  }
  return validatedLessons[index - 1];
}
