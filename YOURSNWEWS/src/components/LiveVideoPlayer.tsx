import * as dashjs from 'dashjs';
import Hls from 'hls.js';
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { safeEmbedUrl, safeExternalUrl } from '../services/urlSafety';
import type { LiveMediaChannel } from '../types';

interface LiveVideoPlayerProps {
  channel: LiveMediaChannel | null;
  onRetryChannel?: () => void;
}

export function LiveVideoPlayer({
  channel,
  onRetryChannel,
}: LiveVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const dashRef = useRef<dashjs.MediaPlayerClass | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const destroyEngines = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    if (dashRef.current) {
      try {
        dashRef.current.reset();
      } catch {
        // ignore
      }
      dashRef.current = null;
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    destroyEngines();
    setErrorMsg(null);
    setIsPlaying(false);

    if (!channel) return;
    if (channel.format !== 'hls' && channel.format !== 'dash') {
      setIsLoading(false);
      return;
    }

    const streamUrl = safeExternalUrl(channel.streamUrl);
    const videoEl = videoRef.current;
    if (!streamUrl || !videoEl) {
      setErrorMsg('Authorized stream URL is currently unavailable.');
      return;
    }

    setIsLoading(true);
    videoEl.volume = volume;
    videoEl.muted = isMuted;

    if (channel.format === 'dash') {
      try {
        const player = dashjs.MediaPlayer().create();
        dashRef.current = player;
        player.initialize(videoEl, streamUrl, true);
        player.on(dashjs.MediaPlayer.events.STREAM_INITIALIZED, () => {
          setIsLoading(false);
        });
        player.on(dashjs.MediaPlayer.events.ERROR, () => {
          setIsLoading(false);
          setErrorMsg('Unable to load this DASH live broadcast right now.');
        });
      } catch {
        setIsLoading(false);
        setErrorMsg('DASH playback initialization failed.');
      }
      return () => destroyEngines();
    }

    // HLS (.m3u8)
    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
      });
      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(videoEl);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false);
        videoEl
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {
            // Autoplay with sound may be blocked by browser policy; user can tap Play
            setIsPlaying(false);
          });
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          setIsLoading(false);
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            setErrorMsg('Network or broadcaster stream temporarily unavailable.');
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            setErrorMsg('Stream playback encountered an error.');
          }
        }
      });
    } else if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
      videoEl.src = streamUrl;
      videoEl.onloadedmetadata = () => {
        setIsLoading(false);
        videoEl
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      };
      videoEl.onerror = () => {
        setIsLoading(false);
        setErrorMsg('Unable to load HLS live stream.');
      };
    } else {
      setIsLoading(false);
      setErrorMsg('HLS playback is not supported in this browser.');
    }

    return () => destroyEngines();
  }, [channel, attempt, destroyEngines]);

  const togglePlay = async () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      try {
        await v.play();
        setIsPlaying(true);
      } catch {
        setErrorMsg('Playback blocked. Tap Retry or mute first.');
      }
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (videoRef.current) videoRef.current.muted = next;
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    const muted = val === 0;
    setIsMuted(muted);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = muted;
    }
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // ignore fullscreen denial
    }
  };

  const handleRetry = () => {
    setAttempt((a) => a + 1);
    onRetryChannel?.();
  };

  if (!channel) {
    return (
      <div className="rounded-3xl bg-stone-900 text-white aspect-video flex flex-col items-center justify-center p-6 text-center space-y-2 border border-white/10">
        <Tv className="w-10 h-10 text-rose-500" />
        <p className="font-display text-lg font-bold">Select a Live Channel Below</p>
        <p className="text-xs text-stone-400 max-w-md">
          Choose any authorized HLS news channel or YouTube Live broadcast to watch directly inside YOURSNWEWS.
        </p>
      </div>
    );
  }

  const safeOfficialUrl = safeExternalUrl(channel.officialUrl);
  const safeYoutubeEmbed = safeEmbedUrl(channel.embedUrl);

  // Broadcaster legal portal (never circumvents restrictions)
  if (channel.format === 'broadcaster') {
    return (
      <div className="rounded-3xl bg-gradient-to-br from-[#141824] to-[#0B0D11] text-white p-6 sm:p-10 border border-white/15 flex flex-col items-center justify-center text-center space-y-4 min-h-[260px]">
        <div className="w-12 h-12 rounded-2xl bg-rose-600/20 border border-rose-500/30 flex items-center justify-center">
          <Tv className="w-6 h-6 text-rose-400" />
        </div>
        <div className="space-y-1.5 max-w-lg">
          <p className="text-[11px] font-mono uppercase tracking-wider text-rose-400 font-bold">
            Official Authorized Broadcaster · {channel.broadcasterName}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold">{channel.name}</h2>
          <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
            {channel.description} Official rights holders require playback on their authorized broadcast platform.
          </p>
        </div>
        {safeOfficialUrl && (
          <a
            href={safeOfficialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <span>Watch on {channel.broadcasterName}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>
    );
  }

  // Official YouTube Live Embed
  if (channel.format === 'youtube') {
    return (
      <div
        ref={containerRef}
        className="rounded-3xl overflow-hidden bg-black border border-stone-200 dark:border-white/15 shadow-xl"
      >
        <div className="relative aspect-video bg-black">
          {safeYoutubeEmbed ? (
            <iframe
              key={`${channel.id}_${attempt}`}
              src={safeYoutubeEmbed}
              title={channel.name}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white space-y-3">
              <AlertTriangle className="w-8 h-8 text-amber-400" />
              <p className="text-sm font-bold">
                {channel.name} does not have an active live embed right now.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Check</span>
                </button>
                {safeOfficialUrl && (
                  <a
                    href={safeOfficialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <span>Visit Official Channel</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-3 bg-[#111520] text-white flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 font-mono font-bold uppercase shrink-0 ${
                channel.status === 'live' ? 'text-rose-400' : 'text-amber-400'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {channel.status === 'live' ? 'LIVE' : channel.status.toUpperCase()}
            </span>
            <span className="font-semibold truncate">{channel.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRetry}
              className="min-h-[36px] px-3 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Toggle fullscreen"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            {safeOfficialUrl && (
              <a
                href={safeOfficialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center gap-1"
              >
                <span>Official</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  // HLS / DASH Responsive Video Player with Full Custom Controls
  return (
    <div
      ref={containerRef}
      className="rounded-3xl overflow-hidden bg-black border border-stone-200 dark:border-white/15 shadow-xl"
    >
      <div className="relative aspect-video bg-black">
        <video
          ref={videoRef}
          playsInline
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onWaiting={() => setIsLoading(true)}
          onPlaying={() => setIsLoading(false)}
          onClick={togglePlay}
          className="w-full h-full object-contain cursor-pointer"
        />

        {isLoading && !errorMsg && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-white gap-2 pointer-events-none">
            <Loader2 className="w-8 h-8 animate-spin text-rose-500" />
            <span className="text-xs font-mono">Connecting to {channel.name}...</span>
          </div>
        )}

        {errorMsg && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 text-white p-6 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-amber-400" />
            <p className="text-sm font-bold max-w-md">{errorMsg}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleRetry}
                className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry Stream</span>
              </button>
              {safeOfficialUrl && (
                <a
                  href={safeOfficialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Open Broadcaster Site</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Custom Responsive Controls Bar */}
      <div className="px-3 sm:px-4 py-2.5 bg-[#111520] text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause stream' : 'Play stream'}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 flex items-center justify-center shrink-0"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute stream' : 'Mute stream'}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4 text-stone-300" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={isMuted ? 0 : volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            aria-label="Volume"
            className="w-16 sm:w-24 accent-rose-600 cursor-pointer"
          />

          <div className="hidden sm:flex items-center gap-2 ml-2 min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold uppercase text-rose-400">
              <Radio className="w-3.5 h-3.5" />
              <span>LIVE</span>
            </span>
            <span className="text-xs font-semibold truncate">{channel.name}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRetry}
            aria-label="Retry stream"
            className="min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Retry</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
