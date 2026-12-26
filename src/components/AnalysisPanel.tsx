import React, { useState } from 'react';
import { VisualAnalysis } from '../types';
import { ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { useToast } from './Toast';

interface AnalysisPanelProps {
  analysis: VisualAnalysis;
}

export const AnalysisPanel: React.FC<AnalysisPanelProps> = ({ analysis }) => {
  const { showToast } = useToast();
  const [isOpen, setIsOpen] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fullSections = [
    { key: 'subject', title: 'Subject & form', text: analysis.subject },
    { key: 'secondary', title: 'Secondary elements', text: analysis.secondarySubjects },
    { key: 'composition', title: 'Composition & framing', text: analysis.composition },
    { key: 'environment', title: 'Atmosphere & setting', text: analysis.environment },
    { key: 'lighting', title: 'Lighting & falloff', text: analysis.lighting },
    { key: 'camera', title: 'Estimated optics', text: analysis.camera },
    { key: 'style', title: 'Medium & aesthetic', text: analysis.style },
    { key: 'colors', title: 'Color palette & tone', text: analysis.colors },
    { key: 'materials', title: 'Materials & finishes', text: analysis.materials },
    { key: 'details', title: 'Textures & grain', text: analysis.details },
    { key: 'mood', title: 'Mood & energy', text: analysis.mood },
  ].filter((sec) => Boolean(sec.text && sec.text.trim() && sec.text.trim() !== 'None'));

  const handleCopySection = async (key: string, title: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(`Copied ${title.toLowerCase()}`);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1600);
    } catch {
      showToast('Could not copy text', 'error');
    }
  };

  if (fullSections.length === 0) return null;

  return (
    <div
      id="analysis-panel-container"
      className="w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden"
    >
      {/* Collapsible Trigger */}
      <button
        type="button"
        id="toggle-analysis-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-zinc-50/70 dark:hover:bg-zinc-900 transition-colors"
        aria-expanded={isOpen}
      >
        <div>
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
            Visual deconstruction
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
            {fullSections.length} analyzed dimensions
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          <span>{isOpen ? 'Hide' : 'Show'}</span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {/* Clean Hairline-Separated Specification Grid */}
      {isOpen && (
        <dl className="border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-2">
          {fullSections.map((sec, idx) => {
            const isCopied = copiedKey === sec.key;
            return (
              <div
                key={sec.key}
                className={`group p-5 border-b border-zinc-200/70 dark:border-zinc-800/70 ${
                  idx % 2 === 0 ? 'md:border-r md:border-zinc-200/70 md:dark:border-zinc-800/70' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <dt className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {sec.title}
                  </dt>
                  <button
                    type="button"
                    onClick={() => handleCopySection(sec.key, sec.title, sec.text || '')}
                    aria-label={`Copy ${sec.title}`}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-opacity p-0.5"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <dd className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {sec.text}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </div>
  );
};
