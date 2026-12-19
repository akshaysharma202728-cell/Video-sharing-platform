import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw,
  RectangleHorizontal,
  SkipForward,
  Film,
} from 'lucide-react';
import { VideoItem } from '../types';
import { formatDuration, parseEmbedUrl } from '../lib/format';

interface CinemaPlayerProps {
  video: VideoItem;
  theaterMode?: boolean;
  onToggleTheater?: () => void;
  onProgress?: (seconds: number) => void;
  onEnded?: () => void;
}

export const CinemaPlayer: React.FC<CinemaPlayerProps> = ({
  video,
  theaterMode = false,
  onToggleTheater,
  onProgress,
  onEnded,
}) => {
  const parsed = useMemo(() => parseEmbedUrl(video.videoUrl), [video.videoUrl]);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [speed, setSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(video.durationSeconds || 120);
  const [fullscreen, setFullscreen] = useState(false);
  const [showAd, setShowAd] = useState(Boolean(video.monetized));
  const [adTimer, setAdTimer] = useState(5);

  // Reset on video change
  useEffect(() => {
    setCurrentTime(0);
    setDuration(video.durationSeconds || 120);
    setPlaying(true);
    setShowAd(Boolean(video.monetized));
    setAdTimer(5);
  }, [video.id, video.durationSeconds, video.monetized]);

  // Monetization pre-roll ad countdown
  useEffect(() => {
    if (!showAd) return;
    const t = window.setInterval(() => {
      setAdTimer((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [showAd]);

  // Simulated clock for ambient showcase media without external MP4 stream
  useEffect(() => {
    if (parsed.type !== 'ambient' || !playing || showAd) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + speed;
        if (next >= duration) {
          onEnded?.();
          return 0;
        }
        if (Math.floor(next) % 10 === 0) onProgress?.(Math.floor(next));
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [parsed.type, playing, showAd, speed, duration, onEnded, onProgress]);

  // Sync HTML5 video element
  useEffect(() => {
    const el = videoRef.current;
    if (!el || parsed.type !== 'video') return;
    el.muted = muted;
    el.volume = volume;
    el.playbackRate = speed;
    if (showAd || !playing) {
      el.pause();
    } else {
      el.play().catch(() => {});
    }
  }, [parsed.type, playing, muted, volume, speed, showAd]);

  const togglePlay = () => {
    if (showAd) return;
    setPlaying((p) => !p);
  };

  const seekBy = (delta: number) => {
    const next = Math.max(0, Math.min(duration, currentTime + delta));
    setCurrentTime(next);
    if (videoRef.current) videoRef.current.currentTime = next;
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentTime(val);
    if (videoRef.current) videoRef.current.currentTime = val;
  };

  const toggleFullscreen = async () => {
    const node = containerRef.current;
    if (!node) return;
    if (!document.fullscreenElement) {
      await node.requestFullscreen().catch(() => {});
      setFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setFullscreen(false);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  if (parsed.type === 'youtube' || parsed.type === 'vimeo') {
    return (
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
        <iframe
          src={parsed.src}
          title={video.title}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="group relative w-full aspect-video rounded-xl overflow-hidden bg-[#07090D] border border-neutral-800/70 select-none"
    >
      {/* Underlying Video or Animated Cinema Poster */}
      {parsed.type === 'video' ? (
        <video
          ref={videoRef}
          src={parsed.src}
          poster={video.thumbnailUrl || undefined}
          onClick={togglePlay}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime);
          }}
          onEnded={() => onEnded?.()}
          className="w-full h-full object-contain cursor-pointer"
          playsInline
        />
      ) : (
        <div
          onClick={togglePlay}
          className="relative w-full h-full cursor-pointer overflow-hidden bg-gradient-to-br from-[#141A26] via-[#0C0F14] to-[#261A0E]"
        >
          {video.thumbnailUrl ? (
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-[18000ms] ease-linear ${
                playing && !showAd ? 'scale-110' : 'scale-100'
              }`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-neutral-300 p-8 text-center">
              <Film className="w-12 h-12 text-amber-400 mb-3 opacity-85" />
              <p className="font-display text-lg font-medium max-w-md">{video.title}</p>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
          {!playing && !showAd && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-amber-500 text-[#0C0F14] flex items-center justify-center shadow-xl">
                <Play className="w-7 h-7 fill-current ml-0.5" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Monetized Pre-Roll Ad Overlay */}
      {showAd && (
        <div className="absolute inset-0 bg-black/78 backdrop-blur-sm flex flex-col justify-between p-5 sm:p-8 z-20">
          <div className="flex items-center justify-between text-xs text-neutral-300">
            <span className="font-medium text-amber-400">
              Sponsored Ad · Supports {video.channelName}
            </span>
            <span className="font-mono tabular-nums text-neutral-400">
              Monetization Active
            </span>
          </div>

          <div className="max-w-lg space-y-2">
            <h3 className="font-display text-xl sm:text-2xl font-semibold text-white">
              Crafted Audio & Cinema Gear for Independent Filmmakers
            </h3>
            <p className="text-sm text-neutral-300">
              Ad impressions on this stream contribute directly to the creator&apos;s FrameStage Partner revenue ledger.
            </p>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-neutral-400 font-mono tabular-nums">
              {adTimer > 0 ? `Skip available in ${adTimer}s` : 'Ready to skip'}
            </span>
            <button
              disabled={adTimer > 0}
              onClick={() => {
                setShowAd(false);
                setPlaying(true);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                adTimer > 0
                  ? 'bg-white/10 text-neutral-400 cursor-not-allowed'
                  : 'bg-amber-500 text-[#0C0F14] hover:bg-amber-400'
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
              {adTimer > 0 ? `Wait ${adTimer}s` : 'Skip Ad & Watch'}
            </button>
          </div>
        </div>
      )}

      {/* Custom Player Controls Bar */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pt-8 pb-3 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 z-10">
        {/* Progress Scrubber */}
        <div className="relative mb-2.5 flex items-center">
          <div className="absolute inset-x-0 h-1 rounded-full bg-white/25 overflow-hidden pointer-events-none">
            <div className="h-full bg-amber-500" style={{ width: `${progressPct}%` }} />
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(1, duration)}
            step={1}
            value={Math.min(duration, currentTime)}
            onChange={handleScrub}
            aria-label="Seek timeline"
            className="cinema-slider relative w-full z-10"
          />
        </div>

        <div className="flex items-center justify-between gap-3 text-white text-xs">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={togglePlay}
              className="p-1.5 hover:text-amber-400 transition-colors cursor-pointer"
              aria-label={playing ? 'Pause' : 'Play'}
            >
              {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            </button>
            <button
              onClick={() => seekBy(-10)}
              className="p-1.5 hover:text-amber-400 transition-colors cursor-pointer hidden sm:inline-flex"
              aria-label="Rewind 10 seconds"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => seekBy(10)}
              className="p-1.5 hover:text-amber-400 transition-colors cursor-pointer hidden sm:inline-flex"
              aria-label="Forward 10 seconds"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setMuted((m) => !m)}
              className="p-1.5 hover:text-amber-400 transition-colors cursor-pointer"
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setVolume(Number(e.target.value));
                setMuted(false);
              }}
              aria-label="Volume"
              className="cinema-slider w-16 hidden md:block"
            />
            <span className="font-mono tabular-nums text-neutral-300 whitespace-nowrap">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              aria-label="Playback speed"
              className="bg-black/60 border border-white/15 rounded px-1.5 py-1 text-[11px] font-mono text-white cursor-pointer focus:outline-none"
            >
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
                <option key={s} value={s}>
                  {s}x
                </option>
              ))}
            </select>
            {onToggleTheater && (
              <button
                onClick={onToggleTheater}
                className={`p-1.5 hover:text-amber-400 transition-colors cursor-pointer hidden lg:inline-flex ${
                  theaterMode ? 'text-amber-400' : ''
                }`}
                aria-label="Toggle theater mode"
              >
                <RectangleHorizontal className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={toggleFullscreen}
              className="p-1.5 hover:text-amber-400 transition-colors cursor-pointer"
              aria-label="Toggle fullscreen"
            >
              {fullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
