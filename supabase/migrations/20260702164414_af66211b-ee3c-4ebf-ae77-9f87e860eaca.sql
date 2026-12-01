-- Compatibility patch after recovery schema

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS preferred_languages text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS favorite_genres text[] NOT NULL DEFAULT '{}';

ALTER TABLE public.coin_balances
  ADD COLUMN IF NOT EXISTS total_earned numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_spent numeric NOT NULL DEFAULT 0;

ALTER TABLE public.coin_transactions
  ADD COLUMN IF NOT EXISTS related_user_id uuid,
  ADD COLUMN IF NOT EXISTS related_song_id uuid,
  ADD COLUMN IF NOT EXISTS related_album_id uuid,
  ADD COLUMN IF NOT EXISTS related_playlist_id uuid;

ALTER TABLE public.supports
  ADD COLUMN IF NOT EXISTS song_id uuid,
  ADD COLUMN IF NOT EXISTS album_id uuid,
  ADD COLUMN IF NOT EXISTS playlist_id uuid;

ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS reporter_user_id uuid,
  ADD COLUMN IF NOT EXISTS reported_content_type text,
  ADD COLUMN IF NOT EXISTS reported_content_id uuid;
UPDATE public.reports SET reporter_user_id = COALESCE(reporter_user_id, user_id), reported_content_type = COALESCE(reported_content_type, target_type), reported_content_id = COALESCE(reported_content_id, target_id);
ALTER TABLE public.reports ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.reports ALTER COLUMN target_id DROP NOT NULL;
ALTER TABLE public.reports ALTER COLUMN target_type DROP NOT NULL;

ALTER TABLE public.collaborations
  ADD COLUMN IF NOT EXISTS collab_type text NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS demo_song_name text;

ALTER TABLE public.collaboration_responses
  ADD COLUMN IF NOT EXISTS responder_id uuid;
UPDATE public.collaboration_responses SET responder_id = COALESCE(responder_id, user_id);
ALTER TABLE public.collaboration_responses ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.battles
  ADD COLUMN IF NOT EXISTS starts_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS song_a_votes integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS song_b_votes integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS vote_cost numeric NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS prize_pool numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cover_image_url text,
  ADD COLUMN IF NOT EXISTS is_settled boolean NOT NULL DEFAULT false;

ALTER TABLE public.fan_clubs
  ADD COLUMN IF NOT EXISTS bronze_price numeric NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS silver_price numeric NOT NULL DEFAULT 25,
  ADD COLUMN IF NOT EXISTS gold_price numeric NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS bronze_perks text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS silver_perks text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS gold_perks text[] NOT NULL DEFAULT '{}';

ALTER TABLE public.listening_rooms
  ADD COLUMN IF NOT EXISTS starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS ends_at timestamptz;

ALTER TABLE public.video_posts
  ADD COLUMN IF NOT EXISTS audio_song_id uuid;

ALTER TABLE public.daily_rewards
  ADD COLUMN IF NOT EXISTS last_claimed_date date,
  ADD COLUMN IF NOT EXISTS current_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS longest_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_claims integer NOT NULL DEFAULT 0;

-- Public-table relationships used by typed nested selects.
ALTER TABLE public.songs ADD CONSTRAINT songs_user_id_profiles_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.songs ADD CONSTRAINT songs_album_id_albums_fkey FOREIGN KEY (album_id) REFERENCES public.albums(id) ON DELETE SET NULL NOT VALID;
ALTER TABLE public.albums ADD CONSTRAINT albums_user_id_profiles_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.playlists ADD CONSTRAINT playlists_user_id_profiles_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.playlist_songs ADD CONSTRAINT playlist_songs_playlist_id_playlists_fkey FOREIGN KEY (playlist_id) REFERENCES public.playlists(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.playlist_songs ADD CONSTRAINT playlist_songs_song_id_songs_fkey FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.downloads ADD CONSTRAINT downloads_song_id_fkey FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.likes ADD CONSTRAINT likes_song_id_songs_fkey FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.comments ADD CONSTRAINT comments_song_id_songs_fkey FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.comments ADD CONSTRAINT comments_user_id_profiles_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.video_posts ADD CONSTRAINT video_posts_user_id_profiles_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.video_comments ADD CONSTRAINT video_comments_video_id_video_posts_fkey FOREIGN KEY (video_id) REFERENCES public.video_posts(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.video_comments ADD CONSTRAINT video_comments_user_id_profiles_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.supports ADD CONSTRAINT supports_song_id_songs_fkey FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE SET NULL NOT VALID;

CREATE OR REPLACE FUNCTION public.add_coins_to_user(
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
BEGIN
  INSERT INTO public.coin_balances (user_id, balance, total_earned, total_spent)
  VALUES (target_user_id, coin_amount, GREATEST(coin_amount, 0), 0)
  ON CONFLICT (user_id) DO UPDATE
    SET balance = public.coin_balances.balance + coin_amount,
        total_earned = public.coin_balances.total_earned + GREATEST(coin_amount, 0),
        updated_at = now();

  UPDATE public.profiles SET coin_balance = COALESCE(coin_balance, 0) + coin_amount::integer WHERE id = target_user_id;
  INSERT INTO public.coin_transactions(user_id, amount, transaction_type, type, related_user_id, related_song_id, related_album_id, related_playlist_id, description)
  VALUES (target_user_id, coin_amount::integer, transaction_type_param, 'credit', related_user_id_param, related_song_id_param, related_album_id_param, related_playlist_id_param, description_param);
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.add_coins_to_user(uuid, numeric, text, uuid, uuid, uuid, uuid, text) TO authenticated, service_role;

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
DECLARE current_balance numeric;
BEGIN
  INSERT INTO public.coin_balances (user_id, balance, total_earned, total_spent) VALUES (target_user_id, 0, 0, 0) ON CONFLICT (user_id) DO NOTHING;
  SELECT balance INTO current_balance FROM public.coin_balances WHERE user_id = target_user_id FOR UPDATE;
  IF COALESCE(current_balance, 0) < coin_amount THEN RETURN false; END IF;
  UPDATE public.coin_balances SET balance = balance - coin_amount, total_spent = total_spent + coin_amount, updated_at = now() WHERE user_id = target_user_id;
  UPDATE public.profiles SET coin_balance = GREATEST(COALESCE(coin_balance, 0) - coin_amount::integer, 0) WHERE id = target_user_id;
  INSERT INTO public.coin_transactions(user_id, amount, transaction_type, type, related_user_id, related_song_id, related_album_id, related_playlist_id, description)
  VALUES (target_user_id, -coin_amount::integer, transaction_type_param, 'debit', related_user_id_param, related_song_id_param, related_album_id_param, related_playlist_id_param, description_param);
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.deduct_coins_from_user(uuid, numeric, text, uuid, uuid, uuid, uuid, text) TO authenticated, service_role;

DROP FUNCTION IF EXISTS public.claim_daily_reward();
CREATE OR REPLACE FUNCTION public.claim_daily_reward()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'UTC')::date;
  v_last date;
  v_streak integer;
  v_new_streak integer;
  v_base numeric := 1;
  v_bonus numeric := 0;
  v_total numeric;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  INSERT INTO public.daily_rewards (user_id) VALUES (v_user) ON CONFLICT (user_id) DO NOTHING;
  SELECT last_claimed_date, current_streak INTO v_last, v_streak FROM public.daily_rewards WHERE user_id = v_user FOR UPDATE;
  IF v_last = v_today THEN RETURN jsonb_build_object('success', false, 'reason', 'already_claimed', 'streak', COALESCE(v_streak, 0)); END IF;
  IF v_last = v_today - 1 THEN v_new_streak := COALESCE(v_streak, 0) + 1; ELSE v_new_streak := 1; END IF;
  IF v_new_streak % 7 = 0 THEN v_bonus := 5; END IF;
  v_total := v_base + v_bonus;
  UPDATE public.daily_rewards SET last_claimed_date = v_today, current_streak = v_new_streak, longest_streak = GREATEST(longest_streak, v_new_streak), total_claims = total_claims + 1 WHERE user_id = v_user;
  PERFORM public.add_coins_to_user(v_user, v_total, 'earn_daily_login', NULL, NULL, NULL, NULL, 'Daily login reward');
  RETURN jsonb_build_object('success', true, 'awarded', v_total, 'base', v_base, 'bonus', v_bonus, 'streak', v_new_streak);
END;
$$;
GRANT EXECUTE ON FUNCTION public.claim_daily_reward() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.cast_battle_vote(p_battle_id uuid, p_voted_song_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE b record;
DECLARE existing uuid;
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  SELECT * INTO b FROM public.battles WHERE id = p_battle_id FOR UPDATE;
  IF b.id IS NULL OR b.status <> 'active' THEN RETURN false; END IF;
  SELECT voted_song_id INTO existing FROM public.battle_votes WHERE battle_id = p_battle_id AND user_id = auth.uid();
  IF existing IS NULL THEN
    INSERT INTO public.battle_votes(battle_id, user_id, voted_song_id) VALUES (p_battle_id, auth.uid(), p_voted_song_id);
    IF p_voted_song_id = b.song_a_id OR p_voted_song_id = b.song1_id THEN
      UPDATE public.battles SET song_a_votes = song_a_votes + 1, prize_pool = prize_pool + COALESCE(vote_cost, 0) WHERE id = p_battle_id;
    ELSE
      UPDATE public.battles SET song_b_votes = song_b_votes + 1, prize_pool = prize_pool + COALESCE(vote_cost, 0) WHERE id = p_battle_id;
    END IF;
  ELSE
    UPDATE public.battle_votes SET voted_song_id = p_voted_song_id, created_at = now() WHERE battle_id = p_battle_id AND user_id = auth.uid();
  END IF;
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.cast_battle_vote(uuid, uuid) TO authenticated, service_role;