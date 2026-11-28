import { createContext, useContext } from 'react';
import type { UserAccountSummary } from '../types/game.ts';

export interface AccountContextValue {
  account: UserAccountSummary | null;
  openRegisterModal: () => void;
  openAdminModal: () => void;
  signOutAccount: () => void;
  renamePlayer: (newName: string) => Promise<boolean>;
}

export const AccountContext = createContext<AccountContextValue>({
  account: null,
  openRegisterModal: () => {},
  openAdminModal: () => {},
  signOutAccount: () => {},
  renamePlayer: async () => false,
});

export function useAccount(): AccountContextValue {
  return useContext(AccountContext);
}
