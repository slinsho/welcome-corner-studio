import { describe, expect, it } from 'bun:test';
import { MAX_REEL_DURATION_SECONDS, MAX_REEL_SIZE_BYTES, validateReelFile } from '../src/lib/reelValidation.ts';

describe('reel upload limits', () => {
  it('accepts a reel at the 60-second limit and rejects longer reels', () => {
    const file = { type: 'video/mp4', size: MAX_REEL_SIZE_BYTES };
    expect(validateReelFile(file, 60)).toBeNull();
    expect(validateReelFile(file, 61)).toBe('duration');
    expect(MAX_REEL_DURATION_SECONDS).toBe(60);
  });

  it('accepts a file at 50 MB and rejects files larger than 50 MB', () => {
    const fileAtLimit = { type: 'video/mp4', size: 50 * 1024 * 1024 };
    const fileOverLimit = { type: 'video/mp4', size: 50 * 1024 * 1024 + 1 };
    expect(validateReelFile(fileAtLimit, 60)).toBeNull();
    expect(validateReelFile(fileOverLimit, 60)).toBe('file_size');
    expect(MAX_REEL_SIZE_BYTES).toBe(50 * 1024 * 1024);
  });
});