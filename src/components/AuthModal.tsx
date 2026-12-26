import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Mail, Lock, User as UserIcon, AlertCircle, CheckCircle, ArrowRight, Loader2 } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { TurnstileWidget } from './TurnstileWidget';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'signin' | 'signup' | 'forgot';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'signin',
}) => {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Sync mode whenever modal opens or initialMode changes
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMsg(null);
      setSuccessMsg(null);
      setTurnstileToken(null);
      resetTurnstileRef.current?.();
    }
  }, [isOpen, initialMode]);

  // Cloudflare Turnstile token lifecycle state (strictly in-memory, never persisted)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const resetTurnstileRef = useRef<(() => void) | null>(null);

  // Retrieve frontend-safe Turnstile Site Key from Vite environment variables (fallback to provided widget sitekey)
  const turnstileSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '0x4AAAAAAFPmbCnYtVFfMVu_').trim();

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
    setErrorMsg(null);
  }, []);

  const handleTurnstileExpire = useCallback(() => {
    setTurnstileToken(null);
    setErrorMsg('Security check expired. Please complete the verification again.');
  }, []);

  const handleTurnstileError = useCallback(() => {
    setTurnstileToken(null);
    setErrorMsg('Security verification could not load. Please check your connection or ad blocker.');
  }, []);

  if (!isOpen) return null;

  const handleModeChange = (newMode: 'signin' | 'signup' | 'forgot') => {
    setMode(newMode);
    setErrorMsg(null);
    setSuccessMsg(null);
    setTurnstileToken(null);
    resetTurnstileRef.current?.();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg('Supabase is not yet configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.');
      return;
    }

    if (mode === 'signup' && password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    // Require Turnstile security check when site key is configured
    if (turnstileSiteKey && !turnstileToken) {
      setErrorMsg('Please complete the security check.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        // 1. Fast client-side pre-check for obvious disposable domains to avoid wasting CAPTCHA tokens
        const emailDomain = email.trim().split('@')[1]?.toLowerCase();
        if (
          emailDomain &&
          (emailDomain.includes('mailinator') ||
            emailDomain.includes('10minutemail') ||
            emailDomain.includes('tempmail') ||
            emailDomain.includes('guerrillamail') ||
            emailDomain.includes('throwaway') ||
            emailDomain.includes('yopmail') ||
            emailDomain.includes('sharklasers') ||
            emailDomain.includes('dispostable'))
        ) {
          setTurnstileToken(null);
          resetTurnstileRef.current?.();
          setErrorMsg('Temporary or disposable email addresses are not allowed. Please use a permanent email address.');
          return;
        }

        // 2. Authoritative server-side disposable email check
        try {
          const valRes = await fetch('/api/validate-email', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email: email.trim() }),
          });

          const contentType = valRes.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const valData = await valRes.json();
            if (valData.ok === false) {
              setTurnstileToken(null);
              resetTurnstileRef.current?.();
              if (valData.error === 'DISPOSABLE_EMAIL') {
                setErrorMsg('Temporary or disposable email addresses are not allowed. Please use a permanent email address.');
              } else {
                setErrorMsg(valData.message || 'Please enter a valid email address.');
              }
              return;
            }
          } else {
            console.warn('Non-JSON response from email validator:', valRes.status);
          }
        } catch (fetchErr) {
          console.warn('Email validation fetch error:', fetchErr);
        }

        // 3. Supabase Auth signUp with verified permanent email & Cloudflare Turnstile token
        const signUpOptions: {
          data: { full_name: string };
          captchaToken?: string;
        } = {
          data: {
            full_name: displayName.trim(),
          },
        };

        if (turnstileToken) {
          signUpOptions.captchaToken = turnstileToken;
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: signUpOptions,
        });

        if (error) {
          // Reset Turnstile token & widget immediately on error
          setTurnstileToken(null);
          resetTurnstileRef.current?.();

          // User-friendly error sanitization
          if (
            error.message.toLowerCase().includes('captcha') ||
            error.message.toLowerCase().includes('security check') ||
            error.message.toLowerCase().includes('turnstile')
          ) {
            throw new Error('Security verification failed. Please complete the security check again.');
          }
          if (
            error.message.toLowerCase().includes('already registered') ||
            error.message.toLowerCase().includes('already exists')
          ) {
            throw new Error('An account with this email already exists. Please sign in instead.');
          }
          if (
            error.message.toLowerCase().includes('error sending confirmation email') ||
            error.message.toLowerCase().includes('smtp') ||
            error.message.toLowerCase().includes('mail')
          ) {
            throw new Error('Error sending verification email. Please check your email configuration or try again shortly.');
          }
          throw new Error(error.message || 'Unable to create account. Please try again.');
        }

        // Successfully consumed token: reset in-memory state
        setTurnstileToken(null);

        if (data.session) {
          setSuccessMsg('Account created successfully! Welcome to RePrompt.');
          setTimeout(() => onClose(), 1200);
        } else if (data.user && !data.session) {
          setSuccessMsg('Account registered! Please check your email inbox to verify your account.');
        }
      } else if (mode === 'signin') {
        const signInOptions: { captchaToken?: string } = {};
        if (turnstileToken) {
          signInOptions.captchaToken = turnstileToken;
        }

        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
          options: signInOptions,
        });

        if (error) {
          setTurnstileToken(null);
          resetTurnstileRef.current?.();

          if (
            error.message.toLowerCase().includes('captcha') ||
            error.message.toLowerCase().includes('security check') ||
            error.message.toLowerCase().includes('turnstile')
          ) {
            throw new Error('Security verification failed. Please complete the security check again.');
          }
          if (error.message.includes('Invalid login credentials')) {
            throw new Error('Invalid email or password.');
          }
          if (error.message.includes('Email not confirmed')) {
            throw new Error('Please check your email to confirm your account before signing in.');
          }
          throw error;
        }

        // Successfully consumed token
        setTurnstileToken(null);
        setSuccessMsg('Signed in successfully.');
        setTimeout(() => onClose(), 800);
      } else if (mode === 'forgot') {
        // Enforce rate limiting on password reset emails (Requirement 4)
        const rateCheckRes = await fetch('/api/auth/request-password-reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() }),
        });

        if (!rateCheckRes.ok) {
          const rateData = await rateCheckRes.json().catch(() => ({}));
          throw new Error(rateData.error || 'Too many password reset requests. Please wait a few minutes before trying again.');
        }

        const resetOptions: { redirectTo?: string; captchaToken?: string } = {
          redirectTo: `${window.location.origin}/`,
        };
        if (turnstileToken) {
          resetOptions.captchaToken = turnstileToken;
        }

        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), resetOptions);

        if (error) {
          setTurnstileToken(null);
          resetTurnstileRef.current?.();

          if (
            error.message.toLowerCase().includes('captcha') ||
            error.message.toLowerCase().includes('security check') ||
            error.message.toLowerCase().includes('turnstile')
          ) {
            throw new Error('Security verification failed. Please complete the security check again.');
          }
          throw error;
        }

        setTurnstileToken(null);
        setSuccessMsg('Password recovery link sent! Please check your email.');
      }
    } catch (err: any) {
      setTurnstileToken(null);
      resetTurnstileRef.current?.();
      setErrorMsg(err.message || 'An authentication error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Submit button is disabled while processing or if Turnstile check is incomplete
  const isSubmitDisabled =
    loading || (Boolean(turnstileSiteKey) && !turnstileToken);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-studio-in bg-white dark:bg-zinc-900 rounded-2xl max-w-md w-full border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden p-6 sm:p-8 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-600"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-6">
          <div className="w-11 h-11 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center mx-auto mb-3.5">
            <UserIcon className="w-5 h-5" />
          </div>
          <h2 id="auth-modal-title" className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight text-balance">
            {mode === 'signin' && 'Welcome back to RePrompt'}
            {mode === 'signup' && 'Create your account'}
            {mode === 'forgot' && 'Reset password'}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
            {mode === 'signin' && 'Sign in to access your server-backed generations & history'}
            {mode === 'signup' && 'Get 3 free generation credits and cloud-synced prompt history'}
            {mode === 'forgot' && 'Enter your email to receive a secure password reset link'}
          </p>
        </div>

        {/* Notification Banners */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/70 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500 dark:text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/70 text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-display-name" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Your name
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 absolute left-3 top-3 text-zinc-400 dark:text-zinc-500" />
                <input
                  id="auth-display-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-950/70 text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-300 focus-visible:border-transparent transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Email address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-zinc-400 dark:text-zinc-500" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-950/70 text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-300 focus-visible:border-transparent transition-colors"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-password" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => handleModeChange('forgot')}
                    className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-zinc-400 dark:text-zinc-500" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-950/70 text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-300 focus-visible:border-transparent transition-colors"
                />
              </div>
            </div>
          )}

          {/* Cloudflare Turnstile CAPTCHA (Protects Sign Up, Sign In, and Password Reset) */}
          <div className="pt-1">
            <TurnstileWidget
              key={mode}
              siteKey={turnstileSiteKey}
              action={mode === 'signin' ? 'login' : mode === 'signup' ? 'signup' : 'forgot'}
              onVerify={handleTurnstileVerify}
              onExpire={handleTurnstileExpire}
              onError={handleTurnstileError}
              resetRef={resetTurnstileRef}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitDisabled}
            className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-950 font-semibold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>
                  {mode === 'signin' && 'Sign in'}
                  {mode === 'signup' && 'Create account'}
                  {mode === 'forgot' && 'Send reset link'}
                </span>
                <ArrowRight className="w-4 h-4 opacity-70" />
              </>
            )}
          </button>
        </form>

        {/* Mode Toggle Footer */}
        <div className="mt-6 pt-5 border-t border-zinc-200/80 dark:border-zinc-800 text-center text-xs text-zinc-500 dark:text-zinc-400">
          {mode === 'signin' && (
            <p>
              Don't have an account yet?{' '}
              <button
                type="button"
                onClick={() => handleModeChange('signup')}
                className="font-semibold text-zinc-950 dark:text-zinc-100 underline underline-offset-2 hover:text-zinc-700 dark:hover:text-zinc-300"
              >
                Create one now
              </button>
            </p>
          )}

          {mode === 'signup' && (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => handleModeChange('signin')}
                className="font-semibold text-zinc-950 dark:text-zinc-100 underline underline-offset-2 hover:text-zinc-700 dark:hover:text-zinc-300"
              >
                Sign in
              </button>
            </p>
          )}

          {mode === 'forgot' && (
            <p>
              Remembered your password?{' '}
              <button
                type="button"
                onClick={() => handleModeChange('signin')}
                className="font-semibold text-zinc-950 dark:text-zinc-100 underline underline-offset-2 hover:text-zinc-700 dark:hover:text-zinc-300"
              >
                Back to sign in
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
