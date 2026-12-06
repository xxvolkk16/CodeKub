import { redirect } from 'next/navigation';
import { LoginClient } from '@/components/game/LoginClient';
import {
  getAuthenticatedUserId,
  isDevAuthEnabled,
  isGoogleAuthEnabled,
  isMagicLinkEnabled,
} from '@/lib/auth/auth';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const userId = await getAuthenticatedUserId();
  if (userId) {
    redirect('/map');
  }

  return (
    <LoginClient
      googleEnabled={isGoogleAuthEnabled()}
      magicLinkEnabled={isMagicLinkEnabled()}
      devAuthEnabled={isDevAuthEnabled()}
    />
  );
}
