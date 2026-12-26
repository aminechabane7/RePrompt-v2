/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { ImageUploader, UploadedImageInfo } from './components/ImageUploader';
import { PromptModeSelector } from './components/PromptModeSelector';
import { EngineDetailSelector } from './components/EngineDetailSelector';
import { PromptResult } from './components/PromptResult';
import { AnalysisPanel } from './components/AnalysisPanel';
import { HistoryModal } from './components/HistoryModal';
import { AuthModal } from './components/AuthModal';
import { AccountView } from './components/AccountView';
import { AboutView } from './components/AboutView';
import { PrivacyView } from './components/PrivacyView';
import { TermsView } from './components/TermsView';
import { ContactView } from './components/ContactView';
import { VideoGeneratorView } from './components/VideoGeneratorView';
import { ResetPasswordView } from './components/ResetPasswordView';
import { useAuth } from './lib/AuthContext';
import { useToast } from './components/Toast';
import {
  MAX_SAFE_REQUEST_BYTES,
  measureJsonPayloadBytes,
  optimizeImageForUpload,
} from './lib/clientImageOptimizer';
import { extractImageSignals, ImageSignalReport } from './lib/imageColorExtractor';
import {
  PromptMode,
  TargetEngine,
  DetailLevel,
  VisualAnalysis,
  PromptHistoryItem,
  PageRoute,
} from './types';
import { ArrowRight, AlertCircle, RefreshCw, Film, Image as ImageIcon } from 'lucide-react';

const PAGE_METADATA: Record<PageRoute | 'account', { path: string; title: string; desc: string }> = {
  generator: {
    path: '/',
    title: 'RePrompt – Image to Prompt Generator for AI Visuals',
    desc: 'Upload any image to reverse-engineer detailed, copy-ready AI prompts and negative prompts for Midjourney v7, FLUX 1.1 Pro, SD 3.5 Large, and Gemini.',
  },
  video_generator: {
    path: '/video-to-prompt',
    title: 'Video to Prompt – AI Cinematography & Video Prompt Generator | RePrompt',
    desc: 'Upload any video clip to extract camera trajectories, subject kinetics, and temporal lighting for Runway Gen-3, Luma Dream Machine, Sora, and Kling.',
  },
  about: {
    path: '/about',
    title: 'About RePrompt – AI Prompt Reverse-Engineering Engine',
    desc: 'Learn how RePrompt deconstructs composition, estimated optics, lighting schemes, and textures into precision prompts for top AI generators.',
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy – Zero-Storage Architecture | RePrompt',
    desc: 'Our zero-storage guarantee ensures your uploaded images and video frames are never stored, written to disk, or used for model training.',
  },
  terms: {
    path: '/terms',
    title: 'Terms of Use | RePrompt',
    desc: 'Terms of service and acceptable use agreement for the RePrompt AI image-to-prompt generation tool.',
  },
  contact: {
    path: '/contact',
    title: 'Contact & Support | RePrompt',
    desc: 'Get in touch with the RePrompt team for questions, feedback, or support regarding AI prompt reverse-engineering.',
  },
  account: {
    path: '/account',
    title: 'My Account & Usage | RePrompt',
    desc: 'Manage your RePrompt account, view server-enforced usage allowances, and plan details.',
  },
};

export default function App() {
  const {
    user,
    session,
    usage,
    loading,
    refreshUsage,
    getAccessToken,
    isConfigured,
    isPasswordRecovery,
    recoveryError,
    clearPasswordRecovery,
  } = useAuth();
  const { showToast } = useToast();

  const [activePage, setActivePage] = useState<PageRoute | 'account'>('generator');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageInfo, setImageInfo] = useState<UploadedImageInfo | null>(null);
  const [imageSignals, setImageSignals] = useState<ImageSignalReport | null>(null);

  // Core generation controls
  const [promptMode, setPromptMode] = useState<PromptMode>('general');
  const [targetEngine, setTargetEngine] = useState<TargetEngine>('midjourney');
  const [detailLevel, setDetailLevel] = useState<DetailLevel>('detailed');

  // Generation execution state
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<string>('');
  const [isImproving, setIsImproving] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(null);
  const [originalPrompt, setOriginalPrompt] = useState<string | null>(null);
  const [previousPromptBeforeImprove, setPreviousPromptBeforeImprove] = useState<string | null>(null);
  const [negativePrompt, setNegativePrompt] = useState<string>('');
  const [analysis, setAnalysis] = useState<VisualAnalysis | null>(null);
  const [detectedStyle, setDetectedStyle] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<string>('16:9');
  const [modelUsed, setModelUsed] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modals state
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup' | 'forgot'>('signin');

  // Synchronize URL, canonical, title, and meta tags
  const navigateTo = useCallback((page: PageRoute | 'account', replace = false) => {
    setActivePage(page);
    const meta = PAGE_METADATA[page] || PAGE_METADATA.generator;

    if (replace) {
      window.history.replaceState(null, '', meta.path);
    } else if (window.location.pathname !== meta.path) {
      window.history.pushState(null, '', meta.path);
    }

    document.title = meta.title;

    const canonicalLink = document.querySelector("link[rel='canonical']");
    if (canonicalLink) {
      const origin = window.location.origin;
      canonicalLink.setAttribute('href', `${origin}${meta.path === '/' ? '/' : meta.path}`);
    }

    const metaDesc = document.querySelector("meta[name='description']");
    if (metaDesc) metaDesc.setAttribute('content', meta.desc);
    const ogDesc = document.querySelector("meta[property='og:description']");
    if (ogDesc) ogDesc.setAttribute('content', meta.desc);
    const twDesc = document.querySelector("meta[name='twitter:description']");
    if (twDesc) twDesc.setAttribute('content', meta.desc);

    const ogTitle = document.querySelector("meta[property='og:title']");
    if (ogTitle) ogTitle.setAttribute('content', meta.title);
    const twTitle = document.querySelector("meta[name='twitter:title']");
    if (twTitle) twTitle.setAttribute('content', meta.title);

    const ogUrl = document.querySelector("meta[property='og:url']");
    if (ogUrl) {
      const origin = window.location.origin;
      ogUrl.setAttribute('content', `${origin}${meta.path === '/' ? '/' : meta.path}`);
    }
  }, []);

  // URL route listener
  useEffect(() => {
    const detectPage = (): PageRoute | 'account' => {
      const p = window.location.pathname.toLowerCase();
      if (p.includes('/video-to-prompt') || p.includes('/video')) return 'video_generator';
      if (p.includes('/about')) return 'about';
      if (p.includes('/privacy')) return 'privacy';
      if (p.includes('/terms')) return 'terms';
      if (p.includes('/contact')) return 'contact';
      if (p.includes('/account')) return 'account';
      return 'generator';
    };

    const initial = detectPage();
    navigateTo(initial, true);

    const onPopState = () => {
      const detected = detectPage();
      setActivePage(detected);
      const meta = PAGE_METADATA[detected] || PAGE_METADATA.generator;
      document.title = meta.title;
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [navigateTo]);

  // Run fast client-side color palette & optical signal analysis whenever image changes
  useEffect(() => {
    if (!selectedImage) {
      setImageSignals(null);
      return;
    }
    let cancelled = false;
    extractImageSignals(selectedImage)
      .then((report) => {
        if (!cancelled) {
          setImageSignals(report);
        }
      })
      .catch(() => {
        if (!cancelled) setImageSignals(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedImage]);

  const handleOpenAuth = useCallback((mode: 'signin' | 'signup' | 'forgot') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  const handleSelectHistoryPrompt = (item: PromptHistoryItem) => {
    setPromptMode(item.mode);
    if (item.targetEngine) setTargetEngine(item.targetEngine);
    if (item.detailLevel) setDetailLevel(item.detailLevel);
    if (item.detectedStyle) setDetectedStyle(item.detectedStyle);
    if (item.aspectRatio) setAspectRatio(item.aspectRatio);
    setGeneratedPrompt(item.prompt);
    setOriginalPrompt(item.prompt);
    setPreviousPromptBeforeImprove(null);
    setNegativePrompt(item.negativePrompt || '');
    setAnalysis(item.analysis);
    setModelUsed(item.modelUsed);
    setActivePage('generator');
    showToast('Loaded prompt from history', 'info');
  };

  // Global clipboard paste support (Ctrl+V / Cmd+V anywhere on the generator page)
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      if (activePage !== 'generator' || isLoading || isAuthModalOpen || isHistoryOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;
          if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type.toLowerCase())) {
            showToast('Unsupported pasted format. Use JPEG, PNG, or WEBP.', 'error');
            return;
          }
          if (file.size > 10 * 1024 * 1024) {
            showToast('Pasted image exceeds 10 MB limit.', 'error');
            return;
          }
          e.preventDefault();
          try {
            const opt = await optimizeImageForUpload(file, file.name || 'pasted-image.png');
            setSelectedImage(opt.dataUrl);
            setImageInfo({
              name: file.name || 'Clipboard image',
              size: `${(opt.optimizedBytes / (1024 * 1024)).toFixed(2)} MB`,
              originalBytes: opt.originalBytes,
              optimizedBytes: opt.optimizedBytes,
              width: opt.width,
              height: opt.height,
            });
            setErrorMsg(null);
            showToast('Image pasted from clipboard');
          } catch {
            showToast('Failed to read pasted image.', 'error');
          }
          return;
        }
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [activePage, isLoading, isAuthModalOpen, isHistoryOpen, showToast]);

  // Main Generation Action with Auth & Server Credit Enforcement
  const handleGeneratePrompt = useCallback(async () => {
    if (!selectedImage) {
      setErrorMsg('Please upload an image or select a reference preset first.');
      return;
    }

    if (loading) {
      setErrorMsg('Checking authentication status, please wait a moment...');
      return;
    }

    const token = await getAccessToken();

    if (isConfigured && !token) {
      handleOpenAuth('signin');
      setErrorMsg('Please sign in or create an account to generate prompts.');
      return;
    }

    if (!usage) {
      setErrorMsg('Verifying generation credits. Please try again in a moment.');
      return;
    }
    if (usage.remaining <= 0) {
      setErrorMsg(
        `Generation limit reached (${usage.generationsUsed}/${usage.generationLimit} used). Check your account for details.`
      );
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);
    setLoadingStep('Preparing image...');

    const stepTimer1 = setTimeout(() => {
      setLoadingStep('Analyzing lighting & composition...');
    }, 1500);

    const stepTimer2 = setTimeout(() => {
      setLoadingStep('Formatting prompt...');
    }, 3800);

    try {
      let imagePayload = selectedImage;
      let payloadBody = {
        image: imagePayload,
        mode: promptMode,
        targetEngine,
        detailLevel,
      };

      let serializedBytes = measureJsonPayloadBytes(payloadBody);

      if (serializedBytes > MAX_SAFE_REQUEST_BYTES) {
        setLoadingStep('Compressing payload...');
        const reOpt = await optimizeImageForUpload(imagePayload, 'image.jpg', 2.5 * 1024 * 1024);
        imagePayload = reOpt.dataUrl;
        payloadBody = {
          image: imagePayload,
          mode: promptMode,
          targetEngine,
          detailLevel,
        };
        serializedBytes = measureJsonPayloadBytes(payloadBody);
      }

      if (serializedBytes > MAX_SAFE_REQUEST_BYTES) {
        throw new Error(
          `The image payload (${(serializedBytes / (1024 * 1024)).toFixed(2)} MB) exceeds the safe 3.5 MB request budget. Please select a smaller image.`
        );
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      } else if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      }

      const response = await fetch('/api/generate-prompt', {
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
            ? 'Server route error. Please reload or try again.'
            : text || 'Server returned an invalid response.'
        );
      }

      if (!response.ok || !data?.success) {
        if (response.status === 401) {
          handleOpenAuth('signin');
          throw new Error('Please sign in to generate prompts.');
        }
        if (data?.code === 'EMAIL_NOT_VERIFIED') {
          throw new Error(data?.error || 'Please verify your email address to unlock AI generations.');
        }
        if (response.status === 403 || data?.code === 'LIMIT_REACHED') {
          await refreshUsage();
          throw new Error(
            `Generation limit reached (${usage.generationLimit} of ${usage.generationLimit} used).`
          );
        }
        if (response.status === 429 && data?.code === 'DAILY_BETA_CAP_REACHED') {
          await refreshUsage();
          throw new Error(
            data?.error ||
              'The daily beta generation limit has been reached across the platform. Capacity resets daily at 00:00 UTC.'
          );
        }
        if (response.status === 504 || data?.code === 'AI_TIMEOUT') {
          await refreshUsage();
          throw new Error('AI analysis timed out. Your credits were preserved. Please try again.');
        }
        throw new Error(data?.error || 'Failed to analyze image and generate prompt.');
      }

      setGeneratedPrompt(data.prompt);
      setOriginalPrompt(data.prompt);
      setPreviousPromptBeforeImprove(null);
      setNegativePrompt(data.negativePrompt || '');
      setAnalysis(data.analysis);
      setDetectedStyle(data.detectedStyle || '');
      setAspectRatio(data.aspectRatio || imageSignals?.aspectRatioLabel || '16:9');
      setModelUsed(data.modelUsed || 'Gemini Vision');
      showToast('Prompt generated');

      await refreshUsage();

      setTimeout(() => {
        const resultEl = document.getElementById('results-section');
        resultEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err: any) {
      const msg = err.message || 'An error occurred while analyzing the image.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setIsLoading(false);
      setLoadingStep('');
    }
  }, [
    selectedImage,
    loading,
    getAccessToken,
    isConfigured,
    handleOpenAuth,
    usage,
    promptMode,
    targetEngine,
    detailLevel,
    session?.access_token,
    refreshUsage,
    imageSignals?.aspectRatioLabel,
    showToast,
  ]);

  // Improve Prompt Action
  const handleImprovePrompt = async () => {
    if (!generatedPrompt) return;
    setIsImproving(true);
    const snapshot = generatedPrompt;
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      const token = await getAccessToken();
      const activeToken = token || session?.access_token;
      if (activeToken) {
        headers['Authorization'] = `Bearer ${activeToken}`;
      }

      const response = await fetch('/api/improve-prompt', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt: generatedPrompt,
          mode: promptMode,
          targetEngine,
          detailLevel,
        }),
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

      if (data?.success && data?.improvedPrompt) {
        setPreviousPromptBeforeImprove(snapshot);
        setGeneratedPrompt(data.improvedPrompt);
        await refreshUsage();
        showToast('Prompt enhanced — open Diff to compare');
      } else {
        if (response.status === 429 || data?.code === 'DAILY_BETA_CAP_REACHED') {
          await refreshUsage();
        }
        throw new Error(data?.error || 'Failed to enhance prompt.');
      }
    } catch (err: any) {
      const msg = err.message || 'Unable to enhance prompt.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setIsImproving(false);
    }
  };

  // Global keyboard shortcuts (Cmd/Ctrl+Enter to generate, Cmd/Ctrl+Shift+C to copy, Escape to close modals)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isHistoryOpen) setIsHistoryOpen(false);
        if (isAuthModalOpen) setIsAuthModalOpen(false);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && activePage === 'generator') {
        if (selectedImage && !isLoading && !isHistoryOpen && !isAuthModalOpen) {
          e.preventDefault();
          handleGeneratePrompt();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'c' && generatedPrompt) {
        e.preventDefault();
        navigator.clipboard?.writeText(generatedPrompt).then(() => {
          showToast('Copied prompt to clipboard');
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activePage,
    selectedImage,
    isLoading,
    isHistoryOpen,
    isAuthModalOpen,
    generatedPrompt,
    handleGeneratePrompt,
    showToast,
  ]);

  const remaining = usage ? Math.max(0, usage.generationLimit - usage.generationsUsed) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f7f8] dark:bg-[#0b0b0d] text-zinc-900 dark:text-zinc-100 selection:bg-zinc-900 selection:text-white dark:selection:bg-zinc-100 dark:selection:text-zinc-900 overflow-x-hidden transition-colors">
      <Header
        activePage={activePage as PageRoute}
        onNavigate={(page) => {
          navigateTo(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenAuthModal={handleOpenAuth}
      />

      <main className="flex-1">
        {isPasswordRecovery || recoveryError ? (
          <div className="py-12 sm:py-20 px-4 sm:px-6 flex items-center justify-center">
            <ResetPasswordView
              onComplete={() => {
                clearPasswordRecovery();
                navigateTo('generator');
              }}
              onRequestNewLink={() => {
                clearPasswordRecovery();
                handleOpenAuth('forgot');
              }}
            />
          </div>
        ) : (
          <>
            {activePage === 'account' && (
              <AccountView
                onBack={() => {
                  navigateTo('generator');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onNavigate={(page) => {
                  navigateTo(page);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activePage === 'about' && (
              <AboutView
                onBack={() => {
                  navigateTo('generator');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onNavigate={(page) => {
                  navigateTo(page);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activePage === 'privacy' && (
              <PrivacyView
                onBack={() => {
                  navigateTo('generator');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onNavigate={(page) => {
                  navigateTo(page);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activePage === 'terms' && (
              <TermsView
                onBack={() => {
                  navigateTo('generator');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onNavigate={(page) => {
                  navigateTo(page);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activePage === 'contact' && (
              <ContactView
                onBack={() => {
                  navigateTo('generator');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onNavigate={(page) => {
                  navigateTo(page);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activePage === 'video_generator' && (
              <VideoGeneratorView
                onSwitchToImage={() => {
                  navigateTo('generator');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onRequireAuth={() => handleOpenAuth('signin')}
              />
            )}

            {activePage === 'generator' && (
              <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
                {/* Editorial Top Hero Bar */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 mb-8 border-b border-zinc-200/80 dark:border-zinc-800/80">
                  <div className="max-w-2xl">
                    <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-zinc-950 dark:text-white tracking-tight leading-[1.1] text-balance">
                      Turn any image into an engine-ready prompt
                    </h1>
                    <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-400 mt-3 leading-relaxed max-w-xl">
                      Deconstruct lighting, optics, palette, and composition into structured prompts for Midjourney v7, FLUX 1.1 Pro, SD 3.5, DALL-E 3, and Imagen.
                    </p>
                  </div>

                  {/* Workspace Mode Switcher + Subtle Credit Indicator */}
                  <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-3 shrink-0">
                    <div className="inline-flex items-center p-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80">
                      <a
                        href="/"
                        id="tab-image-mode-btn"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateTo('generator');
                        }}
                        className="h-9 px-4 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-2xs inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Image</span>
                      </a>
                      <a
                        href="/video-to-prompt"
                        id="tab-video-mode-btn"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateTo('video_generator');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="h-9 px-4 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Film className="w-3.5 h-3.5" />
                        <span>Video</span>
                      </a>
                    </div>

                    {user && usage && remaining !== null && (
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums flex items-center gap-2">
                        <span>
                          {remaining} of {usage.generationLimit} credits remaining
                        </span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => navigateTo('account')}
                          className="text-zinc-700 dark:text-zinc-300 underline hover:text-zinc-950 dark:hover:text-white font-sans font-medium"
                        >
                          Account
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Two-Column 1440px Studio Workbench */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                  {/* Left Studio Canvas (Image Dropzone, Preview, Live Palette & Optical Readout) */}
                  <section aria-label="Reference image canvas" className="lg:col-span-6 space-y-6">
                    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 sm:p-6">
                      <ImageUploader
                        selectedImage={selectedImage}
                        imageInfo={imageInfo}
                        signals={imageSignals}
                        onImageSelected={(dataUrl, info) => {
                          setSelectedImage(dataUrl);
                          setImageInfo(info);
                          setErrorMsg(null);
                        }}
                        onClearImage={() => {
                          setSelectedImage(null);
                          setImageInfo(null);
                          setImageSignals(null);
                          setGeneratedPrompt(null);
                          setOriginalPrompt(null);
                          setPreviousPromptBeforeImprove(null);
                          setAnalysis(null);
                          setErrorMsg(null);
                        }}
                        isLoading={isLoading}
                      />
                    </div>
                  </section>

                  {/* Right Inspector Column (Engine, Depth, Style Focus, Primary Action) */}
                  <section aria-label="Prompt generation settings" className="lg:col-span-6 space-y-6">
                    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 sm:p-6 space-y-6">
                      <EngineDetailSelector
                        selectedEngine={targetEngine}
                        onSelectEngine={setTargetEngine}
                        selectedDetail={detailLevel}
                        onSelectDetail={setDetailLevel}
                        disabled={isLoading}
                      />

                      <div className="border-t border-zinc-200/80 dark:border-zinc-800/80 pt-6">
                        <PromptModeSelector
                          selectedMode={promptMode}
                          onSelectMode={(mode) => setPromptMode(mode)}
                          disabled={isLoading}
                        />
                      </div>

                      {errorMsg && (
                        <div
                          role="alert"
                          className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 text-red-700 dark:text-red-300 text-xs flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{errorMsg}</span>
                          </div>
                          {!user && isConfigured && (
                            <button
                              type="button"
                              onClick={() => handleOpenAuth('signup')}
                              className="h-8 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold text-xs shrink-0 whitespace-nowrap"
                            >
                              Sign up
                            </button>
                          )}
                        </div>
                      )}

                      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <button
                          id="generate-prompt-submit"
                          type="button"
                          disabled={isLoading || !selectedImage}
                          onClick={handleGeneratePrompt}
                          className={`flex-1 h-12 px-6 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                            isLoading || !selectedImage
                              ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-not-allowed'
                              : 'bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 active:scale-[0.99]'
                          }`}
                        >
                          {isLoading ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              <span>{loadingStep || 'Analyzing...'}</span>
                            </>
                          ) : (
                            <>
                              <span>Generate prompt</span>
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </button>

                        <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono text-zinc-400 dark:text-zinc-500 shrink-0">
                          <kbd className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px]">
                            ⌘
                          </kbd>
                          <kbd className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px]">
                            ↵
                          </kbd>
                        </span>
                      </div>
                    </div>
                  </section>
                </div>

                {/* Output Workshop & Visual Deconstruction */}
                {(isLoading || (generatedPrompt && analysis)) && (
                  <section id="results-section" className="mt-10 pt-10 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-6">
                    {isLoading && !generatedPrompt ? (
                      <div className="space-y-4">
                        <div className="h-5 w-48 rounded-md studio-skeleton" />
                        <div className="h-44 w-full rounded-2xl studio-skeleton" />
                      </div>
                    ) : generatedPrompt && analysis ? (
                      <>
                        <PromptResult
                          prompt={generatedPrompt}
                          originalPrompt={originalPrompt}
                          previousPromptBeforeImprove={previousPromptBeforeImprove}
                          negativePrompt={negativePrompt}
                          mode={promptMode}
                          targetEngine={targetEngine}
                          detailLevel={detailLevel}
                          detectedStyle={detectedStyle}
                          aspectRatio={aspectRatio}
                          modelUsed={modelUsed}
                          isImproving={isImproving}
                          onPromptChange={setGeneratedPrompt}
                          onImprovePrompt={handleImprovePrompt}
                          onRegenerate={handleGeneratePrompt}
                          onNewImage={() => {
                            setSelectedImage(null);
                            setImageInfo(null);
                            setImageSignals(null);
                            setGeneratedPrompt(null);
                            setOriginalPrompt(null);
                            setPreviousPromptBeforeImprove(null);
                            setAnalysis(null);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                        />

                        <AnalysisPanel analysis={analysis} />
                      </>
                    ) : null}
                  </section>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* History Drawer Modal */}
      <HistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelectPrompt={handleSelectHistoryPrompt}
        onOpenAuthModal={() => handleOpenAuth('signin')}
      />

      {/* Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authModalMode}
      />

      {/* Quiet Editorial Footer */}
      <footer
        id="app-footer"
        className="mt-auto border-t border-zinc-200/80 dark:border-zinc-800/80 py-7"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">RePrompt</span>
            <span aria-hidden="true">·</span>
            <span>Zero-storage visual prompt studio</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5">
            {(['generator', 'video_generator', 'about', 'privacy', 'terms', 'contact'] as PageRoute[]).map(
              (route) => {
                const labels: Record<PageRoute, string> = {
                  generator: 'Image to Prompt',
                  video_generator: 'Video to Prompt',
                  about: 'About',
                  privacy: 'Privacy',
                  terms: 'Terms',
                  contact: 'Contact',
                };
                return (
                  <a
                    key={route}
                    href={PAGE_METADATA[route].path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateTo(route);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap"
                  >
                    {labels[route]}
                  </a>
                );
              }
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
