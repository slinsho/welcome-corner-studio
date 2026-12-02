export const MAX_REEL_DURATION_SECONDS = 60;
export const MAX_REEL_SIZE_BYTES = 50 * 1024 * 1024;

export type ReelValidationError = 'file_type' | 'file_size' | 'duration';

export function validateReelFile(
  file: Pick<File, 'size' | 'type'>,
  durationSeconds: number,
): ReelValidationError | null {
  if (!file.type.startsWith('video/') && !file.type.startsWith('image/')) {
    return 'file_type';
  }
  if (file.size > MAX_REEL_SIZE_BYTES) {
    return 'file_size';
  }
  if (!Number.isFinite(durationSeconds) || durationSeconds < 0 || durationSeconds > MAX_REEL_DURATION_SECONDS) {
    return 'duration';
  }
  return null;
}