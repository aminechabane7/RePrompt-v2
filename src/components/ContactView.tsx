import React, { useState } from 'react';
import { ArrowLeft, Mail, MessageSquare, CheckCircle, AlertCircle } from 'lucide-react';
import { PageRoute } from '../types';
import { useToast } from './Toast';

interface ContactViewProps {
  onBack: () => void;
  onNavigate?: (page: PageRoute) => void;
}

export const ContactView: React.FC<ContactViewProps> = ({ onBack }) => {
  const { showToast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const SUPPORT_EMAIL = 'support@reprompt.app';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !message) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          message: message.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = data.error || 'Failed to submit inquiry. Please check your inputs or try again.';
        setErrorMsg(msg);
        showToast(msg, 'error');
        setLoading(false);
        return;
      }

      setSubmitted(true);
      showToast('Message sent — thank you for your feedback.');
    } catch {
      const msg = 'Network or server error submitting message. Please try again.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="contact-page" className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Back button */}
      <a
        href="/"
        id="contact-back-button"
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
      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
          <Mail className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" />
          <span>Support & feedback</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight mb-3 text-balance">
          Contact & Inquiries
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Have feedback on prompt generation, questions about our privacy architecture, or want to report an issue? Get in touch with our team.
        </p>
      </div>

      {/* Direct email card */}
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 mb-6">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300 shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Direct contact address
            </div>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="text-base font-semibold text-zinc-950 dark:text-zinc-50 hover:text-zinc-600 dark:hover:text-zinc-300 underline underline-offset-4 font-mono transition-colors break-all"
            >
              {SUPPORT_EMAIL}
            </a>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Inquiries regarding prompt generation, account access, or technical support.
            </p>
          </div>
        </div>
      </div>

      {/* Feedback Form */}
      <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
        <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 mb-4 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
          <span>Send a quick message</span>
        </h2>

        {submitted ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/70 text-emerald-900 dark:text-emerald-200 text-sm flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Message recorded</p>
              <p className="text-xs text-emerald-800 dark:text-emerald-300/90 mt-0.5 leading-relaxed">
                Thank you for your feedback! You can also contact us directly at {SUPPORT_EMAIL}.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/70 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Your email address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-950/70 text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-300 focus-visible:border-transparent transition-colors"
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Message or bug report
              </label>
              <textarea
                id="contact-message"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your question or suggestion..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-950/70 text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-300 focus-visible:border-transparent resize-y transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-50 text-white dark:text-zinc-950 font-semibold text-xs sm:text-sm transition-colors"
            >
              {loading ? 'Submitting...' : 'Send message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
