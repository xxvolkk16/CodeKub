import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth/auth';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rateLimit';
import { guestMergePayloadSchema, mergeGuestProgressOnServer } from '@/lib/server/gameService';

export async function POST(request: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const rl = await checkRateLimit('merge', getClientIdentifier(request, userId));
  if (!rl.allowed) {
    return NextResponse.json({ error: 'rate_limited', resetAt: rl.resetAt }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = guestMergePayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'validation_failed', issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const result = await mergeGuestProgressOnServer(userId, parsed.data);
  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }

  return NextResponse.json(result, { status: 200 });
}
