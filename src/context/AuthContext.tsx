import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { syncUserAccount, updatePreferredCurrency } from '../services/storageService';
import { Currency, UserPrivateInfo, UserPublicProfile } from '../types';
import { GmailAuthModal, StoredAccount } from '../components/GmailAuthModal';

const ACCOUNTS_KEY = 'framestage_gmail_accounts_v1';
const ACTIVE_UID_KEY = 'framestage_active_uid_v1';

interface AuthContextValue {
  user: StoredAccount | null;
  authReady: boolean;
  privateInfo: UserPrivateInfo | null;
  publicProfile: UserPublicProfile | null;
  currency: Currency;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
  setCurrency: (currency: Currency) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function loadAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

function saveAccounts(list: StoredAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [accounts, setAccounts] = useState<StoredAccount[]>(() => loadAccounts());
  const [user, setUser] = useState<StoredAccount | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [publicProfile, setPublicProfile] = useState<UserPublicProfile | null>(null);
  const [currency, setCurrencyState] = useState<Currency>('INR');
  const [modalOpen, setModalOpen] = useState(false);

  const loadAccountData = useCallback(async (acc: StoredAccount) => {
    const synced = await syncUserAccount({
      uid: acc.uid,
      email: acc.email,
      displayName: acc.displayName,
      photoURL: acc.photoURL,
    });
    setPrivateInfo(synced.privateInfo);
    setPublicProfile(synced.publicProfile);
    if (synced.privateInfo?.preferredCurrency) {
      setCurrencyState(synced.privateInfo.preferredCurrency);
    }
  }, []);

  useEffect(() => {
    const storedAccounts = loadAccounts();
    setAccounts(storedAccounts);
    let activeUid: string | null = null;
    try {
      activeUid = localStorage.getItem(ACTIVE_UID_KEY);
    } catch {
      activeUid = null;
    }
    const found = activeUid ? storedAccounts.find((a) => a.uid === activeUid) || null : null;
    if (found) {
      setUser(found);
      loadAccountData(found).finally(() => setAuthReady(true));
    } else {
      setAuthReady(true);
    }
  }, [loadAccountData]);

  const signInWithGoogle = useCallback(async () => {
    setModalOpen(true);
  }, []);

  const activateAccount = useCallback(
    async (acc: StoredAccount) => {
      setUser(acc);
      try {
        localStorage.setItem(ACTIVE_UID_KEY, acc.uid);
      } catch {
        // Ignore
      }
      await loadAccountData(acc);
      setModalOpen(false);
    },
    [loadAccountData]
  );

  const handleCreateOrSignIn = useCallback(
    async (email: string, displayName: string) => {
      const existing = accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
      if (existing) {
        await activateAccount(existing);
        return;
      }
      const uid = `u_${email.replace(/[^a-z0-9]/gi, '').slice(0, 16)}_${Date.now().toString(36).slice(-4)}`;
      const next: StoredAccount = {
        uid,
        email,
        displayName,
        photoURL: null,
        createdAt: new Date().toISOString(),
      };
      const updated = [next, ...accounts];
      setAccounts(updated);
      saveAccounts(updated);
      await activateAccount(next);
    },
    [accounts, activateAccount]
  );

  const handleRemoveAccount = useCallback(
    (uid: string) => {
      const updated = accounts.filter((a) => a.uid !== uid);
      setAccounts(updated);
      saveAccounts(updated);
      if (user?.uid === uid) {
        setUser(null);
        setPrivateInfo(null);
        setPublicProfile(null);
        try {
          localStorage.removeItem(ACTIVE_UID_KEY);
        } catch {
          // Ignore
        }
      }
    },
    [accounts, user]
  );

  const logOut = useCallback(async () => {
    setUser(null);
    setPrivateInfo(null);
    setPublicProfile(null);
    try {
      localStorage.removeItem(ACTIVE_UID_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const setCurrency = useCallback(
    async (next: Currency) => {
      setCurrencyState(next);
      if (user) {
        await updatePreferredCurrency(user.uid, next);
      }
    },
    [user]
  );

  const refreshProfile = useCallback(async () => {
    if (user) await loadAccountData(user);
  }, [user, loadAccountData]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        privateInfo,
        publicProfile,
        currency,
        signingIn: false,
        authError: null,
        signInWithGoogle,
        logOut,
        setCurrency,
        refreshProfile,
      }}
    >
      {children}
      <GmailAuthModal
        open={modalOpen}
        accounts={accounts}
        onClose={() => setModalOpen(false)}
        onSelectAccount={activateAccount}
        onCreateOrSignIn={handleCreateOrSignIn}
        onRemoveAccount={handleRemoveAccount}
      />
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
