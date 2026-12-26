import React from 'react';
import { ArrowLeft, ShieldCheck, Lock, EyeOff, Server, HardDrive, Sparkles, Info, FileText } from 'lucide-react';
import { PageRoute } from '../types';

interface PrivacyViewProps {
  onBack: () => void;
  onNavigate?: (page: PageRoute) => void;
}

export const PrivacyView: React.FC<PrivacyViewProps> = ({ onBack, onNavigate }) => {
  const handleNav = (page: PageRoute) => {
    if (onNavigate) {
      onNavigate(page);
    } else {
      onBack();
    }
  };

  return (
    <div id="privacy-page" className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Back button */}
      <a
        href="/"
        id="privacy-back-button"
        onClick={(e) => {
          e.preventDefault();
          onBack();
        }}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 mb-8 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-600 rounded-md"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Generator</span>
      </a>

      {/* Header */}
      <div className="mb-10">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Privacy & data handling</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight mb-4 text-balance">
          Privacy Policy
        </h1>
        <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Transparent disclosure of exactly what data RePrompt processes, where it goes, and what is stored.
        </p>
      </div>

      {/* Principles */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 divide-y divide-zinc-200/80 dark:divide-zinc-800 mb-10">
        <div className="p-5 sm:p-6 flex items-start gap-4">
          <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300 shrink-0">
            <HardDrive className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-semibold text-zinc-950 dark:text-zinc-100 text-sm mb-1">
              What happens to uploaded images
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Uploaded images are held transiently in server RAM only for the duration of the AI analysis call. We do not persist uploaded images to a database, cloud storage bucket (e.g. S3 or GCS), or physical disk. Once the prompt generation completes, the image buffer is garbage collected.
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 flex items-start gap-4">
          <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300 shrink-0">
            <Server className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-semibold text-zinc-950 dark:text-zinc-100 text-sm mb-1">
              Third-party AI processors
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              To reverse-engineer visual prompts, image pixel data is transmitted securely via HTTPS to enterprise AI providers (Google Gemini API). Data transmitted to commercial API tiers is governed by provider privacy commitments and is not used to train public foundation models.
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 flex items-start gap-4">
          <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300 shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-semibold text-zinc-950 dark:text-zinc-100 text-sm mb-1">
              Account data & generation history
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              When you create an account, we store your profile details (email, display name), current generation usage counts, and text metadata for your past generations (prompt string, engine parameters, and creation timestamp) in your isolated Supabase account database so you can access your history across devices. <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">Original uploaded images and pixel data are never saved in the database or stored on disk</strong>. You can permanently delete any generation record from your History at any time.
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 flex items-start gap-4">
          <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300 shrink-0">
            <EyeOff className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-semibold text-zinc-950 dark:text-zinc-100 text-sm mb-1">
              Server logs & IP addresses
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Standard web server logs may temporarily record connection IP addresses and request timestamps solely for security defense, DDoS mitigation, and server-side rate-limit enforcement. We do not track users across external websites or sell analytical data to advertising brokers.
            </p>
          </div>
        </div>
      </div>

      {/* Internal Navigation Links */}
      <div className="p-6 rounded-2xl bg-zinc-100/70 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 mb-6">
        <h2 className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-3">
          Related documentation
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('generator');
            }}
            className="p-3 bg-white dark:bg-zinc-950/80 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 text-xs font-medium text-zinc-900 dark:text-zinc-100 flex items-center justify-between transition-colors"
          >
            <span>Image to Prompt</span>
            <Sparkles className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
          </a>
          <a
            href="/terms"
            onClick={(e) => {
              e.preventDefault();
              handleNav('terms');
            }}
            className="p-3 bg-white dark:bg-zinc-950/80 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 text-xs font-medium text-zinc-900 dark:text-zinc-100 flex items-center justify-between transition-colors"
          >
            <span>Terms of Use</span>
            <FileText className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
          </a>
          <a
            href="/contact"
            onClick={(e) => {
              e.preventDefault();
              handleNav('contact');
            }}
            className="p-3 bg-white dark:bg-zinc-950/80 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 text-xs font-medium text-zinc-900 dark:text-zinc-100 flex items-center justify-between transition-colors"
          >
            <span>Contact</span>
            <Info className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
          </a>
        </div>
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums px-1">
        Last updated: October 2026 · RePrompt Production Privacy Standard
      </p>
    </div>
  );
};
