-- Create a secure function to add coins to any user (for support system)
-- This function runs with elevated privileges to bypass RLS
CREATE OR REPLACE FUNCTION public.add_coins_to_user(
  target_user_id UUID,
  coin_amount NUMERIC,
  transaction_type_param TEXT,
  related_user_id_param UUID DEFAULT NULL,
  related_song_id_param UUID DEFAULT NULL,
  related_album_id_param UUID DEFAULT NULL,
  related_playlist_id_param UUID DEFAULT NULL,
  description_param TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_balance NUMERIC;
  current_total_earned NUMERIC;
BEGIN
  -- Ensure target user has a coin balance record
  INSERT INTO coin_balances (user_id, balance, total_earned, total_spent)
  VALUES (target_user_id, 0, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  -- Get current balance
  SELECT balance, total_earned INTO current_balance, current_total_earned
  FROM coin_balances
  WHERE user_id = target_user_id;

  -- Update balance
  UPDATE coin_balances
  SET 
    balance = current_balance + coin_amount,
    total_earned = current_total_earned + coin_amount,
    updated_at = now()
  WHERE user_id = target_user_id;

  -- Create transaction record
  INSERT INTO coin_transactions (
    user_id,
    amount,
    transaction_type,
    related_user_id,
    related_song_id,
    related_album_id,
    related_playlist_id,
    description
  ) VALUES (
    target_user_id,
    coin_amount,
    transaction_type_param,
    related_user_id_param,
    related_song_id_param,
    related_album_id_param,
    related_playlist_id_param,
    description_param
  );

  RETURN TRUE;
END;
$$;