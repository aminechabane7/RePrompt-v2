import React, { useState, useEffect, useMemo } from 'react';
import { PromptHistoryItem } from '../types';
import { X, Trash2, Copy, Check, Clock, Search, Download } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../lib/AuthContext';
import { triggerFileDownload } from '../lib/promptFormatter';
import { useToast } from './Toast';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPrompt: (item: PromptHistoryItem) => void;
  onOpenAuthModal?: () => void;
}

const ENGINE_FILTERS = ['all', 'midjourney', 'flux', 'stable_diffusion', 'dalle3', 'imagen', 'general'] as const;

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  onSelectPrompt,
  onOpenAuthModal,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [history, setHistory] = useState<PromptHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [engineFilter, setEngineFilter] = useState<string>('all');
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const PAGE_SIZE = 20;

  const fetchUserHistory = async (pageNum = 0, append = false) => {
    if (!user || !supabase || !isSupabaseConfigured) return;
    setLoading(true);

    try {
      const from = pageNum * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      const { data, error, count } = await supabase
        .from('generations')
        .select('*', { count: 'exact' })
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) throw error;

      const formatted: PromptHistoryItem[] = (data || []).map((row: any) => ({
        id: row.id,
        timestamp: new Date(row.created_at).getTime(),
        mode: row.mode || 'general',
        targetEngine: row.target_engine || 'general',
        detailLevel: row.detail_level || 'detailed',
        detectedStyle: row.detected_style,
        aspectRatio: row.aspect_ratio,
        prompt: row.prompt,
        negativePrompt: row.negative_prompt,
        modelUsed: row.model_used || 'Gemini Vision',
        analysis: {
          subject: '',
          composition: '',
          lighting: '',
          environment: '',
          camera: '',
          style: row.detected_style || '',
          colors: '',
          details: '',
        },
      }));

      if (append) {
        setHistory((prev) => [...prev, ...formatted]);
      } else {
        setHistory(formatted);
      }

      setHasMore(count ? from + formatted.length < count : false);
    } catch (err) {
      console.warn('Failed to load history from Supabase:', err);
      showToast('Unable to load history', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setPage(0);
      setConfirmClear(false);
      setSearchQuery('');
      setEngineFilter('all');
      if (user) {
        fetchUserHistory(0, false);
      } else {
        setHistory([]);
      }
    }
  }, [isOpen, user]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((item) => {
      if (engineFilter !== 'all' && (item.targetEngine || 'general') !== engineFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.prompt.toLowerCase().includes(q) ||
        item.mode.toLowerCase().includes(q) ||
        (item.detectedStyle || '').toLowerCase().includes(q) ||
        (item.targetEngine || '').toLowerCase().includes(q)
      );
    });
  }, [history, searchQuery, engineFilter]);

  if (!isOpen) return null;

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
    setCopiedId(id);
    showToast('Copied prompt');
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
  };

  const handleDeleteItem = async (id: string) => {
    if (!user || !supabase) return;
    try {
      const { error } = await supabase
        .from('generations')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (!error) {
        setHistory((prev) => prev.filter((item) => item.id !== id));
        showToast('Deleted prompt', 'info');
      }
    } catch {
      showToast('Could not delete entry', 'error');
    }
  };

  const handleClearAllHistory = async () => {
    if (!user || !supabase) return;
    try {
      const { error } = await supabase
        .from('generations')
        .delete()
        .eq('user_id', user.id);

      if (!error) {
        setHistory([]);
        setConfirmClear(false);
        showToast('Cleared prompt history', 'info');
      }
    } catch {
      showToast('Could not clear history', 'error');
    }
  };

  const handleExportJson = () => {
    const payload = filteredHistory.map((item) => ({
      createdAt: new Date(item.timestamp).toISOString(),
      engine: item.targetEngine || 'general',
      mode: item.mode,
      detailLevel: item.detailLevel || 'detailed',
      aspectRatio: item.aspectRatio || null,
      detectedStyle: item.detectedStyle || null,
      prompt: item.prompt,
      negativePrompt: item.negativePrompt || null,
    }));
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      `reprompt-history-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json;charset=utf-8'
    );
    showToast(`Exported ${payload.length} prompts`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-studio-in"
    >
      <div
        id="history-modal"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-zinc-950 rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div>
            <h2
              id="history-modal-title"
              className="font-bold text-zinc-950 dark:text-white text-base tracking-tight"
            >
              Prompt history
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums mt-0.5">
              {user
                ? `${filteredHistory.length} of ${history.length} saved prompts`
                : 'Sign in to sync your prompt history'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && filteredHistory.length > 0 && (
              <button
                type="button"
                onClick={handleExportJson}
                className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
            )}

            {user && history.length > 0 && (
              confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleClearAllHistory}
                    className="h-8 px-2.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap"
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="h-8 px-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  id="clear-history-button"
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="h-8 px-2.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              )
            )}

            <button
              id="close-history-modal"
              type="button"
              onClick={onClose}
              aria-label="Close history modal"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Filter Bar (only when signed in and populated) */}
        {user && history.length > 0 && (
          <div className="px-5 py-3 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/40 space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search prompts, styles, or engines..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-200"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {ENGINE_FILTERS.map((eng) => {
                const active = engineFilter === eng;
                const label = eng === 'all' ? 'All' : eng.replace(/_/g, ' ');
                return (
                  <button
                    key={eng}
                    type="button"
                    onClick={() => setEngineFilter(eng)}
                    className={`h-7 px-2.5 rounded-md text-xs font-medium capitalize whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Body */}
        <div className="overflow-y-auto flex-1 divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
          {!user ? (
            <div className="text-center py-14 px-6">
              <Clock className="w-8 h-8 mx-auto text-zinc-300 dark:text-zinc-700 mb-3" />
              <h3 className="text-base font-semibold text-zinc-950 dark:text-white mb-1.5">
                Sign in to access saved prompts
              </h3>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto mb-5 leading-relaxed">
                Generated prompt text is synced securely to your account. Uploaded images are never stored.
              </p>
              {onOpenAuthModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuthModal();
                  }}
                  className="h-10 px-5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold text-xs hover:opacity-90 transition-opacity"
                >
                  Sign in or create account
                </button>
              )}
            </div>
          ) : loading && history.length === 0 ? (
            <div className="p-5 space-y-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-3.5 w-48 rounded studio-skeleton" />
                  <div className="h-12 w-full rounded-lg studio-skeleton" />
                </div>
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-14 px-6">
              <Clock className="w-8 h-8 mx-auto text-zinc-300 dark:text-zinc-700 mb-3" />
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                No saved prompts yet
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-sm mx-auto">
                Analyze an image to start building your searchable prompt library.
              </p>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="text-center py-12 px-6 text-xs text-zinc-500 dark:text-zinc-400">
              No prompts match your current search or engine filter.
            </div>
          ) : (
            <>
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  id={`history-item-${item.id}`}
                  className="px-5 py-4 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 transition-colors space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {(item.targetEngine || 'general').replace(/_/g, ' ')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.mode.replace(/_/g, ' ')}</span>
                      {item.aspectRatio && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.aspectRatio}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>
                        {new Date(item.timestamp).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.prompt)}
                        className="h-7 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 inline-flex items-center gap-1 transition-colors"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onSelectPrompt(item);
                          onClose();
                        }}
                        className="h-7 px-2.5 rounded-md text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 transition-opacity"
                      >
                        Load
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id)}
                        aria-label="Delete history entry"
                        className="w-7 h-7 rounded-md flex items-center justify-center text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs sm:text-[13px] text-zinc-700 dark:text-zinc-300 font-mono line-clamp-3 leading-relaxed">
                    {item.prompt}
                  </p>
                </div>
              ))}

              {hasMore && (
                <div className="p-4 text-center">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      const nextPage = page + 1;
                      setPage(nextPage);
                      fetchUserHistory(nextPage, true);
                    }}
                    className="h-9 px-4 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                  >
                    {loading ? 'Loading...' : 'Load more'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
