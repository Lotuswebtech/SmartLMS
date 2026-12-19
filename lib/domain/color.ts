export function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(relativeLuminance(foreground), relativeLuminance(background));
  const darker = Math.min(relativeLuminance(foreground), relativeLuminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

export function contrastAgainstWhite(hex: string): number {
  return contrastRatio(hex, "#ffffff");
}

export function readableOnColor(hex: string): "#ffffff" | "#111111" {
  return contrastAgainstWhite(hex) >= 4.5 ? "#ffffff" : "#111111";
}

export function brandingCss(hex: string): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return "";
  }
  const foreground = readableOnColor(hex);
  return `:root{--primary:${hex};--primary-foreground:${foreground};--ring:${hex};--sidebar-primary:${hex};--sidebar-primary-foreground:${foreground};}`;
}

function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-fA-F]{6})$/.exec(hex);
  if (!match) {
    return 0;
  }
  const value = match[1];
  const channels = [0, 2, 4].map((start) => {
    const channel = Number.parseInt(value.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
