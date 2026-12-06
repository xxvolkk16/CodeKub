import fs from 'node:fs';
import path from 'node:path';
import { notFound } from 'next/navigation';
import { LessonPreviewClient } from '@/components/game/LessonPreviewClient';
import { isDevAuthEnabled } from '@/lib/auth/auth';

export const dynamic = 'force-dynamic';

export default function LessonPreviewPage() {
  if (!isDevAuthEnabled()) {
    notFound();
  }

  const samplePath = path.join(process.cwd(), 'content/worlds/w0-intro/l01-first-sign.yaml');
  const sampleYaml = fs.existsSync(samplePath) ? fs.readFileSync(samplePath, 'utf8') : '';

  return <LessonPreviewClient sampleYaml={sampleYaml} />;
}
