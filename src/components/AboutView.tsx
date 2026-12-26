import React from 'react';
import {
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Cpu,
  ArrowRight,
  Sliders,
} from 'lucide-react';
import { PageRoute } from '../types';

interface AboutViewProps {
  onBack: () => void;
  onNavigate?: (page: PageRoute) => void;
}

export const AboutView: React.FC<AboutViewProps> = ({ onBack, onNavigate }) => {
  const handleNav = (page: PageRoute) => {
    if (onNavigate) {
      onNavigate(page);
    } else {
      onBack();
    }
  };

  return (
    <div id="about-page" className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Back button */}
      <a
        href="/"
        id="about-back-button"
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
          <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
          <span>Product overview</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight mb-4 text-balance">
          About RePrompt
        </h1>
        <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed">
          RePrompt is a visual reverse-engineering engine for AI creators. Rather than providing generic image captions, it deconstructs composition, estimated optics, lighting schemes, materials, and textures into prompts tailored to recreate visually similar results in modern AI image generators.
        </p>
      </div>

      {/* Core Concept */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 p-6 mb-10">
        <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 mb-3">
          Visual reproduction architecture
        </h2>
        <div className="rounded-xl bg-white dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 px-4 py-3.5 my-3 text-zinc-800 dark:text-zinc-200 font-medium text-sm sm:text-base leading-relaxed">
          “Upload an image → Deconstruct visual dimensions → Receive a prompt formatted for Midjourney, FLUX, SD 3.5, or Gemini.”
        </div>
        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mt-3">
          Our vision pipeline focuses on visual characteristics that impact image generation: estimated lens looks, depth-of-field appearance, key and rim lighting direction, color temperature, and surface finishes.
        </p>
      </div>

      {/* Target Engines */}
      <div className="mb-10">
        <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 mb-4 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
          <span>Supported target AI engines</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
            <h3 className="font-semibold text-zinc-950 dark:text-zinc-100 text-sm mb-1">Midjourney v7</h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Concise visual language with automatic parameters (<code className="font-mono text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-1 py-0.5 rounded">--ar</code>, <code className="font-mono text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-1 py-0.5 rounded">--v 7</code>, and <code className="font-mono text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-1 py-0.5 rounded">--style raw</code> for photography).
            </p>
          </div>
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
            <h3 className="font-semibold text-zinc-950 dark:text-zinc-100 text-sm mb-1">FLUX 1.1 Pro</h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Natural descriptive language art direction, optical descriptions, and lighting physics without parameter flags.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
            <h3 className="font-semibold text-zinc-950 dark:text-zinc-100 text-sm mb-1">Stable Diffusion 3.5 Large</h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Structured descriptive clauses, balanced lighting modifiers, and focused negative prompts to prevent anatomical glitches.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
            <h3 className="font-semibold text-zinc-950 dark:text-zinc-100 text-sm mb-1">DALL-E 3 & Gemini</h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Fluent descriptive paragraphs emphasizing spatial relationships, ambiance, and subject appearance.
            </p>
          </div>
        </div>
      </div>

      {/* Detail Levels */}
      <div className="mb-10">
        <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 mb-4 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
          <span>Detail level options</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
            <h3 className="font-semibold text-zinc-950 dark:text-zinc-100 text-sm mb-1">Simple</h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Short, high-impact prompt (1–2 sentences) prioritizing the primary subject, main style, and lighting.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
            <h3 className="font-semibold text-zinc-950 dark:text-zinc-100 text-sm mb-1">Detailed</h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Balanced prompt (3–4 sentences) covering subject, composition, environment, colors, and textures.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
            <h3 className="font-semibold text-zinc-950 dark:text-zinc-100 text-sm mb-1">Professional</h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Structured high-fidelity prompt with technical visual details, estimated lens look, and surface finishes.
            </p>
          </div>
        </div>
      </div>

      {/* Cross Links */}
      <div className="p-6 rounded-2xl bg-zinc-100/70 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 mb-6">
        <h2 className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-3">
          Explore other pages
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
            href="/privacy"
            onClick={(e) => {
              e.preventDefault();
              handleNav('privacy');
            }}
            className="p-3 bg-white dark:bg-zinc-950/80 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 text-xs font-medium text-zinc-900 dark:text-zinc-100 flex items-center justify-between transition-colors"
          >
            <span>Privacy Policy</span>
            <ShieldCheck className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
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
            <ArrowRight className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
          </a>
        </div>
      </div>
    </div>
  );
};
