import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { lessonSchema, type Lesson } from '../lib/content/schema';

const CONTENT_ROOT = path.resolve(process.cwd(), 'content/worlds');
const OUTPUT_FILE = path.resolve(process.cwd(), 'lib/content/generated/lessons.json');

async function collectYamlFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectYamlFiles(fullPath)));
    } else if (entry.isFile() && (entry.name.endsWith('.yaml') || entry.name.endsWith('.yml'))) {
      files.push(fullPath);
    }
  }

  return files.sort();
}

export async function buildLessonsContent(): Promise<Lesson[]> {
  const yamlFiles = await collectYamlFiles(CONTENT_ROOT);
  const lessons: Lesson[] = [];
  const seenIds = new Set<string>();

  for (const filePath of yamlFiles) {
    const raw = await readFile(filePath, 'utf-8');
    const parsed = parseYaml(raw) as unknown;
    const result = lessonSchema.safeParse(parsed);

    if (!result.success) {
      const relative = path.relative(process.cwd(), filePath);
      const issues = result.error.issues
        .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
        .join('\n');
      throw new Error(`Invalid lesson YAML in ${relative}:\n${issues}`);
    }

    if (seenIds.has(result.data.id)) {
      throw new Error(`Duplicate lesson id "${result.data.id}" in ${filePath}`);
    }
    seenIds.add(result.data.id);
    lessons.push(result.data);
  }

  lessons.sort((a, b) => (a.world !== b.world ? a.world - b.world : a.order - b.order));

  await mkdir(path.dirname(OUTPUT_FILE), { recursive: true });
  await writeFile(OUTPUT_FILE, `${JSON.stringify(lessons, null, 2)}\n`, 'utf-8');

  return lessons;
}

if (require.main === module) {
  buildLessonsContent()
    .then((lessons) => {
      console.log(`Built ${lessons.length} lessons → ${path.relative(process.cwd(), OUTPUT_FILE)}`);
    })
    .catch((err: unknown) => {
      console.error(err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
