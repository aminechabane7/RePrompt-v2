import React, { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  Wand2,
  RotateCw,
  SlidersHorizontal,
  Pencil,
  RotateCcw,
  GitCompare,
  Plus,
  Minus,
} from 'lucide-react';
import { PromptMode, TargetEngine, DetailLevel } from '../types';
import {
  ExportFormat,
  applyMidjourneyParams,
  computePromptDiff,
  estimateTokens,
  formatPromptForExport,
  parseMidjourneyParams,
  togglePromptModifier,
  triggerFileDownload,
} from '../lib/promptFormatter';
import { useToast } from './Toast';

interface PromptResultProps {
  prompt: string;
  originalPrompt?: string | null;
  previousPromptBeforeImprove?: string | null;
  negativePrompt?: string;
  mode: PromptMode;
  targetEngine?: TargetEngine;
  detailLevel?: DetailLevel;
  detectedStyle?: string;
  aspectRatio?: string;
  modelUsed: string;
  isImproving: boolean;
  onPromptChange: (nextPrompt: string) => void;
  onImprovePrompt: () => void;
  onRegenerate: () => void;
  onNewImage?: () => void;
}

const QUICK_ASPECT_RATIOS = ['1:1', '4:5', '4:3', '3:2', '16:9', '21:9', '3:4', '9:16'];

const MODIFIER_GROUPS: { label: string; items: string[] }[] = [
  {
    label: 'Lighting',
    items: ['golden hour light', 'Rembrandt lighting', 'soft diffused daylight', 'volumetric haze', 'dramatic rim light'],
  },
  {
    label: 'Optics',
    items: ['35mm Leica look', '85mm portrait lens', 'shallow depth of field', 'anamorphic framing', 'natural film grain'],
  },
  {
    label: 'Finish',
    items: ['tactile surface textures', 'muted editorial grade', 'clean natural contrast', 'matte architectural finish'],
  },
];

export const PromptResult: React.FC<PromptResultProps> = ({
  prompt,
  originalPrompt = null,
  previousPromptBeforeImprove = null,
  negativePrompt = '',
  mode,
  targetEngine = 'general' as TargetEngine,
  detailLevel = 'detailed' as DetailLevel,
  detectedStyle,
  aspectRatio = '16:9',
  modelUsed,
  isImproving,
  onPromptChange,
  onImprovePrompt,
  onRegenerate,
  onNewImage,
}) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'positive' | 'negative' | 'diff'>('positive');
  const [isEditing, setIsEditing] = useState(false);
  const [showTuner, setShowTuner] = useState(targetEngine === 'midjourney');
  const [showModifiers, setShowModifiers] = useState(false);
  const [copyFormat, setCopyFormat] = useState<ExportFormat>('plain');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const hasNegative = Boolean(negativePrompt && negativePrompt.trim().length > 0);
  const hasDiff = Boolean(
    previousPromptBeforeImprove &&
      previousPromptBeforeImprove.trim() !== prompt.trim()
  );
  const isMidjourney = targetEngine === 'midjourney';
  const isModified = Boolean(originalPrompt && originalPrompt !== prompt);

  const mjParams = useMemo(
    () => parseMidjourneyParams(prompt, aspectRatio || '16:9'),
    [prompt, aspectRatio]
  );

  const wordCount = useMemo(
    () => (prompt.trim() ? prompt.trim().split(/\s+/).length : 0),
    [prompt]
  );
  const tokenCount = useMemo(() => estimateTokens(prompt), [prompt]);
  const charCount = prompt.length;

  const diffTokens = useMemo(() => {
    if (!hasDiff || !previousPromptBeforeImprove) return [];
    return computePromptDiff(previousPromptBeforeImprove, prompt);
  }, [hasDiff, previousPromptBeforeImprove, prompt]);

  const copyText = async (text: string, key: string, label: string) => {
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
    setCopiedKey(key);
    showToast(label);
    setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2000);
  };

  const handleCopyPositive = () => {
    const formatted = formatPromptForExport(copyFormat, {
      prompt,
      negativePrompt,
      mode,
      targetEngine,
      detailLevel,
      aspectRatio,
      detectedStyle,
      modelUsed,
    });
    const labelMap: Record<ExportFormat, string> = {
      plain: 'Copied prompt to clipboard',
      imagine: 'Copied /imagine command',
      json: 'Copied JSON spec',
      markdown: 'Copied Markdown spec',
    };
    copyText(formatted, 'positive', labelMap[copyFormat]);
  };

  const handleCopyNegative = () => {
    if (negativePrompt) {
      copyText(negativePrompt, 'negative', 'Copied negative prompt');
    }
  };

  const handleDownload = (ext: 'txt' | 'json' | 'md') => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (ext === 'json') {
      const content = formatPromptForExport('json', {
        prompt,
        negativePrompt,
        mode,
        targetEngine,
        detailLevel,
        aspectRatio,
        detectedStyle,
        modelUsed,
      });
      triggerFileDownload(content, `reprompt-${targetEngine}-${stamp}.json`, 'application/json;charset=utf-8');
      showToast('Downloaded JSON spec');
      return;
    }
    if (ext === 'md') {
      const content = formatPromptForExport('markdown', {
        prompt,
        negativePrompt,
        mode,
        targetEngine,
        detailLevel,
        aspectRatio,
        detectedStyle,
        modelUsed,
      });
      triggerFileDownload(content, `reprompt-${targetEngine}-${stamp}.md`, 'text/markdown;charset=utf-8');
      showToast('Downloaded Markdown spec');
      return;
    }
    let content = `RePrompt — ${targetEngine}\nMode: ${mode}\nDetail: ${detailLevel}\nAspect Ratio: ${aspectRatio}\nStyle: ${detectedStyle || mode}\n\nPositive Prompt:\n${prompt}`;
    if (hasNegative) {
      content += `\n\nNegative Prompt:\n${negativePrompt}`;
    }
    triggerFileDownload(content, `reprompt-${targetEngine}-${stamp}.txt`, 'text/plain;charset=utf-8');
    showToast('Downloaded prompt file');
  };

  const updateMjParam = <K extends keyof typeof mjParams>(key: K, value: (typeof mjParams)[K]) => {
    const nextParams = { ...mjParams, [key]: value };
    onPromptChange(applyMidjourneyParams(prompt, nextParams));
  };

  const handleToggleModifier = (phrase: string) => {
    const next = togglePromptModifier(prompt, phrase, isMidjourney);
    onPromptChange(next);
  };

  return (
    <div id="prompt-result-card" className="w-full space-y-4 animate-studio-in">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h2 className="text-base font-bold tracking-tight text-zinc-950 dark:text-white">
            Generated prompt
          </h2>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
            <span>{targetEngine.replace(/_/g, ' ')}</span>
            {detectedStyle && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[180px]">{detectedStyle}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{aspectRatio}</span>
          </div>
        </div>

        {/* Interactive View Switcher */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-zinc-200/70 dark:bg-zinc-800/80 p-0.5 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('positive')}
              className={`h-8 px-3 rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'positive'
                  ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-2xs font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              Prompt
            </button>
            {hasNegative && (
              <button
                type="button"
                onClick={() => setActiveTab('negative')}
                className={`h-8 px-3 rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'negative'
                    ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-2xs font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                Negative
              </button>
            )}
            {hasDiff && (
              <button
                type="button"
                onClick={() => setActiveTab('diff')}
                className={`h-8 px-3 rounded-md transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                  activeTab === 'diff'
                    ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-2xs font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <GitCompare className="w-3 h-3" />
                <span>Diff</span>
              </button>
            )}
          </div>

          {onNewImage && (
            <button
              type="button"
              onClick={onNewImage}
              className="h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-400 dark:hover:border-zinc-600 text-zinc-700 dark:text-zinc-300 text-xs font-medium transition-colors whitespace-nowrap"
            >
              New image
            </button>
          )}
        </div>
      </div>

      {/* Main Output Canvas */}
      {activeTab === 'positive' && (
        <div className="rounded-2xl bg-zinc-950 dark:bg-[#111114] text-zinc-100 border border-zinc-800/90 overflow-hidden">
          {/* Output Canvas Top Metadata Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-zinc-800/80 text-xs font-mono text-zinc-400 tabular-nums">
            <div className="flex items-center gap-2">
              <span>{wordCount} words</span>
              <span aria-hidden="true">·</span>
              <span>~{tokenCount} tokens</span>
              <span aria-hidden="true">·</span>
              <span>{charCount} chars</span>
            </div>

            <div className="flex items-center gap-2">
              {isModified && originalPrompt && (
                <button
                  type="button"
                  onClick={() => {
                    onPromptChange(originalPrompt);
                    showToast('Restored original prompt', 'info');
                  }}
                  className="text-zinc-400 hover:text-white inline-flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditing((prev) => !prev)}
                aria-pressed={isEditing}
                className={`inline-flex items-center gap-1 transition-colors ${
                  isEditing ? 'text-white font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Pencil className="w-3 h-3" />
                <span>{isEditing ? 'Done' : 'Edit'}</span>
              </button>
            </div>
          </div>

          {/* Prompt Text or Inline Editor */}
          <div className="p-5 sm:p-6">
            {isEditing ? (
              <textarea
                aria-label="Edit generated prompt"
                value={prompt}
                onChange={(e) => onPromptChange(e.target.value)}
                rows={6}
                className="w-full bg-zinc-900/70 text-zinc-100 border border-zinc-700 rounded-xl p-3.5 text-sm sm:text-[15px] leading-relaxed font-mono focus:outline-none focus:ring-2 focus:ring-zinc-400 resize-y"
              />
            ) : (
              <div
                id="generated-prompt-text"
                className="text-sm sm:text-[15px] leading-[1.7] font-mono tracking-[0.005em] text-zinc-100 selection:bg-zinc-700 selection:text-white whitespace-pre-wrap break-words min-h-[96px]"
              >
                {prompt}
              </div>
            )}
          </div>

          {/* Primary Actions & Copy Format Toolbar */}
          <div className="px-5 py-3.5 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2.5 bg-zinc-900/40">
            <div className="flex flex-wrap items-center gap-2">
              <button
                id="copy-prompt-btn"
                type="button"
                onClick={handleCopyPositive}
                className={`h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${
                  copiedKey === 'positive'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'bg-white text-zinc-950 hover:bg-zinc-200'
                }`}
              >
                {copiedKey === 'positive' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy prompt</span>
                  </>
                )}
              </button>

              {/* Output Format Selector */}
              <select
                aria-label="Copy format"
                value={copyFormat}
                onChange={(e) => setCopyFormat(e.target.value as ExportFormat)}
                className="h-9 px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-zinc-400 cursor-pointer"
              >
                <option value="plain">Plain text</option>
                <option value="imagine">/imagine</option>
                <option value="markdown">Markdown</option>
                <option value="json">JSON spec</option>
              </select>

              <button
                id="improve-prompt-btn"
                type="button"
                onClick={onImprovePrompt}
                disabled={isImproving}
                className="h-9 px-3.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 text-xs font-medium transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
              >
                <Wand2 className={`w-3.5 h-3.5 ${isImproving ? 'animate-spin' : ''}`} />
                <span>{isImproving ? 'Enhancing...' : 'Enhance'}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowTuner((prev) => !prev)}
                aria-expanded={showTuner}
                className={`h-9 px-3 rounded-lg border text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                  showTuner
                    ? 'border-zinc-500 bg-zinc-800 text-white'
                    : 'border-zinc-800 bg-transparent text-zinc-400 hover:text-zinc-100 hover:border-zinc-700'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Parameters</span>
              </button>

              <button
                id="regenerate-btn"
                type="button"
                onClick={onRegenerate}
                title="Re-analyze image"
                aria-label="Re-analyze image"
                className="h-9 w-9 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-100 inline-flex items-center justify-center transition-colors shrink-0"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>

              <button
                id="download-prompt-btn"
                type="button"
                onClick={() => handleDownload(copyFormat === 'json' ? 'json' : copyFormat === 'markdown' ? 'md' : 'txt')}
                title="Download prompt"
                aria-label="Download prompt file"
                className="h-9 px-2.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-100 text-xs font-mono inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.{copyFormat === 'json' ? 'json' : copyFormat === 'markdown' ? 'md' : 'txt'}</span>
              </button>
            </div>
          </div>

          {/* Client-Side Parameter Tuner (Zero API Calls) */}
          {showTuner && (
            <div className="px-5 py-4 border-t border-zinc-800/80 bg-zinc-900/60 space-y-4 animate-studio-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-200">
                  Live flag builder
                </span>
                <button
                  type="button"
                  onClick={() => setShowModifiers((prev) => !prev)}
                  className="text-xs text-zinc-400 hover:text-white transition-colors"
                >
                  {showModifiers ? 'Hide modifiers' : 'Quick modifiers'}
                </button>
              </div>

              {/* Aspect Ratio */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>Aspect ratio</span>
                  <span className="font-mono text-zinc-200 tabular-nums">--ar {mjParams.ar}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_ASPECT_RATIOS.map((ratio) => {
                    const active = mjParams.ar === ratio;
                    return (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => updateMjParam('ar', ratio)}
                        className={`h-7 px-2.5 rounded-md text-xs font-mono tabular-nums border transition-colors ${
                          active
                            ? 'bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold'
                            : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-600 hover:text-zinc-200'
                        }`}
                      >
                        {ratio}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Version + Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5">
                  {(['7', '6.1', 'niji 6'] as const).map((ver) => (
                    <button
                      key={ver}
                      type="button"
                      onClick={() => updateMjParam('version', ver)}
                      className={`h-7 px-2.5 rounded-md text-xs font-mono border transition-colors whitespace-nowrap ${
                        mjParams.version === ver
                          ? 'bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold'
                          : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-600 hover:text-zinc-200'
                      }`}
                    >
                      {ver === 'niji 6' ? 'niji 6' : `v ${ver}`}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3 text-xs text-zinc-300">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={mjParams.styleRaw}
                      onChange={(e) => updateMjParam('styleRaw', e.target.checked)}
                      className="rounded border-zinc-600 bg-zinc-900 accent-zinc-100"
                    />
                    <span className="font-mono">style raw</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={mjParams.tile}
                      onChange={(e) => updateMjParam('tile', e.target.checked)}
                      className="rounded border-zinc-600 bg-zinc-900 accent-zinc-100"
                    />
                    <span className="font-mono">tile</span>
                  </label>
                </div>
              </div>

              {/* Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <label className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Stylize</span>
                    <span className="font-mono text-zinc-200 tabular-nums">{mjParams.stylize}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1000}
                    step={25}
                    value={mjParams.stylize}
                    onChange={(e) => updateMjParam('stylize', Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>

                <label className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Chaos</span>
                    <span className="font-mono text-zinc-200 tabular-nums">{mjParams.chaos}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={mjParams.chaos}
                    onChange={(e) => updateMjParam('chaos', Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>

                <label className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Weird</span>
                    <span className="font-mono text-zinc-200 tabular-nums">{mjParams.weird}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3000}
                    step={100}
                    value={mjParams.weird}
                    onChange={(e) => updateMjParam('weird', Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>
              </div>

              {/* Optional One-Click Modifiers */}
              {showModifiers && (
                <div className="pt-3 border-t border-zinc-800/80 space-y-3">
                  {MODIFIER_GROUPS.map((group) => (
                    <div key={group.label} className="space-y-1.5">
                      <span className="text-xs text-zinc-500">{group.label}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {group.items.map((phrase) => {
                          const isPresent = prompt.toLowerCase().includes(phrase.toLowerCase());
                          return (
                            <button
                              key={phrase}
                              type="button"
                              onClick={() => handleToggleModifier(phrase)}
                              className={`h-7 px-2.5 rounded-md text-xs border inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                                isPresent
                                  ? 'bg-zinc-100 text-zinc-950 border-zinc-100 font-medium'
                                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-600 hover:text-zinc-200'
                              }`}
                            >
                              {isPresent ? <Minus className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                              <span>{phrase}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Negative Prompt View */}
      {activeTab === 'negative' && hasNegative && (
        <div
          id="negative-prompt-section"
          className="rounded-2xl bg-zinc-950 dark:bg-[#111114] text-zinc-100 border border-zinc-800/90 overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800/80 text-xs text-zinc-400">
            <span className="font-semibold text-zinc-200">Negative prompt</span>
            <span>Artifact & distortion suppression</span>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-sm leading-[1.7] font-mono text-zinc-200 whitespace-pre-wrap break-words min-h-[72px]">
              {negativePrompt}
            </p>
          </div>
          <div className="px-5 py-3.5 border-t border-zinc-800/80 bg-zinc-900/40 flex items-center justify-between">
            <button
              id="copy-negative-prompt-btn"
              type="button"
              onClick={handleCopyNegative}
              className={`h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                copiedKey === 'negative'
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'bg-white text-zinc-950 hover:bg-zinc-200'
              }`}
            >
              {copiedKey === 'negative' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy negative</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Enhancement Diff View */}
      {activeTab === 'diff' && hasDiff && (
        <div className="rounded-2xl bg-zinc-950 dark:bg-[#111114] text-zinc-100 border border-zinc-800/90 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-zinc-800/80 text-xs text-zinc-400">
            <span className="font-semibold text-zinc-200">Enhancement comparison</span>
            <div className="flex items-center gap-3">
              <span className="text-rose-300">Removed</span>
              <span className="text-emerald-300">Added</span>
            </div>
          </div>
          <div className="p-5 sm:p-6 text-sm leading-[1.85] font-mono break-words">
            {diffTokens.map((tok, idx) => {
              if (tok.type === 'added') {
                return (
                  <span
                    key={idx}
                    className="bg-emerald-500/20 text-emerald-200 rounded px-1 py-0.5 mr-1 inline"
                  >
                    {tok.text}
                  </span>
                );
              }
              if (tok.type === 'removed') {
                return (
                  <span
                    key={idx}
                    className="bg-rose-500/15 text-rose-300/90 line-through rounded px-1 py-0.5 mr-1 inline"
                  >
                    {tok.text}
                  </span>
                );
              }
              return (
                <span key={idx} className="text-zinc-300 mr-1">
                  {tok.text}
                </span>
              );
            })}
          </div>
          <div className="px-5 py-3.5 border-t border-zinc-800/80 bg-zinc-900/40 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (previousPromptBeforeImprove) {
                  onPromptChange(previousPromptBeforeImprove);
                  setActiveTab('positive');
                  showToast('Reverted to previous version', 'info');
                }
              }}
              className="h-9 px-3.5 rounded-lg border border-zinc-700 text-zinc-300 hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Revert enhancement</span>
            </button>
            <button
              type="button"
              onClick={handleCopyPositive}
              className="h-9 px-4 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy enhanced</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
