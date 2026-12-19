"use client";

import { useEffect, useRef } from "react";
import {
  addWatchSegment,
  videoIsComplete,
  watchedSeconds,
  WATCH_SAMPLE_GAP_SECONDS,
  type WatchSegment,
} from "@/lib/domain/watch";
import type { ParsedVideo } from "@/lib/domain/video";
import { saveVideoPositionAction } from "@/lib/learning/actions";

type WatchState = { segments: WatchSegment[]; last: number | null };

function noteTime(state: WatchState, time: number) {
  if (state.last != null && time > state.last && time - state.last <= WATCH_SAMPLE_GAP_SECONDS) {
    state.segments = addWatchSegment(state.segments, state.last, time);
  }
  state.last = time;
}

export function VideoLesson({
  lessonId,
  title,
  video,
  startSeconds,
  recordProgress,
  onComplete,
}: {
  lessonId: string;
  title: string;
  video: ParsedVideo;
  startSeconds: number;
  recordProgress: boolean;
  onComplete: () => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const completedRef = useRef(false);
  const savedAtRef = useRef(0);

  useEffect(() => {
    completedRef.current = false;
    savedAtRef.current = 0;
    const state: WatchState = { segments: [], last: null };
    let timer = 0;
    let stopped = false;

    function finish(watched: number, duration: number) {
      if (!recordProgress || completedRef.current || !videoIsComplete(watched, duration)) {
        return;
      }
      completedRef.current = true;
      onComplete();
    }

    function remember(seconds: number) {
      if (!recordProgress) {
        return;
      }
      const now = Date.now();
      if (now - savedAtRef.current < 15_000) {
        return;
      }
      savedAtRef.current = now;
      void saveVideoPositionAction({ lessonId, seconds: Math.floor(seconds) });
    }

    if (video.provider === "MP4") {
      return;
    }

    const host = frameRef.current;
    if (!host) {
      return;
    }

    if (video.provider === "YOUTUBE") {
      let player: { destroy: () => void; getCurrentTime: () => number; getDuration: () => number } | null = null;
      const mount = () => {
        if (stopped || !window.YT || !frameRef.current) {
          return;
        }
        player = new window.YT.Player(frameRef.current, {
          videoId: video.id,
          playerVars: {
            enablejsapi: 1,
            origin: window.location.origin,
            start: Math.floor(startSeconds),
            rel: 0,
            cc_load_policy: 1,
          },
          events: {
            onStateChange: (event: { data: number }) => {
              window.clearInterval(timer);
              const sample = () => {
                if (!player) {
                  return;
                }
                const time = player.getCurrentTime();
                noteTime(state, time);
                finish(watchedSeconds(state.segments), player.getDuration());
                remember(time);
              };
              if (event.data === 1) {
                timer = window.setInterval(sample, 1000);
              } else {
                sample();
              }
            },
          },
        });
      };
      if (window.YT?.Player) {
        mount();
      } else {
        const previous = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          previous?.();
          mount();
        };
        if (!document.querySelector("script[data-youtube-iframe]")) {
          const script = document.createElement("script");
          script.src = "https://www.youtube.com/iframe_api";
          script.dataset.youtubeIframe = "true";
          document.body.appendChild(script);
        }
      }
      return () => {
        stopped = true;
        window.clearInterval(timer);
        player?.destroy();
      };
    }

    const iframe = document.createElement("iframe");
    iframe.title = title;
    iframe.src = `https://player.vimeo.com/video/${video.id}`;
    iframe.className = "aspect-video w-full rounded-lg border";
    iframe.allow = "autoplay; fullscreen; picture-in-picture";
    host.replaceChildren(iframe);
    let cancelled = false;
    void import("@vimeo/player").then(({ default: Player }) => {
      if (cancelled) {
        return;
      }
      const player = new Player(iframe);
      if (startSeconds > 0) {
        void player.setCurrentTime(startSeconds).catch(() => undefined);
      }
      player.on("timeupdate", (data: { seconds: number; duration: number }) => {
        noteTime(state, data.seconds);
        finish(watchedSeconds(state.segments), data.duration);
        remember(data.seconds);
      });
    });
    return () => {
      cancelled = true;
      stopped = true;
    };
  }, [lessonId, onComplete, recordProgress, startSeconds, title, video]);

  if (video.provider === "MP4") {
    return (
      <video
        ref={videoRef}
        controls
        src={video.url}
        className="aspect-video w-full rounded-lg border"
        onLoadedMetadata={(event) => {
          if (startSeconds > 0) {
            event.currentTarget.currentTime = startSeconds;
          }
        }}
        onTimeUpdate={(event) => {
          const element = event.currentTarget;
          let watched = 0;
          for (let index = 0; index < element.played.length; index += 1) {
            watched += element.played.end(index) - element.played.start(index);
          }
          if (recordProgress && !completedRef.current && videoIsComplete(watched, element.duration)) {
            completedRef.current = true;
            onComplete();
          }
          if (!recordProgress) {
            return;
          }
          const now = Date.now();
          if (now - savedAtRef.current >= 15_000) {
            savedAtRef.current = now;
            void saveVideoPositionAction({ lessonId, seconds: Math.floor(element.currentTime) });
          }
        }}
      />
    );
  }

  return <div ref={frameRef} className="aspect-video w-full overflow-hidden rounded-lg border" />;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        options: {
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: { onStateChange?: (event: { data: number }) => void };
        },
      ) => { destroy: () => void; getCurrentTime: () => number; getDuration: () => number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}
