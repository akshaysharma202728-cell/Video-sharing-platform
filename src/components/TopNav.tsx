import React, { useState, useRef, useEffect } from 'react';
import {
  LogOut,
  Plus,
  Moon,
  Sun,
  User as UserIcon,
  Tv,
  Upload,
  Wallet,
} from 'lucide-react';
import { AppRoute, Channel, Currency } from '../types';
import { useAuth } from '../context/AuthContext';

interface TopNavProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  userChannel: Channel | null;
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenUpload: () => void;
  onOpenCreateChannel: () => void;
  onOpenChannel: (channelId: string) => void;
}

const NAV_ITEMS: { id: AppRoute; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'reels', label: 'Reels' },
  { id: 'following', label: 'Following' },
  { id: 'library', label: 'Library' },
  { id: 'studio', label: 'Studio' },
];

export const TopNav: React.FC<TopNavProps> = ({
  route,
  onNavigate,
  userChannel,
  darkMode,
  onToggleTheme,
  onOpenUpload,
  onOpenCreateChannel,
  onOpenChannel,
}) => {
  const { user, signInWithGoogle, logOut, signingIn, currency, setCurrency } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleCurrencyToggle = (next: Currency) => {
    setCurrency(next);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 dark:border-white/8 bg-[#F6F5F2]/92 dark:bg-[#0C0F14]/92 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line display wordmark */}
        <button
          onClick={() => onNavigate('discover')}
          className="font-display text-xl font-bold tracking-tight text-[#14171D] dark:text-[#F2F1ED] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
        >
          FrameStage
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const active =
              route === item.id ||
              (item.id === 'discover' && (route === 'watch' || route === 'channel'));
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#14171D] dark:text-[#F2F1ED]'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-[#14171D] dark:hover:text-[#F2F1ED]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-amber-500 rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (Sign in or Account dropdown) */}
        <div className="relative flex items-center shrink-0" ref={menuRef}>
          {user ? (
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-lg border border-neutral-200 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-expanded={menuOpen}
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-md object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-md bg-amber-500 text-[#0C0F14] font-semibold text-xs flex items-center justify-center">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <span className="text-sm font-medium max-w-[110px] truncate hidden sm:inline">
                {userChannel ? userChannel.name : user.displayName?.split(' ')[0] || 'Account'}
              </span>
            </button>
          ) : (
            <button
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <UserIcon className="w-4 h-4" />
              {signingIn ? 'Signing in...' : 'Sign in'}
            </button>
          )}

          {menuOpen && user && (
            <div className="absolute right-0 top-13 w-72 rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#141820] shadow-xl py-2 z-50">
              <div className="px-4 py-3 border-b border-neutral-100 dark:border-white/8">
                <p className="text-sm font-semibold truncate">{user.displayName || 'Creator'}</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                  {user.email}
                </p>
              </div>

              <div className="py-1.5 border-b border-neutral-100 dark:border-white/8">
                {userChannel ? (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenChannel(userChannel.id);
                    }}
                    className="w-full px-4 py-2 text-left text-sm flex items-center gap-3 hover:bg-neutral-50 dark:hover:bg-white/[0.05] cursor-pointer"
                  >
                    <Tv className="w-4 h-4 text-neutral-400" />
                    <span>Your Channel ({userChannel.handle})</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenCreateChannel();
                    }}
                    className="w-full px-4 py-2 text-left text-sm flex items-center gap-3 text-amber-600 dark:text-amber-400 hover:bg-neutral-50 dark:hover:bg-white/[0.05] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Channel</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    if (userChannel) onOpenUpload();
                    else onOpenCreateChannel();
                  }}
                  className="w-full px-4 py-2 text-left text-sm flex items-center gap-3 hover:bg-neutral-50 dark:hover:bg-white/[0.05] cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-neutral-400" />
                  <span>Upload Video / Reel</span>
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate('studio');
                  }}
                  className="w-full px-4 py-2 text-left text-sm flex items-center gap-3 hover:bg-neutral-50 dark:hover:bg-white/[0.05] cursor-pointer"
                >
                  <Wallet className="w-4 h-4 text-neutral-400" />
                  <span>Creator Studio & Monetization</span>
                </button>
              </div>

              <div className="px-4 py-2.5 border-b border-neutral-100 dark:border-white/8 flex items-center justify-between text-sm">
                <span className="text-neutral-500 dark:text-neutral-400">Currency</span>
                <div className="flex items-center gap-1 p-0.5 rounded-md bg-neutral-100 dark:bg-white/[0.06]">
                  {(['INR', 'USD'] as Currency[]).map((c) => (
                    <button
                      key={c}
                      onClick={() => handleCurrencyToggle(c)}
                      className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                        currency === c
                          ? 'bg-white dark:bg-[#1E2430] text-[#14171D] dark:text-white shadow-sm'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {c === 'INR' ? '₹ INR' : '$ USD'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="py-1.5">
                <button
                  onClick={() => {
                    onToggleTheme();
                  }}
                  className="w-full px-4 py-2 text-left text-sm flex items-center gap-3 hover:bg-neutral-50 dark:hover:bg-white/[0.05] cursor-pointer"
                >
                  {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-neutral-500" />}
                  <span>{darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    logOut();
                  }}
                  className="w-full px-4 py-2 text-left text-sm flex items-center gap-3 text-rose-600 dark:text-rose-400 hover:bg-neutral-50 dark:hover:bg-white/[0.05] cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav className="md:hidden flex items-center justify-around border-t border-neutral-200/70 dark:border-white/8 px-2 py-2 text-xs font-medium overflow-x-auto no-scrollbar">
        {NAV_ITEMS.map((item) => {
          const active = route === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`px-3 py-1 rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'text-amber-500 bg-amber-500/10'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
