import React, { createContext, useContext, type PropsWithChildren } from 'react';

import {
  keepAccount,
  loadKeptAccount,
  observeAuthState,
  prepareAccount,
  type SessionUser,
} from '../services/authService';
import type { AccountView } from '../shared';
import type { AppUserIdentity } from '../types/user';

/** `needsRetry`: signed in, but the account document could not be prepared yet. */
export type AccountState = 'none' | 'preparing' | 'ready' | 'needsRetry';

type AuthContextValue = {
  isAuthenticated: boolean;
  isInitializing: boolean;
  user: AppUserIdentity | null;
  /** What this person may do. Null until the account is ready. */
  account: AccountView | null;
  accountState: AccountState;
  /** Asks the backend again. Use after a retry, a verified email or a changed plan. */
  refreshAccount: () => Promise<void>;
  /** For calls that already return the new account. */
  setAccount: (account: AccountView) => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = React.useState<SessionUser | null>(null);
  const [isInitializing, setIsInitializing] = React.useState(true);
  const [account, setAccount] = React.useState<AccountView | null>(null);
  const [accountState, setAccountState] = React.useState<AccountState>('none');
  const currentUserId = React.useRef<string | null>(null);

  const refreshAccount = React.useCallback(async () => {
    const userId = currentUserId.current;
    if (!userId) {
      return;
    }
    setAccountState((state) => (state === 'ready' ? state : 'preparing'));
    try {
      const next = await prepareAccount();
      // A slow answer for someone who has since signed out must not reach the next person.
      if (currentUserId.current === userId) {
        setAccount(next);
        setAccountState('ready');
      }
    } catch {
      if (currentUserId.current === userId) {
        setAccountState((state) => (state === 'ready' ? state : 'needsRetry'));
      }
    }
  }, []);

  React.useEffect(
    () =>
      observeAuthState((next) => {
        const changedPerson = currentUserId.current !== (next?.id ?? null);
        currentUserId.current = next?.id ?? null;
        setSession(next);
        setIsInitializing(false);
        if (changedPerson) {
          setAccount(null);
          setAccountState(next ? 'preparing' : 'none');
          void (next ? loadKeptAccount(next.id) : keepAccount(null)).then((kept) => {
            if (kept && currentUserId.current === next?.id) {
              // The backend may have been faster. Its answer is newer.
              setAccount((now) => now ?? kept);
              setAccountState('ready');
            }
          });
          void refreshAccount();
        }
      }),
    [refreshAccount]
  );

  React.useEffect(() => {
    if (account) {
      void keepAccount(account);
    }
  }, [account]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: session !== null,
      isInitializing,
      user: session && { ...session, displayInfo: account?.username ?? '' },
      account,
      accountState,
      refreshAccount,
      setAccount,
    }),
    [account, accountState, isInitializing, refreshAccount, session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
