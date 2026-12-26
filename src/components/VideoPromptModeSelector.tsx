import React from 'react';
import { VideoPromptMode } from '../types';

interface VideoPromptModeSelectorProps {
  selectedMode: VideoPromptMode;
  onSelectMode: (mode: VideoPromptMode) => void;
  disabled?: boolean;
}

interface VideoModeOption {
  id: VideoPromptMode;
  name: string;
  tagline: string;
}

const VIDEO_MODES: VideoModeOption[] = [
  {
    id: 'universal_video',
    name: 'Universal Video',
    tagline: 'Balanced cinematic director prompt portable across modern video models.',
  },
  {
    id: 'runway_gen3',
    name: 'Runway Gen-3',
    tagline: 'Uses bracketed camera directives, lens focal look, and motion pacing.',
  },
  {
    id: 'luma_dream_machine',
    name: 'Luma Dream Machine',
    tagline: 'Emphasizes continuous camera physics, inertia, and trajectory.',
  },
  {
    id: 'kling',
    name: 'Kling 1.5 / Hailuo',
    tagline: 'Focuses on subject kinetics, physical weight, and atmospheric light.',
  },
  {
    id: 'sora',
    name: 'OpenAI Sora',
    tagline: 'Dense narrative cinematography with coherent temporal evolution.',
  },
  {
    id: 'pika',
    name: 'Pika 2.0',
    tagline: 'Compact phrasing paired with pan, zoom, and motion strength cues.',
  },
];

export const VideoPromptModeSelector: React.FC<VideoPromptModeSelectorProps> = ({
  selectedMode,
  onSelectMode,
  disabled = false,
}) => {
  const active = VIDEO_MODES.find((m) => m.id === selectedMode) || VIDEO_MODES[0];

  return (
    <div id="video-prompt-mode-selector" className="w-full">
      <div className="flex items-baseline justify-between gap-2 mb-2.5">
        <label className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
          Target video engine
        </label>
        <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
          {active.name}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {VIDEO_MODES.map((option) => {
          const isSelected = selectedMode === option.id;
          return (
            <button
              id={`video-mode-${option.id}`}
              key={option.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectMode(option.id)}
              className={`h-10 px-3 rounded-lg border text-xs font-medium text-left transition-all whitespace-nowrap truncate ${
                isSelected
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-semibold'
                  : 'bg-white dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              {option.name}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
        {active.tagline}
      </p>
    </div>
  );
};
