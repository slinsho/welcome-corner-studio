
-- =============================================
-- 1. MUSIC STORIES
-- =============================================
CREATE TABLE public.stories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'image',
  caption TEXT,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view active stories"
ON public.stories FOR SELECT
USING (expires_at > now());

CREATE POLICY "Users can create their own stories"
ON public.stories FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own stories"
ON public.stories FOR DELETE
USING (auth.uid() = user_id);

CREATE INDEX idx_stories_user_id ON public.stories(user_id);
CREATE INDEX idx_stories_expires_at ON public.stories(expires_at);

-- =============================================
-- 2. ARTIST COLLABORATION HUB
-- =============================================
CREATE TABLE public.collaborations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  collab_type TEXT NOT NULL DEFAULT 'general',
  description TEXT,
  genre TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.collaborations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view open collaborations"
ON public.collaborations FOR SELECT
USING (status = 'open' OR auth.uid() = creator_id);

CREATE POLICY "Users can create collaborations"
ON public.collaborations FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can update their own collaborations"
ON public.collaborations FOR UPDATE
USING (auth.uid() = creator_id);

CREATE POLICY "Users can delete their own collaborations"
ON public.collaborations FOR DELETE
USING (auth.uid() = creator_id);

CREATE TABLE public.collaboration_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  collaboration_id UUID NOT NULL REFERENCES public.collaborations(id) ON DELETE CASCADE,
  responder_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.collaboration_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Collab owners can view responses"
ON public.collaboration_responses FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.collaborations
  WHERE collaborations.id = collaboration_responses.collaboration_id
  AND collaborations.creator_id = auth.uid()
));

CREATE POLICY "Responders can view their own responses"
ON public.collaboration_responses FOR SELECT
USING (auth.uid() = responder_id);

CREATE POLICY "Users can respond to collaborations"
ON public.collaboration_responses FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = responder_id);

CREATE POLICY "Collab owners can update response status"
ON public.collaboration_responses FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM public.collaborations
  WHERE collaborations.id = collaboration_responses.collaboration_id
  AND collaborations.creator_id = auth.uid()
));

-- =============================================
-- 3. MUSIC BATTLE ARENA
-- =============================================
CREATE TABLE public.battles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  song_a_id UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  song_b_id UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active',
  starts_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  ends_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '24 hours'),
  winner_song_id UUID REFERENCES public.songs(id),
  song_a_votes INTEGER NOT NULL DEFAULT 0,
  song_b_votes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.battles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view battles"
ON public.battles FOR SELECT
USING (true);

CREATE POLICY "Admins can create battles"
ON public.battles FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'creator'));

CREATE POLICY "Admins can update battles"
ON public.battles FOR UPDATE
USING (has_role(auth.uid(), 'admin') OR auth.uid() = created_by);

CREATE TABLE public.battle_votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  battle_id UUID NOT NULL REFERENCES public.battles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  voted_song_id UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(battle_id, user_id)
);

ALTER TABLE public.battle_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view votes"
ON public.battle_votes FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can vote"
ON public.battle_votes FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Function to cast vote and update counts atomically
CREATE OR REPLACE FUNCTION public.cast_battle_vote(
  p_battle_id UUID,
  p_voted_song_id UUID
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_song_a UUID;
  v_song_b UUID;
  v_status TEXT;
  v_ends_at TIMESTAMPTZ;
BEGIN
  SELECT song_a_id, song_b_id, status, ends_at
  INTO v_song_a, v_song_b, v_status, v_ends_at
  FROM battles WHERE id = p_battle_id;

  IF v_status != 'active' OR v_ends_at <= now() THEN
    RETURN FALSE;
  END IF;

  IF p_voted_song_id != v_song_a AND p_voted_song_id != v_song_b THEN
    RETURN FALSE;
  END IF;

  INSERT INTO battle_votes (battle_id, user_id, voted_song_id)
  VALUES (p_battle_id, auth.uid(), p_voted_song_id);

  IF p_voted_song_id = v_song_a THEN
    UPDATE battles SET song_a_votes = song_a_votes + 1 WHERE id = p_battle_id;
  ELSE
    UPDATE battles SET song_b_votes = song_b_votes + 1 WHERE id = p_battle_id;
  END IF;

  -- Award 1 coin to voter
  PERFORM add_coins_to_user(
    auth.uid(), 1, 'battle_vote',
    NULL, p_voted_song_id, NULL, NULL,
    'Earned 1 coin for voting in a music battle'
  );

  RETURN TRUE;
END;
$$;

-- =============================================
-- 4. FAN CLUBS & TIERS
-- =============================================
CREATE TABLE public.fan_clubs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  artist_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  bronze_price NUMERIC NOT NULL DEFAULT 10,
  silver_price NUMERIC NOT NULL DEFAULT 25,
  gold_price NUMERIC NOT NULL DEFAULT 50,
  bronze_perks TEXT[] DEFAULT ARRAY['Early access to new releases'],
  silver_perks TEXT[] DEFAULT ARRAY['Early access to new releases', 'Exclusive behind-the-scenes content'],
  gold_perks TEXT[] DEFAULT ARRAY['Early access to new releases', 'Exclusive behind-the-scenes content', 'Direct messaging with artist', 'Name in credits'],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.fan_clubs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view fan clubs"
ON public.fan_clubs FOR SELECT USING (true);

CREATE POLICY "Artists can create their own fan club"
ON public.fan_clubs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = artist_id);

CREATE POLICY "Artists can update their own fan club"
ON public.fan_clubs FOR UPDATE
USING (auth.uid() = artist_id);

CREATE TABLE public.fan_club_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  fan_club_id UUID NOT NULL REFERENCES public.fan_clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tier TEXT NOT NULL DEFAULT 'bronze',
  coins_paid NUMERIC NOT NULL DEFAULT 0,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(fan_club_id, user_id)
);

ALTER TABLE public.fan_club_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view member counts"
ON public.fan_club_members FOR SELECT USING (true);

CREATE POLICY "Users can join fan clubs"
ON public.fan_club_members FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave fan clubs"
ON public.fan_club_members FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "Users can upgrade their tier"
ON public.fan_club_members FOR UPDATE
USING (auth.uid() = user_id);

-- =============================================
-- 5. GROUP LISTENING ROOMS
-- =============================================
CREATE TABLE public.listening_rooms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  current_song_id UUID REFERENCES public.songs(id),
  is_active BOOLEAN NOT NULL DEFAULT true,
  max_participants INTEGER NOT NULL DEFAULT 20,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.listening_rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view active rooms"
ON public.listening_rooms FOR SELECT
USING (is_active = true OR auth.uid() = host_id);

CREATE POLICY "Users can create rooms"
ON public.listening_rooms FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Hosts can update their rooms"
ON public.listening_rooms FOR UPDATE
USING (auth.uid() = host_id);

CREATE POLICY "Hosts can delete their rooms"
ON public.listening_rooms FOR DELETE
USING (auth.uid() = host_id);

CREATE TABLE public.room_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.listening_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(room_id, user_id)
);

ALTER TABLE public.room_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view participants"
ON public.room_participants FOR SELECT USING (true);

CREATE POLICY "Users can join rooms"
ON public.room_participants FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave rooms"
ON public.room_participants FOR DELETE
USING (auth.uid() = user_id);

CREATE TABLE public.room_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.listening_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.room_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view room messages"
ON public.room_messages FOR SELECT
USING (EXISTS (
  SELECT 1 FROM room_participants
  WHERE room_participants.room_id = room_messages.room_id
  AND room_participants.user_id = auth.uid()
) OR EXISTS (
  SELECT 1 FROM listening_rooms
  WHERE listening_rooms.id = room_messages.room_id
  AND listening_rooms.host_id = auth.uid()
));

CREATE POLICY "Participants can send messages"
ON public.room_messages FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- =============================================
-- 6. ACTIVITY FEED
-- =============================================
CREATE TABLE public.activity_feed (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  content JSONB DEFAULT '{}',
  related_song_id UUID REFERENCES public.songs(id) ON DELETE SET NULL,
  related_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  related_album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
  related_playlist_id UUID REFERENCES public.playlists(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.activity_feed ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can see activity from people they follow"
ON public.activity_feed FOR SELECT
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM follows
    WHERE follows.follower_id = auth.uid()
    AND follows.following_id = activity_feed.user_id
  )
);

CREATE POLICY "Users can create their own activity"
ON public.activity_feed FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_activity_feed_user_id ON public.activity_feed(user_id);
CREATE INDEX idx_activity_feed_created_at ON public.activity_feed(created_at DESC);

-- Enable realtime for listening rooms and messages
ALTER PUBLICATION supabase_realtime ADD TABLE listening_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE room_participants;
ALTER PUBLICATION supabase_realtime ADD TABLE room_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE battle_votes;
ALTER PUBLICATION supabase_realtime ADD TABLE stories;
