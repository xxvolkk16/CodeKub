import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth/auth';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rateLimit';
import { completeLessonOnServer, completePayloadSchema } from '@/lib/server/gameService';

export async function POST(request: Request, context: { params: Promise<{ lessonId: string }> }) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const rl = await checkRateLimit('complete', getClientIdentifier(request, userId));
  if (!rl.allowed) {
    return NextResponse.json({ error: 'rate_limited', resetAt: rl.resetAt }, { status: 429 });
  }

  const { lessonId } = await context.params;
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = completePayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'validation_failed', issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const result = await completeLessonOnServer(userId, lessonId, parsed.data);
  if ('error' in result) {
    const status = result.error === 'answer_invalid' ? 422 : 404;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json(result, { status: 200 });
}
