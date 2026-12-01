// Image helpers. Supabase image transformations require a paid plan;
// on free tier transform params return 400 and break images. We keep
// optimizedImage as a passthrough and expose a responsiveImage() helper
// that adds correct loading/decoding props for below-the-fold images
// without changing the URL.
export const optimizedImage = (
  url: string | null | undefined,
  _width?: number,
  _quality = 70,
): string => {
  if (!url) return '/placeholder.svg';
  return url;
};

/**
 * Returns img props tuned for below-the-fold imagery.
 * Use on cards, list rows, story strips, carousels, etc.
 */
export const lazyImgProps = (width?: number, height?: number) => ({
  loading: 'lazy' as const,
  decoding: 'async' as const,
  ...(width ? { width } : {}),
  ...(height ? { height } : {}),
});
