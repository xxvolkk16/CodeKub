import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth/auth';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rateLimit';
import { unlockHintOnServer } from '@/lib/server/gameService';

export async function POST(
  request: Request,
  context: { params: Promise<{ lessonId: string; level: string }> },
) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const rl = await checkRateLimit('hint', getClientIdentifier(request, userId));
  if (!rl.allowed) {
    return NextResponse.json({ error: 'rate_limited', resetAt: rl.resetAt }, { status: 429 });
  }

  const { lessonId, level: rawLevel } = await context.params;
  const levelNum = Number(rawLevel);
  if (levelNum !== 1 && levelNum !== 2 && levelNum !== 3) {
    return NextResponse.json({ error: 'invalid_hint_level' }, { status: 400 });
  }

  const result = await unlockHintOnServer(userId, lessonId, levelNum);
  if (!result.ok) {
    const status = result.reason === 'insufficient_coins' ? 402 : 404;
    return NextResponse.json(result, { status });
  }

  return NextResponse.json(result, { status: 200 });
}
