export type ParsedVideo =
  | { provider: "YOUTUBE"; id: string }
  | { provider: "VIMEO"; id: string }
  | { provider: "MP4"; url: string };

const youtubeId = /^[A-Za-z0-9_-]{6,20}$/;
const vimeoId = /^\d{6,12}$/;

export function parseVideoUrl(raw: string): ParsedVideo | null {
  const value = raw.trim();
  if (!value) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "").toLowerCase();

  if (host === "youtu.be") {
    return youtube(url.pathname.split("/").filter(Boolean)[0]);
  }

  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") {
      return youtube(url.searchParams.get("v"));
    }
    const embed = url.pathname.match(/^\/embed\/([^/]+)/);
    if (embed) {
      return youtube(embed[1]);
    }
    return null;
  }

  if (host === "vimeo.com") {
    return vimeo(url.pathname.split("/").filter(Boolean)[0]);
  }

  if (host === "player.vimeo.com") {
    const match = url.pathname.match(/^\/video\/(\d+)/);
    return match ? vimeo(match[1]) : null;
  }

  if (url.pathname.toLowerCase().endsWith(".mp4")) {
    return { provider: "MP4", url: url.toString() };
  }

  return null;
}

export function videoEmbedSrc(video: ParsedVideo): string | null {
  if (video.provider === "YOUTUBE") {
    return `https://www.youtube-nocookie.com/embed/${video.id}?cc_load_policy=1&rel=0`;
  }
  if (video.provider === "VIMEO") {
    return `https://player.vimeo.com/video/${video.id}`;
  }
  return null;
}

function youtube(id: string | null | undefined): ParsedVideo | null {
  if (!id || !youtubeId.test(id)) {
    return null;
  }
  return { provider: "YOUTUBE", id };
}

function vimeo(id: string | null | undefined): ParsedVideo | null {
  if (!id || !vimeoId.test(id)) {
    return null;
  }
  return { provider: "VIMEO", id };
}
