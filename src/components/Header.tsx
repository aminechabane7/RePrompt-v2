import React, { useState } from 'react';
import { History, Sun, Moon, Menu, X } from 'lucide-react';
import { PageRoute } from '../types';
import { useAuth } from '../lib/AuthContext';
import { useTheme } from '../lib/ThemeContext';

interface HeaderProps {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  onOpenHistory: () => void;
  onOpenAuthModal: (mode: 'signin' | 'signup') => void;
}

const NAV_ITEMS: { id: PageRoute; href: string; label: string; navId: string }[] = [
  { id: 'generator', href: '/', label: 'Image', navId: 'nav-generator' },
  { id: 'video_generator', href: '/video-to-prompt', label: 'Video', navId: 'nav-video-generator' },
  { id: 'about', href: '/about', label: 'About', navId: 'nav-about' },
  { id: 'privacy', href: '/privacy', label: 'Privacy', navId: 'nav-privacy' },
  { id: 'terms', href: '/terms', label: 'Terms', navId: 'nav-terms' },
];

export const Header: React.FC<HeaderProps> = ({
  activePage,
  onNavigate,
  onOpenHistory,
  onOpenAuthModal,
}) => {
  const { user, profile, usage, isPasswordRecovery } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const remaining = usage ? Math.max(0, usage.generationLimit - usage.generationsUsed) : null;

  const handleNavClick = (e: React.MouseEvent, page: PageRoute) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  return (
    <header
      id="app-header"
      className="sticky top-0 z-30 bg-[#f7f7f8]/88 dark:bg-[#0b0b0d]/88 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/80 transition-colors"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Wordmark */}
        <a
          href="/"
          id="brand-logo-button"
          onClick={(e) => handleNavClick(e, 'generator')}
          className="text-lg font-bold tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
        >
          RePrompt
        </a>

        {/* Zone 2: Clean Typography Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                id={item.navId}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-zinc-950 dark:text-white font-semibold'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[19px] sm:-bottom-[21px] h-[2px] bg-zinc-900 dark:bg-zinc-100 rounded-full"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Minimal Utility & Primary Action */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Theme toggle */}
          <button
            id="theme-toggle-button"
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/80 transition-colors shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* History Button */}
          {!isPasswordRecovery && (
            <button
              id="header-history-button"
              type="button"
              onClick={onOpenHistory}
              aria-label="Open prompt history"
              className="h-9 px-3 rounded-lg text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-800/80 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">History</span>
            </button>
          )}

          {/* Account / Sign In */}
          {isPasswordRecovery ? (
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 whitespace-nowrap shrink-0 px-2">
              Resetting password
            </span>
          ) : user ? (
            <button
              id="header-account-button"
              type="button"
              onClick={() => onNavigate('account' as any)}
              className="h-9 pl-1.5 pr-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700 text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="w-6 h-6 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center text-[11px] font-bold shrink-0">
                {(profile?.displayName?.[0] || user.email?.[0] || 'U').toUpperCase()}
              </span>
              <span className="hidden sm:inline max-w-[96px] truncate">
                {profile?.displayName || user.email?.split('@')[0]}
              </span>
              {remaining !== null && (
                <span className="hidden lg:inline font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums border-l border-zinc-200 dark:border-zinc-700 pl-2">
                  {remaining} left
                </span>
              )}
            </button>
          ) : (
            <button
              id="header-signup-button"
              type="button"
              onClick={() => onOpenAuthModal('signin')}
              className="h-9 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Sign in
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            id="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors shrink-0"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-3 flex flex-col gap-1 animate-studio-in"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                }`}
              >
                {item.label === 'Image' ? 'Image to Prompt' : item.label === 'Video' ? 'Video to Prompt' : item.label}
              </a>
            );
          })}
          {!user && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuthModal('signup');
              }}
              className="mt-2 px-3 py-2.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-semibold text-center"
            >
              Create free account
            </button>
          )}
        </nav>
      )}
    </header>
  );
};
