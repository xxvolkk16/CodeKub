import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth/auth';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rateLimit';
import { getGameRepository } from '@/lib/server/gameRepository';
import { profilePatchSchema, updateUserProfileOnServer } from '@/lib/server/gameService';

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ authenticated: false, snapshot: null }, { status: 200 });
  }

  const repo = getGameRepository();
  const snapshot = await repo.getUserSnapshot(userId);
  if (!snapshot) {
    return NextResponse.json({ authenticated: false, snapshot: null }, { status: 200 });
  }

  return NextResponse.json({ authenticated: true, snapshot }, { status: 200 });
}

export async function PATCH(request: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const rl = await checkRateLimit('profile', getClientIdentifier(request, userId));
  if (!rl.allowed) {
    return NextResponse.json({ error: 'rate_limited', resetAt: rl.resetAt }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = profilePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'validation_failed', issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const snapshot = await updateUserProfileOnServer(userId, parsed.data);
  if (!snapshot) {
    return NextResponse.json({ error: 'user_not_found' }, { status: 404 });
  }

  return NextResponse.json({ snapshot }, { status: 200 });
}
