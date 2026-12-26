import React, { useState } from 'react';
import { VideoUpload } from './VideoUpload';
import { VideoPromptModeSelector } from './VideoPromptModeSelector';
import { VideoPromptResult } from './VideoPromptResult';
import { VideoPromptMode, VideoVisualAnalysis } from '../types';
import { useAuth } from '../lib/AuthContext';
import { useToast } from './Toast';
import {
  MAX_SAFE_REQUEST_BYTES,
  measureJsonPayloadBytes,
  optimizeVideoKeyframes,
} from '../lib/clientImageOptimizer';
import {
  ArrowRight,
  AlertCircle,
  Film,
  Image as ImageIcon,
  RefreshCw,
} from 'lucide-react';

interface VideoGeneratorViewProps {
  onSwitchToImage: () => void;
  onRequireAuth?: () => void;
}

export const VideoGeneratorView: React.FC<VideoGeneratorViewProps> = ({
  onSwitchToImage,
  onRequireAuth,
}) => {
  const { user, usage, loading, isConfigured, getAccessToken, refreshUsage } = useAuth();
  const { showToast } = useToast();
  const [videoName, setVideoName] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);
  const [frames, setFrames] = useState<string[]>([]);
  const [videoMode, setVideoMode] = useState<VideoPromptMode>('universal_video');

  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<string>('');
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(null);
  const [negativePrompt, setNegativePrompt] = useState<string>('');
  const [cameraMovement, setCameraMovement] = useState<string>('');
  const [analysis, setAnalysis] = useState<VideoVisualAnalysis | null>(null);
  const [modelUsed, setModelUsed] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleVideoSelected = (data: {
    videoSrc: string;
    videoName: string;
    frames: string[];
    duration: number;
  }) => {
    setVideoName(data.videoName);
    setFrames(data.frames);
    setDuration(data.duration);
    setErrorMsg(null);
  };

  const handleClearVideo = () => {
    setVideoName('');
    setFrames([]);
    setDuration(0);
    setGeneratedPrompt(null);
    setAnalysis(null);
    setErrorMsg(null);
  };

  const handleGenerateVideoPrompt = async () => {
    if (frames.length === 0) {
      setErrorMsg('Please upload a video clip or select a sample first.');
      return;
    }

    if (loading) {
      setErrorMsg('Checking authentication status, please wait...');
      return;
    }

    const token = await getAccessToken();
    if (isConfigured && !token) {
      onRequireAuth?.();
      setErrorMsg('Please sign in to analyze video clips.');
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);
    setLoadingStep('Preparing keyframes...');

    const step1 = setTimeout(() => {
      setLoadingStep('Analyzing camera motion...');
    }, 1500);

    const step2 = setTimeout(() => {
      setLoadingStep('Formatting director prompt...');
    }, 3800);

    try {
      let candidateFrames = frames;
      let payloadBody = { frames: candidateFrames, mode: videoMode };
      let serializedBytes = measureJsonPayloadBytes(payloadBody);

      if (serializedBytes > MAX_SAFE_REQUEST_BYTES) {
        setLoadingStep('Compressing keyframes...');
        candidateFrames = await optimizeVideoKeyframes(frames, 2.5 * 1024 * 1024);
        payloadBody = { frames: candidateFrames, mode: videoMode };
        serializedBytes = measureJsonPayloadBytes(payloadBody);
      }

      if (serializedBytes > MAX_SAFE_REQUEST_BYTES) {
        throw new Error(
          `Video keyframes payload (${(serializedBytes / (1024 * 1024)).toFixed(2)} MB) exceeds the safe 3.5 MB limit.`
        );
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch('/api/generate-video-prompt', {
        method: 'POST',
        headers,
        body: JSON.stringify(payloadBody),
      });

      const contentType = response.headers.get('content-type') || '';
      let data: any = null;
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        throw new Error(
          text.includes('<!doctype')
            ? 'Server route error. Please try again.'
            : text || 'Server returned an invalid response.'
        );
      }

      if (!response.ok || !data?.success) {
        if (response.status === 401) {
          onRequireAuth?.();
          throw new Error('Please sign in to analyze video clips.');
        }
        if (response.status === 403 || data?.code === 'LIMIT_REACHED') {
          await refreshUsage();
          throw new Error(data?.error || 'Generation limit reached.');
        }
        if (response.status === 429 && data?.code === 'DAILY_BETA_CAP_REACHED') {
          await refreshUsage();
          throw new Error(data?.error || 'Daily beta cap reached. Capacity resets at 00:00 UTC.');
        }
        if (response.status === 504 || data?.code === 'AI_TIMEOUT') {
          await refreshUsage();
          throw new Error('Video analysis timed out. Your credits were preserved.');
        }
        throw new Error(data?.error || 'Failed to analyze video clip.');
      }

      setGeneratedPrompt(data.prompt);
      setNegativePrompt(data.negativePrompt);
      setCameraMovement(data.cameraMovement);
      setAnalysis(data.analysis);
      setModelUsed(data.modelUsed || 'Gemini Vision Video');
      showToast('Video prompt generated');
      await refreshUsage();

      setTimeout(() => {
        const resultEl = document.getElementById('video-results-section');
        resultEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err: any) {
      const msg = err.message || 'An error occurred while analyzing the video.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      clearTimeout(step1);
      clearTimeout(step2);
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  const remaining = usage ? Math.max(0, usage.generationLimit - usage.generationsUsed) : null;

  return (
    <div id="video-generator-view" className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Editorial Hero Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 mb-8 border-b border-zinc-200/80 dark:border-zinc-800/80">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-zinc-950 dark:text-white tracking-tight leading-[1.1] text-balance">
            Reverse-engineer video clips into motion prompts
          </h1>
          <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-400 mt-3 leading-relaxed max-w-xl">
            Extract camera trajectory, subject momentum, temporal pacing, and lighting dynamics for Runway Gen-3, Luma, Kling, Sora, and Pika.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-3 shrink-0">
          <div className="inline-flex items-center p-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80">
            <button
              id="switch-to-image-mode-btn"
              type="button"
              onClick={onSwitchToImage}
              className="h-9 px-4 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Image</span>
            </button>
            <button
              id="current-video-mode-btn"
              type="button"
              className="h-9 px-4 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-2xs inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Video</span>
            </button>
          </div>

          {user && usage && remaining !== null && (
            <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
              {remaining} of {usage.generationLimit} credits remaining
            </div>
          )}
        </div>
      </div>

      {/* Two-Column Video Studio Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <section className="lg:col-span-6">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 sm:p-6">
            <VideoUpload
              onVideoSelected={handleVideoSelected}
              onClear={handleClearVideo}
              isLoading={isLoading}
            />
          </div>
        </section>

        <section className="lg:col-span-6">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 sm:p-6 space-y-6">
            <VideoPromptModeSelector
              selectedMode={videoMode}
              onSelectMode={setVideoMode}
              disabled={isLoading}
            />

            {videoName && duration > 0 && (
              <div className="pt-4 border-t border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span className="truncate font-medium text-zinc-700 dark:text-zinc-300 pr-3">
                  {videoName}
                </span>
                <span className="font-mono tabular-nums shrink-0">
                  {duration.toFixed(1)}s · {frames.length} frames
                </span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 text-red-700 dark:text-red-300 text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              id="generate-video-prompt-btn"
              type="button"
              disabled={isLoading || frames.length === 0}
              onClick={handleGenerateVideoPrompt}
              className={`w-full h-12 px-6 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                isLoading || frames.length === 0
                  ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-not-allowed'
                  : 'bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 active:scale-[0.99]'
              }`}
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>{loadingStep || 'Analyzing keyframes...'}</span>
                </>
              ) : (
                <>
                  <span>Generate video prompt</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </section>
      </div>

      {/* Results */}
      {(isLoading || (generatedPrompt && analysis)) && (
        <section id="video-results-section" className="mt-10 pt-10 border-t border-zinc-200/80 dark:border-zinc-800/80">
          {isLoading && !generatedPrompt ? (
            <div className="space-y-4">
              <div className="h-5 w-48 rounded-md studio-skeleton" />
              <div className="h-44 w-full rounded-2xl studio-skeleton" />
            </div>
          ) : generatedPrompt && analysis ? (
            <VideoPromptResult
              prompt={generatedPrompt}
              negativePrompt={negativePrompt}
              cameraMovement={cameraMovement}
              mode={videoMode}
              modelUsed={modelUsed}
              analysis={analysis}
              onPromptChange={setGeneratedPrompt}
              onRegenerate={handleGenerateVideoPrompt}
            />
          ) : null}
        </section>
      )}
    </div>
  );
};
