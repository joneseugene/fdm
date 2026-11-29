/** Shared (client + server) limits and presets for uploaded images. */
export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp";

/**
 * How large each kind of image is stored. Bigger than any screen shows it,
 * smaller than a phone photo; next/image then serves each device its size.
 */
export const IMAGE_PRESETS = {
  /** Full-width backgrounds (hero). */
  wide: { maxSize: 2560, quality: 80 },
  /** Cards and portraits. */
  photo: { maxSize: 1600, quality: 80 },
  /** Logos and icons (keeps transparency). */
  logo: { maxSize: 512, quality: 90 },
} as const;

export type ImagePreset = keyof typeof IMAGE_PRESETS;

/**
 * Widths next/image generates for full-width images (next.config deviceSizes).
 * Stops at 2560, the largest stored hero: wider copies would be identical
 * files, each a separate (slow, first-time) optimization.
 */
export const DEVICE_SIZES = [640, 750, 828, 1080, 1200, 1600, 1920, 2560];

/**
 * The hero photo is full width on the home page. The sign-in page shows the
 * same photo (wide screens only) with the same sizes, so it reuses the copy
 * already cached by the browser and the CDN instead of fetching a new one;
 * on phones, where that panel is hidden, it asks for the tiniest copy.
 */
export const HERO_SIZES = "100vw";
export const HERO_SIZES_SIGN_IN = "(min-width: 1024px) 100vw, 1px";
export const IMAGE_PRESET_NAMES = Object.keys(IMAGE_PRESETS) as [ImagePreset, ...ImagePreset[]];
