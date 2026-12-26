"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2 } from "lucide-react";

import { cn } from "@/lib/utils";

interface AudioPlayerProps {
  src: string;
  title?: string;
  className?: string;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function AudioPlayer({ src, title, className }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const retriesRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current !== null) window.clearTimeout(retryTimerRef.current);
    };
  }, []);

  // Metadata of a server-rendered <audio> can arrive before hydration attaches onLoadedMetadata.
  const attachAudio = useCallback((audio: HTMLAudioElement | null) => {
    audioRef.current = audio;
    if (audio && audio.readyState >= HTMLMediaElement.HAVE_METADATA) {
      setDuration(audio.duration || 0);
    }
  }, []);

  function clearRetryTimer() {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }

  function handleMediaError() {
    setPlaying(false);
    if (retriesRef.current < 1) {
      retriesRef.current += 1;
      clearRetryTimer();
      retryTimerRef.current = window.setTimeout(() => {
        retryTimerRef.current = null;
        const audio = audioRef.current;
        if (audio) audio.load();
      }, 600);
      return;
    }
    setFailed(true);
  }

  async function toggle() {
    const audio = audioRef.current;
    if (!audio) return;

    if (failed) {
      retriesRef.current = 0;
      setFailed(false);
      audio.load();
    }

    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        // AbortError / NotAllowedError are not media failures; only show failure when
        // the media element itself reports an error.
        if (audio.error) setFailed(true);
      }
    } else {
      audio.pause();
    }
  }

  function seek(value: number) {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setCurrent(value);
  }

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border border-border bg-neutral-50 p-3",
        className,
      )}
    >
      <audio
        ref={attachAudio}
        src={src}
        preload="metadata"
        onLoadedMetadata={(event) => {
          setDuration(event.currentTarget.duration || 0);
          setFailed(false);
        }}
        onCanPlay={() => setFailed(false)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
        onError={handleMediaError}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={failed ? "重试播放" : playing ? "暂停" : "播放"}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-neutral-900 text-white transition-colors hover:bg-neutral-700"
      >
        {failed ? (
          <RotateCcw className="size-4" />
        ) : playing ? (
          <Pause className="size-4" />
        ) : (
          <Play className="size-4" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span className="truncate">
            {failed ? "音频加载失败，点击重试" : (title ?? "试听")}
          </span>
          <span className="shrink-0 tabular-nums">
            {formatTime(current)} / {formatTime(duration)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={current}
          disabled={duration <= 0}
          aria-label="播放进度"
          aria-valuetext={`${formatTime(current)} / ${formatTime(duration)}`}
          onChange={(event) => seek(Number(event.target.value))}
          className="block h-2 w-full cursor-pointer accent-neutral-900 disabled:cursor-default"
        />
      </div>

      <Volume2 className="hidden size-4 shrink-0 text-muted-foreground sm:block" aria-hidden />
    </div>
  );
}
