import React, { useState } from 'react';
import { X, Mail, User as UserIcon, ArrowRight, Trash2 } from 'lucide-react';

export interface StoredAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  createdAt: string;
}

interface GmailAuthModalProps {
  open: boolean;
  accounts: StoredAccount[];
  onClose: () => void;
  onSelectAccount: (account: StoredAccount) => void;
  onCreateOrSignIn: (email: string, displayName: string) => void;
  onRemoveAccount: (uid: string) => void;
}

export const GmailAuthModal: React.FC<GmailAuthModalProps> = ({
  open,
  accounts,
  onClose,
  onSelectAccount,
  onCreateOrSignIn,
  onRemoveAccount,
}) => {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid Gmail address (e.g. yourname@gmail.com).');
      return;
    }
    const cleanName = displayName.trim() || cleanEmail.split('@')[0];
    setError('');
    onCreateOrSignIn(cleanEmail, cleanName);
    setEmail('');
    setDisplayName('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#141820] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-white/8">
          <div>
            <h2 className="font-display text-lg font-semibold">Sign in with Gmail</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Instant local account — saved directly in your browser
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Close sign in"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {accounts.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Saved accounts on this device
              </p>
              <div className="divide-y divide-neutral-100 dark:divide-white/6 rounded-xl border border-neutral-200 dark:border-white/10 overflow-hidden">
                {accounts.map((acc) => (
                  <div
                    key={acc.uid}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-neutral-50 dark:hover:bg-white/[0.04]"
                  >
                    <button
                      onClick={() => onSelectAccount(acc)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-lg bg-amber-500 text-[#0C0F14] font-display font-bold text-sm flex items-center justify-center shrink-0">
                        {acc.displayName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{acc.displayName}</p>
                        <p className="text-xs text-neutral-500 truncate">{acc.email}</p>
                      </div>
                    </button>
                    <button
                      onClick={() => onRemoveAccount(acc.uid)}
                      className="p-1.5 text-neutral-400 hover:text-rose-500 cursor-pointer shrink-0"
                      aria-label={`Remove ${acc.email}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {accounts.length > 0 && (
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 pt-1">
                Or create / add another Gmail account
              </p>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Gmail Address
              </span>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] focus:outline-none focus:border-amber-500"
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Your Name
              </span>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Display name"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] focus:outline-none focus:border-amber-500"
                />
              </div>
            </label>

            {error && <p className="text-xs text-rose-500">{error}</p>}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 transition-colors cursor-pointer"
            >
              Continue with Gmail
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-[11px] text-center text-neutral-500 leading-relaxed">
            No cloud billing required. Your account, channels, uploads, subscriptions, and monetization studio persist in browser storage.
          </p>
        </div>
      </div>
    </div>
  );
};
