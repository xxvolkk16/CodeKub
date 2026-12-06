import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth/auth';
import { getGameRepository } from '@/lib/server/gameRepository';

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const repo = getGameRepository();
  const snapshot = await repo.getUserSnapshot(userId);
  if (!snapshot) {
    return NextResponse.json({ error: 'user_not_found' }, { status: 404 });
  }

  return NextResponse.json(
    {
      progress: snapshot.progress,
      streak: snapshot.streak,
      earnedBadges: snapshot.earnedBadges,
      projects: snapshot.projects,
    },
    { status: 200 },
  );
}
