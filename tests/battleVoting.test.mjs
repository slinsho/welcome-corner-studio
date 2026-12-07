import { describe, expect, it } from 'bun:test';
import { songIdForBattleSide } from '../src/lib/battleVoting.ts';

describe('battle scoreboard voting', () => {
  it('sends an A vote to song A', () => {
    expect(songIdForBattleSide({ song_a_id: 'song-a', song_b_id: 'song-b' }, 'A')).toBe('song-a');
  });

  it('sends a B vote to song B', () => {
    expect(songIdForBattleSide({ song_a_id: 'song-a', song_b_id: 'song-b' }, 'B')).toBe('song-b');
  });
});
