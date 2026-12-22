"use client";

import { useEffect, useRef, useState } from "react";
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
  const mountRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const completedRef = useRef(false);
  const savedAtRef = useRef(0);
  const [watchPercent, setWatchPercent] = useState(0);

  useEffect(() => {
    completedRef.current = false;
    savedAtRef.current = 0;
    const state: WatchState = { segments: [], last: null };
    let timer = 0;
    let stopped = false;

    function finish(watched: number, duration: number) {
      if (duration > 0) {
        setWatchPercent(Math.min(100, Math.floor((watched / duration) * 100)));
      }
      if (!recordProgress || completedRef.current || !videoIsComplete(watched, duration)) {
        return;
      }
      completedRef.current = true;
      setWatchPercent(100);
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

    const mountNode = mountRef.current;
    if (!mountNode) {
      return;
    }

    if (video.provider === "YOUTUBE") {
      // Stable outer wrapper stays in React's tree; YT.Player may replace only this child.
      const target = document.createElement("div");
      target.className = "h-full w-full";
      mountNode.replaceChildren(target);

      let player: {
        destroy: () => void;
        getCurrentTime: () => number;
        getDuration: () => number;
      } | null = null;

      const sample = () => {
        if (!player || stopped) {
          return;
        }
        const duration = player.getDuration();
        const time = player.getCurrentTime();
        if (!Number.isFinite(duration) || duration <= 0) {
          return;
        }
        noteTime(state, time);
        finish(watchedSeconds(state.segments), duration);
        remember(time);
      };

      const mount = () => {
        if (stopped || !window.YT?.Player || !target.isConnected) {
          return;
        }
        player = new window.YT.Player(target, {
          videoId: video.id,
          playerVars: {
            enablejsapi: 1,
            origin: window.location.origin,
            start: Math.floor(startSeconds),
            rel: 0,
            cc_load_policy: 1,
          },
          events: {
            onReady: () => {
              sample();
            },
            onStateChange: (event: { data: number }) => {
              window.clearInterval(timer);
              // 1 = playing, 0 = ended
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
        } else if (window.YT) {
          // Script tag exists but API may already be ready without Player yet.
          const wait = window.setInterval(() => {
            if (stopped) {
              window.clearInterval(wait);
              return;
            }
            if (window.YT?.Player) {
              window.clearInterval(wait);
              mount();
            }
          }, 50);
        }
      }

      return () => {
        stopped = true;
        window.clearInterval(timer);
        try {
          player?.destroy();
        } catch {
          // Player may already be gone after navigation.
        }
        player = null;
        mountNode.replaceChildren();
      };
    }

    const iframe = document.createElement("iframe");
    iframe.title = title;
    iframe.src = `https://player.vimeo.com/video/${video.id}`;
    iframe.className = "h-full w-full";
    iframe.allow = "autoplay; fullscreen; picture-in-picture";
    mountNode.replaceChildren(iframe);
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
      mountNode.replaceChildren();
    };
  }, [lessonId, onComplete, recordProgress, startSeconds, title, video]);

  if (video.provider === "MP4") {
    return (
      <div className="flex flex-col gap-2">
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
            if (element.duration > 0) {
              setWatchPercent(Math.min(100, Math.floor((watched / element.duration) * 100)));
            }
            if (recordProgress && !completedRef.current && videoIsComplete(watched, element.duration)) {
              completedRef.current = true;
              setWatchPercent(100);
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
        {recordProgress ? <WatchHint percent={watchPercent} /> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="aspect-video w-full overflow-hidden rounded-lg border">
        <div ref={mountRef} className="h-full w-full" />
      </div>
      {recordProgress ? <WatchHint percent={watchPercent} /> : null}
    </div>
  );
}

function WatchHint({ percent }: { percent: number }) {
  if (percent >= 90) {
    return <p className="text-sm text-muted-foreground">Video complete — this lesson counts toward your progress.</p>;
  }
  return (
    <p className="text-sm text-muted-foreground">
      Watch about 90% of this video to complete the lesson (skipping ahead does not count). Watched: {percent}%.
    </p>
  );
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        options: {
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: () => void;
            onStateChange?: (event: { data: number }) => void;
          };
        },
      ) => { destroy: () => void; getCurrentTime: () => number; getDuration: () => number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}
