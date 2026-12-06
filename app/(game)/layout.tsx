import type { ReactNode } from 'react';
import { AccountSyncBridge } from '@/components/game/AccountSyncBridge';

export default function GameLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AccountSyncBridge />
      {children}
    </>
  );
}
