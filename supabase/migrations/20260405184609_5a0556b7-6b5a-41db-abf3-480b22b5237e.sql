
-- 1. Create atomic deduct_coins function to prevent race conditions
CREATE OR REPLACE FUNCTION public.deduct_coins_from_user(
  target_user_id uuid,
  coin_amount numeric,
  transaction_type_param text,
  related_user_id_param uuid DEFAULT NULL,
  related_song_id_param uuid DEFAULT NULL,
  related_album_id_param uuid DEFAULT NULL,
  related_playlist_id_param uuid DEFAULT NULL,
  description_param text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_balance NUMERIC;
BEGIN
  -- Lock the row to prevent concurrent modifications
  SELECT balance INTO current_balance
  FROM coin_balances
  WHERE user_id = target_user_id
  FOR UPDATE;

  IF current_balance IS NULL OR current_balance < coin_amount THEN
    RETURN FALSE;
  END IF;

  UPDATE coin_balances
  SET 
    balance = balance - coin_amount,
    total_spent = total_spent + coin_amount,
    updated_at = now()
  WHERE user_id = target_user_id;

  INSERT INTO coin_transactions (
    user_id, amount, transaction_type,
    related_user_id, related_song_id, related_album_id,
    related_playlist_id, description
  ) VALUES (
    target_user_id, -coin_amount, transaction_type_param,
    related_user_id_param, related_song_id_param, related_album_id_param,
    related_playlist_id_param, description_param
  );

  RETURN TRUE;
END;
$$;

-- 2. Allow users to delete their own play records for privacy
CREATE POLICY "Users can delete their own plays"
ON public.plays
FOR DELETE
USING (auth.uid() = user_id);

-- 3. Drop ip_address column from plays table to protect user privacy
ALTER TABLE public.plays DROP COLUMN IF EXISTS ip_address;
