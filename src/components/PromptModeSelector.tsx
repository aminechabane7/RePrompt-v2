import React from 'react';
import { PromptMode } from '../types';

interface PromptModeSelectorProps {
  selectedMode: PromptMode;
  onSelectMode: (mode: PromptMode) => void;
  disabled?: boolean;
}

interface ModeOption {
  id: PromptMode;
  name: string;
  description: string;
}

const MODES: ModeOption[] = [
  {
    id: 'general',
    name: 'General',
    description: 'Balanced visual deconstruction suitable for any AI image generator.',
  },
  {
    id: 'photorealistic',
    name: 'Photorealistic',
    description: 'Estimated lens look, natural skin texture, catchlights, and lighting falloff.',
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    description: 'Widescreen framing, directional contrast, haze, and film color grading.',
  },
  {
    id: 'product_photography',
    name: 'Product photo',
    description: 'Diffused studio lighting, tactile material finishes, and clean isolation.',
  },
  {
    id: 'portrait',
    name: 'Portrait',
    description: 'Expression, focal length look, shallow depth of field, and skin tones.',
  },
  {
    id: 'fashion',
    name: 'Fashion',
    description: 'Garment drape, editorial styling, posing, and deliberate key lighting.',
  },
  {
    id: 'anime',
    name: 'Anime / Manga',
    description: 'Cel shading, expressive linework, and illustrative background depth.',
  },
  {
    id: 'illustration',
    name: 'Illustration',
    description: 'Expressive brushwork, textural layering, and stylized color harmony.',
  },
  {
    id: 'render_3d',
    name: '3D Render',
    description: 'Ambient occlusion, subsurface scattering, and physically based materials.',
  },
  {
    id: 'architecture',
    name: 'Architecture',
    description: 'Linear perspective, daylight geometry, and structural building finishes.',
  },
  {
    id: 'interior_design',
    name: 'Interior',
    description: 'Spatial layout, ambient interior light, textiles, and atmosphere.',
  },
  {
    id: 'social_media',
    name: 'Social creative',
    description: 'Strong focal subject, clean contrast, and high-clarity modern palette.',
  },
];

export const PromptModeSelector: React.FC<PromptModeSelectorProps> = ({
  selectedMode,
  onSelectMode,
  disabled = false,
}) => {
  const isModeActive = (id: PromptMode) =>
    selectedMode === id ||
    (selectedMode === 'universal' && id === 'general') ||
    (selectedMode === 'ultra_realistic' && id === 'photorealistic') ||
    (selectedMode === 'digital_art' && id === 'illustration') ||
    (selectedMode === 'cartoon' && id === 'render_3d');

  const activeMode = MODES.find((m) => isModeActive(m.id)) || MODES[0];

  return (
    <div id="prompt-mode-selector" className="w-full">
      <div className="flex items-baseline justify-between gap-2 mb-2.5">
        <label className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
          Style focus
        </label>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {activeMode.name}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {MODES.map((mode) => {
          const isSelected = isModeActive(mode.id);
          return (
            <button
              key={mode.id}
              type="button"
              id={`mode-option-${mode.id}`}
              disabled={disabled}
              onClick={() => onSelectMode(mode.id)}
              className={`h-9 px-3 rounded-lg text-xs font-medium text-left transition-all border whitespace-nowrap truncate ${
                isSelected
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-semibold'
                  : 'bg-white dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 hover:text-zinc-950 dark:hover:text-white'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              {mode.name}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
        {activeMode.description}
      </p>
    </div>
  );
};
