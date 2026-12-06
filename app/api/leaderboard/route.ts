import { NextResponse } from 'next/server';
import { getLeaderboardOnServer } from '@/lib/server/gameService';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const scope = url.searchParams.get('scope') ?? 'weekly';
  const rows = await getLeaderboardOnServer(10);

  return NextResponse.json({ scope, rows }, { status: 200 });
}
