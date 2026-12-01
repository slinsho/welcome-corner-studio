
-- Onboarding fields
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS preferred_languages text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS favorite_genres text[] NOT NULL DEFAULT '{}';

-- Payout requests
CREATE TABLE IF NOT EXISTS public.payout_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  method text NOT NULL CHECK (method IN ('orange_money','mtn_momo','bank_transfer')),
  account_name text NOT NULL,
  account_number text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','paid')),
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);

GRANT SELECT, INSERT ON public.payout_requests TO authenticated;
GRANT ALL ON public.payout_requests TO service_role;

ALTER TABLE public.payout_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own or admin views all payouts"
  ON public.payout_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users create own payouts"
  ON public.payout_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins update payouts"
  ON public.payout_requests FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_payout_requests_updated_at
  BEFORE UPDATE ON public.payout_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Atomic cash-out request: locks balance, deducts coins, inserts request
CREATE OR REPLACE FUNCTION public.request_payout(
  p_amount numeric,
  p_method text,
  p_account_name text,
  p_account_number text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_balance numeric;
  v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF p_amount IS NULL OR p_amount < 50 THEN RAISE EXCEPTION 'Minimum payout is 50 coins'; END IF;
  IF p_method NOT IN ('orange_money','mtn_momo','bank_transfer') THEN RAISE EXCEPTION 'Invalid method'; END IF;
  IF length(coalesce(p_account_name,'')) < 2 OR length(coalesce(p_account_number,'')) < 4 THEN
    RAISE EXCEPTION 'Account details required';
  END IF;

  SELECT balance INTO v_balance FROM coin_balances WHERE user_id = v_user FOR UPDATE;
  IF coalesce(v_balance,0) < p_amount THEN RAISE EXCEPTION 'Insufficient coin balance'; END IF;

  UPDATE coin_balances
    SET balance = balance - p_amount,
        total_spent = total_spent + p_amount,
        updated_at = now()
    WHERE user_id = v_user;

  INSERT INTO coin_transactions (user_id, amount, transaction_type, description)
  VALUES (v_user, -p_amount, 'payout_request', 'Cash-out via ' || p_method);

  INSERT INTO payout_requests (user_id, amount, method, account_name, account_number)
  VALUES (v_user, p_amount, p_method, p_account_name, p_account_number)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- Daily rewards
CREATE TABLE IF NOT EXISTS public.daily_rewards (
  user_id uuid PRIMARY KEY,
  last_claimed_date date,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  total_claims integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.daily_rewards TO authenticated;
GRANT ALL ON public.daily_rewards TO service_role;

ALTER TABLE public.daily_rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own daily rewards"
  ON public.daily_rewards FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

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
  v_streak int;
  v_new_streak int;
  v_base numeric := 1;
  v_bonus numeric := 0;
  v_total numeric;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  INSERT INTO daily_rewards (user_id) VALUES (v_user)
    ON CONFLICT (user_id) DO NOTHING;

  SELECT last_claimed_date, current_streak INTO v_last, v_streak
    FROM daily_rewards WHERE user_id = v_user FOR UPDATE;

  IF v_last = v_today THEN
    RETURN jsonb_build_object('success', false, 'reason', 'already_claimed', 'streak', v_streak);
  END IF;

  IF v_last = v_today - 1 THEN
    v_new_streak := coalesce(v_streak,0) + 1;
  ELSE
    v_new_streak := 1;
  END IF;

  IF v_new_streak % 7 = 0 THEN v_bonus := 5; END IF;
  v_total := v_base + v_bonus;

  UPDATE daily_rewards
    SET last_claimed_date = v_today,
        current_streak = v_new_streak,
        longest_streak = GREATEST(longest_streak, v_new_streak),
        total_claims = total_claims + 1,
        updated_at = now()
    WHERE user_id = v_user;

  PERFORM add_coins_to_user(
    v_user, v_total, 'earn_daily_login',
    NULL, NULL, NULL, NULL,
    'Daily login reward (streak ' || v_new_streak || ')'
  );

  RETURN jsonb_build_object(
    'success', true, 'awarded', v_total,
    'base', v_base, 'bonus', v_bonus, 'streak', v_new_streak
  );
END;
$$;
