export type BattleSide = 'A' | 'B';

export interface BattleSongIds {
  song_a_id: string;
  song_b_id: string;
}

export const songIdForBattleSide = (battle: BattleSongIds, side: BattleSide): string =>
  side === 'A' ? battle.song_a_id : battle.song_b_id;
