REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.increment_video_view(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.increment_playlist_view(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.increment_promotion_views(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.increment_promotion_clicks(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.add_coins_to_user(uuid, numeric, text, uuid, uuid, uuid, uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.deduct_coins_from_user(uuid, numeric, text, uuid, uuid, uuid, uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cast_battle_vote(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.settle_battle(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.request_payout(integer, text, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.claim_daily_reward() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reward_video_play(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.send_video_gift(uuid, uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cleanup_old_video_posts() TO service_role;