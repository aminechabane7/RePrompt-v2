import React from 'react';
import { ArrowLeft, Shield, Zap, LogOut } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { PageRoute } from '../types';

interface AccountViewProps {
  onBack: () => void;
  onNavigate?: (page: PageRoute) => void;
}

export const AccountView: React.FC<AccountViewProps> = ({ onBack }) => {
  const { user, profile, usage, signOut } = useAuth();

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <p className="text-zinc-600 dark:text-zinc-400 mb-4 text-sm">
          Please sign in to inspect your account details.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold hover:bg-zinc-800 dark:hover:bg-white transition-colors"
        >
          Return to Generator
        </button>
      </div>
    );
  }

  const generationsUsed = usage?.generationsUsed ?? 0;
  const generationLimit = usage?.generationLimit ?? 3;
  const remaining = usage ? Math.max(0, generationLimit - generationsUsed) : null;
  const rawPlan = (profile?.plan || 'free').toLowerCase();
  const planLabel = `${rawPlan.charAt(0).toUpperCase()}${rawPlan.slice(1)} plan`;

  return (
    <div id="account-page" className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Back button */}
      <div className="mb-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-600 rounded-md"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Generator</span>
        </button>
      </div>

      <div className="bg-white dark:bg-zinc-900/70 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 mb-6">
        {/* User Card */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-zinc-200/80 dark:border-zinc-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center font-semibold text-lg shrink-0">
              {(profile?.displayName?.[0] || user.email?.[0] || 'U').toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight truncate">
                {profile?.displayName || 'RePrompt Creator'}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 font-mono truncate">
                {user.email}
              </p>
            </div>
          </div>

          <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400 pt-1 whitespace-nowrap">
            {planLabel}
          </div>
        </div>

        {/* Real Server Usage Card */}
        <div className="py-6 border-b border-zinc-200/80 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
              <span>Server-enforced usage allowance</span>
            </h2>
            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 font-mono tabular-nums">
              {remaining !== null
                ? `${remaining} of ${generationLimit} left`
                : 'Verifying allowance...'}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden mb-2.5">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                remaining === 0
                  ? 'bg-red-500 dark:bg-red-400'
                  : 'bg-zinc-900 dark:bg-zinc-100'
              }`}
              style={{
                width: `${Math.min(100, (generationsUsed / Math.max(1, generationLimit)) * 100)}%`,
              }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
            <span>{generationsUsed} used</span>
            <span>{generationLimit} limit</span>
          </div>
        </div>

        {/* Plan & Security Details */}
        <div className="py-6">
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 flex items-start gap-3">
            <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              <strong className="text-zinc-900 dark:text-zinc-100 block font-semibold mb-0.5">
                Protected RLS architecture active
              </strong>
              Your prompt generations and usage allowances are managed with Supabase Row Level Security. Images are never permanently stored.
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={signOut}
            className="px-4 py-2 rounded-xl border border-red-200 dark:border-red-900/70 bg-white dark:bg-zinc-950/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Back to Generator
          </button>
        </div>
      </div>
    </div>
  );
};
