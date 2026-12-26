import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  X,
  RefreshCw,
  AlertCircle,
  Maximize2,
  ClipboardPaste,
  Copy,
  Check,
  Image as ImageIcon,
} from 'lucide-react';
import { SAMPLE_IMAGES, SampleImage } from '../data/samples';
import { optimizeImageForUpload } from '../lib/clientImageOptimizer';
import { ImageSignalReport } from '../lib/imageColorExtractor';
import { useToast } from './Toast';

export interface UploadedImageInfo {
  name: string;
  size: string;
  originalBytes?: number;
  optimizedBytes?: number;
  width?: number;
  height?: number;
}

interface ImageUploaderProps {
  selectedImage: string | null;
  imageInfo: UploadedImageInfo | null;
  signals: ImageSignalReport | null;
  onImageSelected: (dataUrl: string, info: UploadedImageInfo) => void;
  onClearImage: () => void;
  isLoading: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  selectedImage,
  imageInfo,
  signals,
  onImageSelected,
  onClearImage,
  isLoading,
}) => {
  const { showToast } = useToast();
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [failedSamples, setFailedSamples] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    setErrorMsg(null);
    const validMimes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!validMimes.includes(file.type.toLowerCase())) {
      setErrorMsg('Unsupported format. Please upload JPEG, PNG, or WEBP.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Image exceeds the 10 MB limit.');
      return;
    }

    setIsOptimizing(true);
    try {
      const opt = await optimizeImageForUpload(file, file.name);
      onImageSelected(opt.dataUrl, {
        name: file.name,
        size: formatBytes(opt.optimizedBytes),
        originalBytes: opt.originalBytes,
        optimizedBytes: opt.optimizedBytes,
        width: opt.width,
        height: opt.height,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'The image file could not be processed. Please try another file.');
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isLoading && !isOptimizing) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isLoading || isOptimizing) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
      e.target.value = '';
    }
  };

  const handleSelectSample = async (sample: SampleImage) => {
    if (isLoading || isOptimizing) return;
    setErrorMsg(null);
    setIsOptimizing(true);
    try {
      const opt = await optimizeImageForUpload(sample.url, `${sample.name}.webp`);
      onImageSelected(opt.dataUrl, {
        name: `${sample.name}.webp`,
        size: formatBytes(opt.optimizedBytes),
        originalBytes: opt.originalBytes,
        optimizedBytes: opt.optimizedBytes,
        width: opt.width,
        height: opt.height,
      });
      showToast(`Loaded sample: ${sample.name}`, 'info');
    } catch {
      setErrorMsg('Failed to load sample image. Please try uploading directly.');
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      showToast(`Copied color ${hex}`);
      setTimeout(() => setCopiedHex((curr) => (curr === hex ? null : curr)), 1600);
    } catch {
      showToast('Could not copy hex color', 'error');
    }
  };

  const savedPercent =
    imageInfo?.originalBytes &&
    imageInfo?.optimizedBytes &&
    imageInfo.originalBytes > imageInfo.optimizedBytes
      ? Math.round((1 - imageInfo.optimizedBytes / imageInfo.originalBytes) * 100)
      : 0;

  return (
    <div id="image-uploader-section" className="w-full space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        id="hidden-file-input"
        aria-label="Upload an image file (JPEG, PNG, or WEBP up to 10MB)"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={handleFileChange}
        disabled={isLoading || isOptimizing}
      />

      {errorMsg && (
        <div
          id="upload-error-banner"
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 text-red-700 dark:text-red-300 text-xs sm:text-sm flex items-center gap-2.5 animate-studio-in"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!selectedImage ? (
        /* Empty Studio Dropzone */
        <div className="space-y-6">
          <div
            id="dropzone-area"
            role="button"
            tabIndex={0}
            aria-label="Click, drag and drop, or paste an image to upload"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`cursor-pointer group relative rounded-2xl border border-dashed transition-all duration-200 px-6 py-12 sm:py-16 text-center flex flex-col items-center justify-center bg-white dark:bg-zinc-900/70 ${
              isDragging
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100/70 dark:bg-zinc-800/70 scale-[0.99]'
                : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 dark:hover:border-zinc-500 hover:bg-zinc-50/70 dark:hover:bg-zinc-900'
            }`}
          >
            <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-4 transition-transform duration-200 group-hover:scale-105 text-zinc-700 dark:text-zinc-200">
              {isOptimizing ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <UploadCloud className="w-5 h-5" />
              )}
            </div>

            <div className="text-base font-semibold text-zinc-950 dark:text-zinc-50 tracking-tight mb-1.5">
              {isOptimizing ? 'Optimizing image payload...' : 'Drop a reference image, or browse'}
            </div>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-xs leading-relaxed mb-5">
              Extracts lighting, optics, color palette, and structure into engine-ready prompts.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-mono text-zinc-400 dark:text-zinc-500">
              <span>JPEG · PNG · WEBP</span>
              <span aria-hidden="true">/</span>
              <span>Up to 10 MB</span>
              <span aria-hidden="true">/</span>
              <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                <ClipboardPaste className="w-3 h-3" />
                <span>Paste with Ctrl+V</span>
              </span>
            </div>
          </div>

          {/* Sample Reference Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Try a reference image
              </span>
              <span className="text-xs text-zinc-400 dark:text-zinc-500 font-mono">
                4 presets
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {SAMPLE_IMAGES.map((sample) => (
                <button
                  key={sample.id}
                  id={`sample-btn-${sample.id}`}
                  type="button"
                  disabled={isLoading || isOptimizing}
                  onClick={() => handleSelectSample(sample)}
                  aria-label={`Select sample image: ${sample.name} (${sample.category})`}
                  className="group relative rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-left aspect-[16/10] transition-all duration-200 hover:border-zinc-400 dark:hover:border-zinc-600 disabled:opacity-50"
                >
                  {failedSamples[sample.id] ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-300 dark:from-zinc-800 dark:to-zinc-900 text-zinc-500">
                      <ImageIcon className="w-5 h-5 mb-1 opacity-60" />
                      <span className="text-xs font-medium">{sample.name}</span>
                    </div>
                  ) : (
                    <img
                      src={sample.url}
                      alt={`${sample.name} — ${sample.category}`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedSamples((prev) => ({ ...prev, [sample.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex flex-col justify-end p-3">
                    <span className="text-xs font-semibold text-white leading-tight truncate">
                      {sample.name}
                    </span>
                    <span className="text-[11px] text-zinc-300 leading-tight mt-0.5 truncate">
                      {sample.category}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* High-Resolution Studio Image Preview */
        <div id="image-preview-card" className="space-y-4 animate-studio-in">
          <div className="relative rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950 group">
            <img
              id="preview-img-element"
              src={selectedImage}
              alt={imageInfo?.name ? `Reference image: ${imageInfo.name}` : 'Uploaded image preview'}
              referrerPolicy="no-referrer"
              className={`w-full max-h-[420px] object-contain mx-auto block transition-opacity duration-200 ${
                isLoading ? 'opacity-65' : 'opacity-100'
              }`}
            />

            {/* Subtle scanning shimmer while analyzing */}
            {isLoading && (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-transparent via-white/15 to-transparent studio-skeleton pointer-events-none"
              />
            )}

            {/* Quick action overlay top-right */}
            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                aria-label="Inspect image full size"
                title="Inspect full size"
                className="w-8 h-8 rounded-lg bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm flex items-center justify-center transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* File Metadata & Actions Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {imageInfo?.name || 'Reference Image'}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums mt-0.5">
                {imageInfo?.width && imageInfo?.height && (
                  <span>
                    {imageInfo.width}×{imageInfo.height}px
                  </span>
                )}
                {imageInfo?.size && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{imageInfo.size}</span>
                  </>
                )}
                {savedPercent >= 5 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {savedPercent}% lighter
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                id="change-image-button"
                type="button"
                disabled={isLoading}
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:border-zinc-300 dark:hover:border-zinc-700 text-xs font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Replace</span>
              </button>
              <button
                id="remove-image-button"
                type="button"
                disabled={isLoading}
                onClick={onClearImage}
                className="h-9 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:border-red-200 dark:hover:border-red-900 text-xs font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </div>

          {/* Client-Side Visual Signals & Dominant Palette */}
          {signals && (
            <div className="pt-4 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  Visual readout
                </span>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                  <span>{signals.aspectRatioLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{signals.orientation}</span>
                  <span aria-hidden="true">·</span>
                  <span>{signals.lightingKey}</span>
                  <span aria-hidden="true">·</span>
                  <span>{signals.temperature}</span>
                  <span aria-hidden="true">·</span>
                  <span>{signals.contrast}</span>
                </div>
              </div>

              {signals.palette.length > 0 && (
                <div>
                  {/* Proportional color bar */}
                  <div className="flex h-8 w-full rounded-lg overflow-hidden border border-zinc-200/70 dark:border-zinc-800">
                    {signals.palette.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        onClick={() => handleCopyHex(swatch.hex)}
                        style={{
                          backgroundColor: swatch.hex,
                          width: `${swatch.share}%`,
                        }}
                        title={`Copy ${swatch.hex} (${swatch.share}%)`}
                        aria-label={`Copy dominant color ${swatch.hex}`}
                        className="h-full transition-transform hover:scale-y-110 relative group focus:z-10"
                      />
                    ))}
                  </div>

                  {/* Clickable hex legend */}
                  <div className="grid grid-cols-5 gap-1.5 mt-2">
                    {signals.palette.map((swatch) => {
                      const isCopied = copiedHex === swatch.hex;
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => handleCopyHex(swatch.hex)}
                          className="flex flex-col items-start p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors text-left"
                        >
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                            {isCopied ? (
                              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="w-2.5 h-2.5 opacity-40" />
                            )}
                            <span>{swatch.hex}</span>
                          </span>
                          <span className="text-[10px] font-mono tabular-nums text-zinc-400 dark:text-zinc-500 pl-3.5">
                            {swatch.share}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {isLightboxOpen && selectedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full size image inspection"
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8 animate-studio-in"
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Close full size preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={selectedImage}
            alt={imageInfo?.name || 'Full size reference image'}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] object-contain rounded-lg shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
