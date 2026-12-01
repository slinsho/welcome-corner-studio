import { supabase } from '@/integrations/supabase/client';

// New economics (Phase 3):
// - 1 coin per qualifying play, awarded ONLY to the song owner (creator)
// - Listeners do NOT earn coins from streams
// - Self-listens still earn nothing
export const COIN_REWARD_AMOUNT = 1;
export const MIN_LISTEN_TIME = 40; // seconds
export const COIN_USD_VALUE = 0.0013; // 1 coin = $0.0013 USD
export const MIN_PAYOUT_USD = 20;
export const MIN_PAYOUT_COINS = Math.ceil(MIN_PAYOUT_USD / COIN_USD_VALUE); // ~15,385

export const coinsToUsd = (coins: number) => coins * COIN_USD_VALUE;
export const usdToCoins = (usd: number) => Math.ceil(usd / COIN_USD_VALUE);

/**
 * Award 1 coin to the song owner for a qualifying play.
 * Listener earns NOTHING. Self-listen earns nothing.
 */
export async function rewardListenCoins(
  listenerId: string,
  creatorId: string,
  songId: string
) {
  if (!creatorId || listenerId === creatorId) return; // self-listen guard
  try {
    await supabase.rpc('add_coins_to_user', {
      target_user_id: creatorId,
      coin_amount: COIN_REWARD_AMOUNT,
      transaction_type_param: 'earn_stream',
      related_song_id_param: songId,
      related_user_id_param: listenerId,
      description_param: `Earned ${COIN_REWARD_AMOUNT} Xenco Coin from a stream`,
    });
  } catch (error) {
    console.error('Error rewarding stream coin:', error);
  }
}

export async function addCoins(
  userId: string,
  amount: number,
  transactionType: string,
  metadata?: {
    related_song_id?: string;
    related_album_id?: string;
    related_playlist_id?: string;
    related_user_id?: string;
    description?: string;
  }
) {
  const { error } = await supabase.rpc('add_coins_to_user', {
    target_user_id: userId,
    coin_amount: amount,
    transaction_type_param: transactionType,
    related_song_id_param: metadata?.related_song_id ?? null,
    related_album_id_param: metadata?.related_album_id ?? null,
    related_playlist_id_param: metadata?.related_playlist_id ?? null,
    related_user_id_param: metadata?.related_user_id ?? null,
    description_param: metadata?.description ?? null,
  });
  if (error) throw error;
}

export async function deductCoins(
  userId: string,
  amount: number,
  transactionType: string,
  metadata?: {
    related_song_id?: string;
    related_album_id?: string;
    related_playlist_id?: string;
    related_user_id?: string;
    description?: string;
  }
) {
  const { data, error } = await supabase.rpc('deduct_coins_from_user', {
    target_user_id: userId,
    coin_amount: amount,
    transaction_type_param: transactionType,
    related_song_id_param: metadata?.related_song_id ?? null,
    related_album_id_param: metadata?.related_album_id ?? null,
    related_playlist_id_param: metadata?.related_playlist_id ?? null,
    related_user_id_param: metadata?.related_user_id ?? null,
    description_param: metadata?.description ?? null,
  });
  if (error) throw error;
  if (data === false) throw new Error('Insufficient coins');
}

export async function getCoinBalance(userId: string): Promise<number> {
  const { data } = await supabase
    .from('coin_balances')
    .select('balance')
    .eq('user_id', userId)
    .maybeSingle();
  return Number(data?.balance || 0);
}
