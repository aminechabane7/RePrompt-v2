import React, { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  RotateCw,
  Layers,
  Pencil,
} from 'lucide-react';
import { VideoPromptMode, VideoVisualAnalysis } from '../types';
import { estimateTokens, triggerFileDownload } from '../lib/promptFormatter';
import { useToast } from './Toast';

interface VideoPromptResultProps {
  prompt: string;
  negativePrompt: string;
  cameraMovement: string;
  analysis: VideoVisualAnalysis;
  mode: VideoPromptMode;
  modelUsed: string;
  onPromptChange: (nextPrompt: string) => void;
  onRegenerate: () => void;
}

export const VideoPromptResult: React.FC<VideoPromptResultProps> = ({
  prompt,
  negativePrompt,
  cameraMovement,
  analysis,
  mode,
  modelUsed,
  onPromptChange,
  onRegenerate,
}) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'positive' | 'negative'>('positive');
  const [isEditing, setIsEditing] = useState(false);
  const [copiedType, setCopiedType] = useState<'positive' | 'negative' | 'both' | null>(null);

  const wordCount = useMemo(
    () => (prompt.trim() ? prompt.trim().split(/\s+/).length : 0),
    [prompt]
  );
  const tokenCount = useMemo(() => estimateTokens(prompt), [prompt]);

  const copyToClipboard = async (text: string, type: 'positive' | 'negative' | 'both', msg: string) => {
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
    setCopiedType(type);
    showToast(msg);
    setTimeout(() => setCopiedType((curr) => (curr === type ? null : curr)), 2000);
  };

  const handleCopyBoth = () => {
    const combined = `Camera movement: ${cameraMovement}\n\nVideo prompt:\n${prompt}\n\nNegative prompt:\n${negativePrompt}`;
    copyToClipboard(combined, 'both', 'Copied positive and negative prompts');
  };

  const handleDownload = () => {
    const content = `RePrompt Video Director Spec (${mode.replace(/_/g, ' ')})
Camera Movement: ${cameraMovement}

Positive Video Prompt:
${prompt}

Negative Video Prompt:
${negativePrompt}

Cinematography Breakdown:
- Camera motion: ${analysis.cameraMotion}
- Subject kinematics: ${analysis.subjectKinematics}
- Temporal pacing: ${analysis.temporalPacing}
- Lighting & atmosphere: ${analysis.lightingAtmosphere}
- Cinematic framing: ${analysis.cinematicFraming}
- Visual style: ${analysis.visualStyle}

Model: ${modelUsed}`;

    triggerFileDownload(
      content,
      `reprompt-video-${mode}-${new Date().toISOString().slice(0, 10)}.txt`,
      'text/plain;charset=utf-8'
    );
    showToast('Downloaded video prompt spec');
  };

  const breakdownRows = [
    { key: 'camera', title: 'Camera motion', text: analysis.cameraMotion },
    { key: 'kinetics', title: 'Subject kinematics', text: analysis.subjectKinematics },
    { key: 'pacing', title: 'Temporal pacing', text: analysis.temporalPacing },
    { key: 'lighting', title: 'Lighting & atmosphere', text: analysis.lightingAtmosphere },
    { key: 'framing', title: 'Cinematic framing', text: analysis.cinematicFraming },
    { key: 'style', title: 'Visual style', text: analysis.visualStyle },
  ].filter((r) => Boolean(r.text));

  return (
    <div id="video-prompt-result" className="w-full space-y-5 animate-studio-in">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold tracking-tight text-zinc-950 dark:text-white">
            Director video prompt
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
            <span>{mode.replace(/_/g, ' ')}</span>
            {cameraMovement && (
              <>
                <span aria-hidden="true">·</span>
                <span>{cameraMovement}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center bg-zinc-200/70 dark:bg-zinc-800/80 p-0.5 rounded-lg text-xs font-medium">
          <button
            id="video-tab-positive"
            type="button"
            onClick={() => setActiveTab('positive')}
            className={`h-8 px-3 rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'positive'
                ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-2xs font-semibold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            Video prompt
          </button>
          <button
            id="video-tab-negative"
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
        </div>
      </div>

      {/* Prompt Output Box */}
      <div className="rounded-2xl bg-zinc-950 dark:bg-[#111114] text-zinc-100 border border-zinc-800/90 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800/80 text-xs font-mono text-zinc-400 tabular-nums">
          <span>
            {activeTab === 'positive'
              ? `${wordCount} words · ~${tokenCount} tokens`
              : 'Flicker, warp & morph suppression'}
          </span>
          {activeTab === 'positive' && (
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition-colors"
            >
              <Pencil className="w-3 h-3" />
              <span>{isEditing ? 'Done' : 'Edit'}</span>
            </button>
          )}
        </div>

        <div className="p-5 sm:p-6">
          {activeTab === 'positive' ? (
            isEditing ? (
              <textarea
                aria-label="Edit generated video prompt"
                value={prompt}
                onChange={(e) => onPromptChange(e.target.value)}
                rows={5}
                className="w-full bg-zinc-900/70 text-zinc-100 border border-zinc-700 rounded-xl p-3.5 text-sm leading-relaxed font-mono focus:outline-none focus:ring-2 focus:ring-zinc-400"
              />
            ) : (
              <div
                id="generated-video-prompt-text"
                className="text-sm sm:text-[15px] leading-[1.7] font-mono text-zinc-100 whitespace-pre-wrap break-words min-h-[84px]"
              >
                {prompt}
              </div>
            )
          ) : (
            <div
              id="negative-video-prompt-text"
              className="text-sm leading-[1.7] font-mono text-zinc-200 whitespace-pre-wrap break-words min-h-[84px]"
            >
              {negativePrompt}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-zinc-800/80 bg-zinc-900/40 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              id={activeTab === 'positive' ? 'copy-video-prompt-btn' : 'copy-negative-video-prompt-btn'}
              type="button"
              onClick={() =>
                activeTab === 'positive'
                  ? copyToClipboard(prompt, 'positive', 'Copied video prompt')
                  : copyToClipboard(negativePrompt, 'negative', 'Copied negative prompt')
              }
              className={`h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                copiedType === activeTab
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'bg-white text-zinc-950 hover:bg-zinc-200'
              }`}
            >
              {copiedType === activeTab ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{activeTab === 'positive' ? 'Copy prompt' : 'Copy negative'}</span>
                </>
              )}
            </button>

            <button
              id="copy-both-video-btn"
              type="button"
              onClick={handleCopyBoth}
              className="h-9 px-3.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Copy both</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              id="regenerate-video-btn"
              type="button"
              onClick={onRegenerate}
              aria-label="Re-analyze video keyframes"
              className="h-9 w-9 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-100 inline-flex items-center justify-center transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              id="download-video-prompt-btn"
              type="button"
              onClick={handleDownload}
              className="h-9 px-2.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-100 text-xs font-mono inline-flex items-center gap-1 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.txt</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hairline Cinematography Breakdown Grid */}
      {breakdownRows.length > 0 && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
            <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
              Cinematography breakdown
            </h4>
          </div>
          <dl className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {breakdownRows.map((row, idx) => (
              <div
                key={row.key}
                className={`p-5 border-b border-zinc-200/70 dark:border-zinc-800/70 ${
                  idx % 3 !== 2 ? 'lg:border-r lg:border-zinc-200/70 lg:dark:border-zinc-800/70' : ''
                }`}
              >
                <dt className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                  {row.title}
                </dt>
                <dd className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {row.text}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
};
