import React from 'react';
import { TargetEngine, DetailLevel } from '../types';

interface EngineOption {
  id: TargetEngine;
  name: string;
  shortName: string;
  syntaxNote: string;
}

const ENGINES: EngineOption[] = [
  {
    id: 'general',
    name: 'Universal',
    shortName: 'Universal',
    syntaxNote: 'Clean engine-agnostic descriptors portable to any model.',
  },
  {
    id: 'midjourney',
    name: 'Midjourney v7',
    shortName: 'Midjourney',
    syntaxNote: 'Structured descriptors with --ar, --v 7, and --style raw flags.',
  },
  {
    id: 'flux',
    name: 'FLUX 1.1 Pro',
    shortName: 'FLUX 1.1',
    syntaxNote: 'Rich natural-language photography direction without parameter flags.',
  },
  {
    id: 'stable_diffusion',
    name: 'SD 3.5 Large',
    shortName: 'SD 3.5',
    syntaxNote: 'Precision clauses paired with a tailored negative prompt.',
  },
  {
    id: 'dalle3',
    name: 'DALL-E 3',
    shortName: 'DALL-E 3',
    syntaxNote: 'Fluid prose focusing on composition, story, and atmosphere.',
  },
  {
    id: 'imagen',
    name: 'Gemini / Imagen',
    shortName: 'Imagen',
    syntaxNote: 'High-clarity spatial grounding and realistic surface descriptions.',
  },
];

const DETAIL_LEVELS: { id: DetailLevel; label: string; hint: string }[] = [
  { id: 'simple', label: 'Simple', hint: 'Concise 1–2 sentences' },
  { id: 'detailed', label: 'Detailed', hint: 'Balanced 3–4 sentences' },
  { id: 'professional', label: 'Professional', hint: 'Full optical & texture spec' },
];

interface EngineDetailSelectorProps {
  selectedEngine: TargetEngine;
  onSelectEngine: (engine: TargetEngine) => void;
  selectedDetail: DetailLevel;
  onSelectDetail: (detail: DetailLevel) => void;
  disabled?: boolean;
}

export const EngineDetailSelector: React.FC<EngineDetailSelectorProps> = ({
  selectedEngine,
  onSelectEngine,
  selectedDetail,
  onSelectDetail,
  disabled = false,
}) => {
  const activeEngine = ENGINES.find((e) => e.id === selectedEngine) || ENGINES[0];
  const activeDetail = DETAIL_LEVELS.find((d) => d.id === selectedDetail) || DETAIL_LEVELS[1];

  return (
    <div id="engine-detail-controls" className="w-full space-y-5">
      {/* Target Engine */}
      <div>
        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <label className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Target engine
          </label>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
            {activeEngine.name}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {ENGINES.map((eng) => {
            const isSelected = selectedEngine === eng.id;
            return (
              <button
                key={eng.id}
                type="button"
                id={`target-engine-${eng.id}`}
                disabled={disabled}
                onClick={() => onSelectEngine(eng.id)}
                className={`h-10 px-3 rounded-lg text-xs font-medium text-left transition-all border whitespace-nowrap truncate ${
                  isSelected
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-semibold'
                    : 'bg-white dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 hover:text-zinc-950 dark:hover:text-white'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                {eng.name}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
          {activeEngine.syntaxNote}
        </p>
      </div>

      {/* Detail Depth Segmented Control */}
      <div>
        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <label className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Detail depth
          </label>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {activeDetail.hint}
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Prompt detail depth"
          className="grid grid-cols-3 p-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80 gap-1"
        >
          {DETAIL_LEVELS.map((lvl) => {
            const isSelected = selectedDetail === lvl.id;
            return (
              <button
                key={lvl.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                id={`detail-level-${lvl.id}`}
                disabled={disabled}
                onClick={() => onSelectDetail(lvl.id)}
                className={`h-9 px-3 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                  isSelected
                    ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-2xs font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                {lvl.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
