
ALTER TABLE public.battles
  ADD COLUMN IF NOT EXISTS cover_image_url TEXT,
  ADD COLUMN IF NOT EXISTS vote_cost NUMERIC NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS prize_pool NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_settled BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.collaborations
  ADD COLUMN IF NOT EXISTS demo_song_url TEXT,
  ADD COLUMN IF NOT EXISTS demo_song_name TEXT;

-- Update cast_battle_vote to deduct vote_cost into prize pool
CREATE OR REPLACE FUNCTION public.cast_battle_vote(p_battle_id uuid, p_voted_song_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_song_a UUID;
  v_song_b UUID;
  v_status TEXT;
  v_ends_at TIMESTAMPTZ;
  v_cost NUMERIC;
  v_deducted BOOLEAN;
BEGIN
  SELECT song_a_id, song_b_id, status, ends_at, vote_cost
  INTO v_song_a, v_song_b, v_status, v_ends_at, v_cost
  FROM battles WHERE id = p_battle_id;

  IF v_status != 'active' OR v_ends_at <= now() THEN
    RETURN FALSE;
  END IF;

  IF p_voted_song_id != v_song_a AND p_voted_song_id != v_song_b THEN
    RETURN FALSE;
  END IF;

  -- Deduct cost if any
  IF COALESCE(v_cost, 0) > 0 THEN
    SELECT public.deduct_coins_from_user(
      auth.uid(), v_cost, 'battle_vote_stake',
      NULL, p_voted_song_id, NULL, NULL,
      'Staked coins to vote in a music battle'
    ) INTO v_deducted;
    IF v_deducted = FALSE THEN
      RETURN FALSE;
    END IF;
  END IF;

  INSERT INTO battle_votes (battle_id, user_id, voted_song_id)
  VALUES (p_battle_id, auth.uid(), p_voted_song_id);

  IF p_voted_song_id = v_song_a THEN
    UPDATE battles SET song_a_votes = song_a_votes + 1, prize_pool = prize_pool + COALESCE(v_cost,0) WHERE id = p_battle_id;
  ELSE
    UPDATE battles SET song_b_votes = song_b_votes + 1, prize_pool = prize_pool + COALESCE(v_cost,0) WHERE id = p_battle_id;
  END IF;

  -- Engagement reward (separate from stake)
  PERFORM add_coins_to_user(
    auth.uid(), 1, 'battle_vote',
    NULL, p_voted_song_id, NULL, NULL,
    'Earned 1 coin for voting in a music battle'
  );

  RETURN TRUE;
END;
$function$;

-- Settle battle: picks winner, distributes pool 95% to winning artist, 5% to admin
CREATE OR REPLACE FUNCTION public.settle_battle(p_battle_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_song_a UUID; v_song_b UUID; v_va INT; v_vb INT;
  v_pool NUMERIC; v_settled BOOLEAN; v_creator UUID; v_winner UUID;
  v_winner_owner UUID; v_admin_share NUMERIC; v_artist_share NUMERIC;
BEGIN
  IF NOT (has_role(auth.uid(),'admin') ) THEN
    SELECT created_by INTO v_creator FROM battles WHERE id = p_battle_id;
    IF v_creator IS DISTINCT FROM auth.uid() THEN
      RETURN FALSE;
    END IF;
  END IF;

  SELECT song_a_id, song_b_id, song_a_votes, song_b_votes, prize_pool, is_settled
  INTO v_song_a, v_song_b, v_va, v_vb, v_pool, v_settled
  FROM battles WHERE id = p_battle_id;

  IF v_settled THEN RETURN FALSE; END IF;

  IF v_va = v_vb THEN
    -- tie: refund nothing for now; mark settled with no winner
    UPDATE battles SET is_settled = true, status = 'completed' WHERE id = p_battle_id;
    RETURN TRUE;
  END IF;

  v_winner := CASE WHEN v_va > v_vb THEN v_song_a ELSE v_song_b END;
  SELECT user_id INTO v_winner_owner FROM songs WHERE id = v_winner;

  v_admin_share := ROUND(v_pool * 0.05, 2);
  v_artist_share := v_pool - v_admin_share;

  IF v_artist_share > 0 AND v_winner_owner IS NOT NULL THEN
    PERFORM add_coins_to_user(v_winner_owner, v_artist_share, 'battle_winnings',
      NULL, v_winner, NULL, NULL, 'Won music battle prize pool');
  END IF;
  IF v_admin_share > 0 THEN
    PERFORM add_coins_to_user(auth.uid(), v_admin_share, 'battle_admin_fee',
      NULL, v_winner, NULL, NULL, 'Admin 5% fee from battle settlement');
  END IF;

  UPDATE battles SET winner_song_id = v_winner, is_settled = true, status = 'completed'
  WHERE id = p_battle_id;

  RETURN TRUE;
END;
$function$;
