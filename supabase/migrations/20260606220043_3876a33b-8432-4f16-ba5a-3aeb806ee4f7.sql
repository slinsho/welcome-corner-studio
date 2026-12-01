CREATE OR REPLACE FUNCTION public.reward_video_play(p_video_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_owner uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;
  SELECT user_id INTO v_owner FROM public.video_posts WHERE id = p_video_id;
  IF v_owner IS NULL OR v_owner = auth.uid() THEN
    RETURN FALSE;
  END IF;
  PERFORM public.add_coins_to_user(
    v_owner,
    0.20,
    'earn_video_play',
    auth.uid(),
    NULL,
    NULL,
    NULL,
    'Earned 0.20 Xenco Coin from a video play'
  );
  RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.reward_video_play(uuid) TO authenticated;