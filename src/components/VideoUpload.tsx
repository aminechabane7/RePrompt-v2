import React, { useState, useRef, useEffect } from 'react';
import {
  Video,
  Play,
  Pause,
  RotateCcw,
  AlertCircle,
  Film,
  Check,
} from 'lucide-react';
import alpineThumb from '../assets/images/video_thumb_alpine_drone_1798316812751.jpg';
import tokyoThumb from '../assets/images/video_thumb_tokyo_traffic_1798316813720.jpg';
import oceanThumb from '../assets/images/video_thumb_ocean_sunset_1798316813313.jpg';

interface VideoUploadProps {
  onVideoSelected: (videoData: {
    videoSrc: string;
    videoName: string;
    frames: string[];
    duration: number;
  }) => void;
  onClear: () => void;
  isLoading: boolean;
}

const SAMPLE_VIDEOS = [
  {
    name: 'Alpine Ridge Flyover',
    tag: 'Aerial drone',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumb: alpineThumb,
  },
  {
    name: 'Rain-Slicked Avenue',
    tag: 'Night hyperlapse',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    thumb: tokyoThumb,
  },
  {
    name: 'Volcanic Coast Waves',
    tag: 'Slow motion',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    thumb: oceanThumb,
  },
];

export const VideoUpload: React.FC<VideoUploadProps> = ({
  onVideoSelected,
  onClear,
  isLoading,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);
  const [isExtractingFrames, setIsExtractingFrames] = useState(false);
  const [extractedFrames, setExtractedFrames] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [failedThumbs, setFailedThumbs] = useState<Record<number, boolean>>({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);

  // Clean up object URL on unmount
  useEffect(() => {
    return () => {
      if (activeBlobUrlRef.current) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
      }
    };
  }, []);

  const extractFramesFromVideo = async (
    videoElement: HTMLVideoElement,
    videoDuration: number
  ): Promise<string[]> => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];

    const maxDim = 640;
    const currentMax = Math.max(videoElement.videoWidth || 640, videoElement.videoHeight || 360);
    const scale = Math.min(1, maxDim / currentMax);
    canvas.width = Math.round((videoElement.videoWidth || 640) * scale);
    canvas.height = Math.round((videoElement.videoHeight || 360) * scale);

    const sampleTimeStamps = [
      Math.max(0.1, videoDuration * 0.15),
      Math.max(0.5, videoDuration * 0.5),
      Math.max(0.9, videoDuration * 0.85),
    ];

    const capturedFrames: string[] = [];

    for (const time of sampleTimeStamps) {
      try {
        await new Promise<void>((resolve) => {
          const timeout = setTimeout(() => resolve(), 2500);
          const handleSeeked = () => {
            clearTimeout(timeout);
            videoElement.removeEventListener('seeked', handleSeeked);
            resolve();
          };
          videoElement.addEventListener('seeked', handleSeeked);
          videoElement.currentTime = Math.min(time, Math.max(0, videoDuration - 0.1));
        });

        ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
        capturedFrames.push(dataUrl);
      } catch (err) {
        console.warn('Frame capture step error:', err);
      }
    }

    videoElement.currentTime = 0;
    return capturedFrames;
  };

  const processVideoSource = (src: string, name: string) => {
    setErrorMsg(null);
    setIsExtractingFrames(true);
    setVideoSrc(src);
    setVideoName(name);
    setExtractedFrames([]);

    const hiddenVid = document.createElement('video');
    hiddenVid.crossOrigin = 'anonymous';
    hiddenVid.src = src;
    hiddenVid.muted = true;
    hiddenVid.playsInline = true;

    hiddenVid.onloadedmetadata = async () => {
      const vidDuration = hiddenVid.duration || 5;
      setDuration(vidDuration);

      try {
        const frames = await extractFramesFromVideo(hiddenVid, vidDuration);
        if (frames.length > 0) {
          setExtractedFrames(frames);
          onVideoSelected({
            videoSrc: src,
            videoName: name,
            frames,
            duration: vidDuration,
          });
        } else {
          setErrorMsg('Could not extract frames from this video. Please try a different file.');
        }
      } catch (err: any) {
        setErrorMsg('Failed to process video keyframes: ' + (err.message || 'Unknown error'));
      } finally {
        setIsExtractingFrames(false);
      }
    };

    hiddenVid.onerror = () => {
      setIsExtractingFrames(false);
      setErrorMsg('Cannot load this video source. Try uploading a standard MP4 or WebM clip.');
    };
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('video/')) {
      setErrorMsg('Please upload a valid video file (MP4, WebM, MOV).');
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setErrorMsg('Video file exceeds 100 MB. Please choose a shorter or smaller clip.');
      return;
    }

    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
    }
    const objectUrl = URL.createObjectURL(file);
    activeBlobUrlRef.current = objectUrl;
    processVideoSource(objectUrl, file.name);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleClear = () => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
    setVideoSrc(null);
    setVideoName('');
    setExtractedFrames([]);
    setDuration(0);
    setErrorMsg(null);
    setIsPlaying(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onClear();
  };

  const togglePlayback = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div id="video-upload-component" className="w-full space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/ogg"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
          }
        }}
        disabled={isLoading || isExtractingFrames}
      />

      {errorMsg && (
        <div
          id="video-error-banner"
          role="alert"
          className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 rounded-xl text-xs text-red-700 dark:text-red-300 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {videoSrc ? (
        <div className="space-y-4 animate-studio-in">
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-zinc-200 dark:border-zinc-800">
            <video
              ref={videoRef}
              src={videoSrc}
              playsInline
              loop
              muted
              className="w-full h-full object-contain"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            />

            <button
              id="toggle-video-play-btn"
              type="button"
              aria-label={isPlaying ? 'Pause video preview' : 'Play video preview'}
              onClick={togglePlayback}
              className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-sm transition-transform hover:scale-105"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>
          </div>

          {/* Metadata & Change Action */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {videoName}
              </p>
              <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 font-mono tabular-nums mt-0.5">
                {duration > 0 && <span>{duration.toFixed(1)}s</span>}
                {isExtractingFrames ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Extracting keyframes...</span>
                  </>
                ) : extractedFrames.length > 0 ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <Check className="w-3 h-3" />
                      <span>{extractedFrames.length} keyframes ready</span>
                    </span>
                  </>
                ) : null}
              </div>
            </div>

            <button
              id="change-video-btn"
              type="button"
              onClick={handleClear}
              disabled={isLoading || isExtractingFrames}
              className="h-9 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replace</span>
            </button>
          </div>

          {/* Extracted Keyframe Strip */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-200/80 dark:border-zinc-800/80">
            {extractedFrames.length > 0
              ? extractedFrames.map((frame, idx) => (
                  <div
                    key={idx}
                    className="relative rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 aspect-video bg-zinc-100 dark:bg-zinc-900"
                  >
                    <img
                      src={frame}
                      alt={`Keyframe ${idx + 1} (${idx === 0 ? '15%' : idx === 1 ? '50%' : '85%'})`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2 py-1 text-[10px] font-mono tabular-nums text-white">
                      {idx === 0 ? '15% · Start' : idx === 1 ? '50% · Mid' : '85% · End'}
                    </div>
                  </div>
                ))
              : [0, 1, 2].map((i) => (
                  <div key={i} className="aspect-video rounded-lg studio-skeleton" />
                ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div
            id="video-dropzone"
            role="button"
            tabIndex={0}
            aria-label="Click or drag and drop a video clip to upload"
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDragActive(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDragActive(false);
            }}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`cursor-pointer group rounded-2xl border border-dashed transition-all duration-200 px-6 py-12 sm:py-16 text-center flex flex-col items-center justify-center bg-white dark:bg-zinc-900/70 ${
              dragActive
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100/70 dark:bg-zinc-800/70 scale-[0.99]'
                : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 dark:hover:border-zinc-500'
            }`}
          >
            <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-200 mb-4 transition-transform duration-200 group-hover:scale-105">
              <Video className="w-5 h-5" />
            </div>

            <div className="text-base font-semibold text-zinc-950 dark:text-zinc-50 tracking-tight mb-1.5">
              Drop a video clip, or browse
            </div>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-xs leading-relaxed mb-5">
              Extracts 3 temporal keyframes to reconstruct camera motion, kinetics, and lighting.
            </p>

            <div className="text-xs font-mono text-zinc-400 dark:text-zinc-500">
              MP4 · WEBM · MOV · Max 100 MB
            </div>
          </div>

          {/* Local High-Fidelity Sample Clips */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Try a sample clip
              </span>
              <span className="text-xs text-zinc-400 dark:text-zinc-500 font-mono">
                3 presets
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {SAMPLE_VIDEOS.map((sample, idx) => (
                <button
                  id={`sample-video-${idx}`}
                  key={sample.name}
                  type="button"
                  onClick={() => processVideoSource(sample.url, sample.name)}
                  className="group relative rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 aspect-[16/10] text-left bg-zinc-100 dark:bg-zinc-900 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all"
                >
                  {failedThumbs[idx] ? (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-700 to-zinc-900 text-zinc-300">
                      <Film className="w-5 h-5" />
                    </div>
                  ) : (
                    <img
                      src={sample.thumb}
                      alt={`${sample.name} — ${sample.tag}`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      onError={() => setFailedThumbs((prev) => ({ ...prev, [idx]: true }))}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col justify-between p-2.5">
                    <span className="self-end w-6 h-6 rounded-full bg-black/55 backdrop-blur-xs text-white flex items-center justify-center">
                      <Play className="w-3 h-3 fill-white ml-0.5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-white leading-tight truncate">
                        {sample.name}
                      </p>
                      <p className="text-[11px] text-zinc-300 leading-tight mt-0.5 truncate">
                        {sample.tag}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
