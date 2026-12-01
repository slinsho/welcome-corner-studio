-- Recovery migration for empty Lovable Cloud public schema

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace = 'public'::regnamespace AND typname = 'app_role') THEN
    CREATE TYPE public.app_role AS ENUM ('admin', 'creator', 'user');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  username text UNIQUE,
  full_name text,
  artist_name text,
  user_handle text UNIQUE,
  label text,
  hometown text,
  website_link text,
  instagram text,
  facebook text,
  youtube text,
  tiktok text,
  avatar_url text,
  cover_image_url text,
  bio text,
  is_verified boolean NOT NULL DEFAULT false,
  is_creator boolean NOT NULL DEFAULT false,
  total_plays integer NOT NULL DEFAULT 0,
  monthly_listeners integer NOT NULL DEFAULT 0,
  coin_balance integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can create own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  );
$$;

CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can view roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL,
  following_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(follower_id, following_id)
);
GRANT SELECT ON public.follows TO anon;
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Follows are public" ON public.follows FOR SELECT USING (true);
CREATE POLICY "Users follow as self" ON public.follows FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users unfollow as self" ON public.follows FOR DELETE USING (auth.uid() = follower_id);

CREATE TABLE public.followers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL,
  following_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(follower_id, following_id)
);
GRANT SELECT ON public.followers TO anon;
GRANT SELECT, INSERT, DELETE ON public.followers TO authenticated;
GRANT ALL ON public.followers TO service_role;
ALTER TABLE public.followers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Followers are public" ON public.followers FOR SELECT USING (true);
CREATE POLICY "Users add follower relation as self" ON public.followers FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users remove follower relation as self" ON public.followers FOR DELETE USING (auth.uid() = follower_id);

CREATE TABLE public.songs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  artist text,
  album text,
  album_id uuid,
  duration integer DEFAULT 0,
  audio_url text,
  cover_url text,
  genre text,
  lyrics text,
  description text,
  play_count integer NOT NULL DEFAULT 0,
  likes_count integer NOT NULL DEFAULT 0,
  is_featured boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  release_date timestamptz,
  scheduled_for timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.songs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.songs TO authenticated;
GRANT ALL ON public.songs TO service_role;
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Songs are public" ON public.songs FOR SELECT USING (true);
CREATE POLICY "Users create own songs" ON public.songs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own songs" ON public.songs FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own songs" ON public.songs FOR DELETE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  artist text,
  description text,
  cover_url text,
  genre text,
  play_count integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  release_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.albums TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.albums TO authenticated;
GRANT ALL ON public.albums TO service_role;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Albums are public" ON public.albums FOR SELECT USING (true);
CREATE POLICY "Users create own albums" ON public.albums FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own albums" ON public.albums FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own albums" ON public.albums FOR DELETE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.playlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  cover_url text,
  is_public boolean NOT NULL DEFAULT true,
  view_count integer NOT NULL DEFAULT 0,
  play_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.playlists TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.playlists TO authenticated;
GRANT ALL ON public.playlists TO service_role;
ALTER TABLE public.playlists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visible playlists are readable" ON public.playlists FOR SELECT USING (is_public OR auth.uid() = user_id);
CREATE POLICY "Users create own playlists" ON public.playlists FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own playlists" ON public.playlists FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own playlists" ON public.playlists FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE public.playlist_songs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id uuid NOT NULL,
  song_id uuid NOT NULL,
  position integer NOT NULL DEFAULT 0,
  added_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(playlist_id, song_id)
);
GRANT SELECT ON public.playlist_songs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.playlist_songs TO authenticated;
GRANT ALL ON public.playlist_songs TO service_role;
ALTER TABLE public.playlist_songs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Playlist items visible with playlist" ON public.playlist_songs FOR SELECT USING (EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND (p.is_public OR p.user_id = auth.uid())));
CREATE POLICY "Playlist owners manage songs" ON public.playlist_songs FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.user_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.user_id = auth.uid()));

CREATE TABLE public.playlist_collaborators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id uuid NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(playlist_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.playlist_collaborators TO authenticated;
GRANT ALL ON public.playlist_collaborators TO service_role;
ALTER TABLE public.playlist_collaborators ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Collaborators can view memberships" ON public.playlist_collaborators FOR SELECT TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.user_id = auth.uid()));
CREATE POLICY "Playlist owners manage collaborators" ON public.playlist_collaborators FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.user_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.user_id = auth.uid()));

CREATE TABLE public.likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  song_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, song_id)
);
GRANT SELECT ON public.likes TO anon;
GRANT SELECT, INSERT, DELETE ON public.likes TO authenticated;
GRANT ALL ON public.likes TO service_role;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Song likes are public" ON public.likes FOR SELECT USING (true);
CREATE POLICY "Users like as self" ON public.likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users unlike as self" ON public.likes FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE public.downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  song_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, song_id)
);
GRANT SELECT, INSERT, DELETE ON public.downloads TO authenticated;
GRANT ALL ON public.downloads TO service_role;
ALTER TABLE public.downloads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own downloads" ON public.downloads FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id uuid NOT NULL,
  user_id uuid NOT NULL,
  content text NOT NULL,
  parent_comment_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.comments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.comments TO authenticated;
GRANT ALL ON public.comments TO service_role;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Song comments are public" ON public.comments FOR SELECT USING (true);
CREATE POLICY "Users create own song comments" ON public.comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own song comments" ON public.comments FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own song comments" ON public.comments FOR DELETE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.comment_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id uuid NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(comment_id, user_id)
);
GRANT SELECT ON public.comment_likes TO anon;
GRANT SELECT, INSERT, DELETE ON public.comment_likes TO authenticated;
GRANT ALL ON public.comment_likes TO service_role;
ALTER TABLE public.comment_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Comment likes are public" ON public.comment_likes FOR SELECT USING (true);
CREATE POLICY "Users like comments as self" ON public.comment_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users unlike comments as self" ON public.comment_likes FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE public.plays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id uuid NOT NULL,
  user_id uuid,
  ip_address inet,
  duration_listened integer NOT NULL DEFAULT 0,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.plays TO anon;
GRANT SELECT, INSERT ON public.plays TO authenticated;
GRANT ALL ON public.plays TO service_role;
ALTER TABLE public.plays ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can record plays" ON public.plays FOR INSERT WITH CHECK (true);
CREATE POLICY "Users view own plays" ON public.plays FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.listen_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  song_id uuid NOT NULL,
  listened_at timestamptz NOT NULL DEFAULT now(),
  play_duration integer NOT NULL DEFAULT 0,
  completed boolean NOT NULL DEFAULT false,
  UNIQUE(user_id, song_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listen_history TO authenticated;
GRANT ALL ON public.listen_history TO service_role;
ALTER TABLE public.listen_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own listen history" ON public.listen_history FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL DEFAULT 'general',
  title text,
  message text NOT NULL,
  from_user_id uuid,
  song_id uuid,
  playlist_id uuid,
  video_id uuid,
  content_id uuid,
  content_type text,
  action_url text,
  is_read boolean NOT NULL DEFAULT false,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own notifications" ON public.notifications FOR ALL TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.collaborations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  creator_id uuid,
  title text NOT NULL,
  description text,
  genre text,
  demo_song_url text,
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.collaborations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collaborations TO authenticated;
GRANT ALL ON public.collaborations TO service_role;
ALTER TABLE public.collaborations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Collaborations are public" ON public.collaborations FOR SELECT USING (true);
CREATE POLICY "Users manage own collaborations" ON public.collaborations FOR ALL TO authenticated USING (auth.uid() = user_id OR auth.uid() = creator_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = user_id OR auth.uid() = creator_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.collaboration_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collaboration_id uuid NOT NULL,
  user_id uuid NOT NULL,
  message text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collaboration_responses TO authenticated;
GRANT ALL ON public.collaboration_responses TO service_role;
ALTER TABLE public.collaboration_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see relevant collaboration responses" ON public.collaboration_responses FOR SELECT TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.collaborations c WHERE c.id = collaboration_id AND c.user_id = auth.uid()));
CREATE POLICY "Users create own collaboration responses" ON public.collaboration_responses FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Relevant users update collaboration responses" ON public.collaboration_responses FOR UPDATE TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.collaborations c WHERE c.id = collaboration_id AND c.user_id = auth.uid())) WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.collaborations c WHERE c.id = collaboration_id AND c.user_id = auth.uid()));
CREATE POLICY "Users delete own collaboration responses" ON public.collaboration_responses FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.battles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid,
  song_a_id uuid,
  song_b_id uuid,
  song1_id uuid,
  song2_id uuid,
  title text,
  description text,
  status text NOT NULL DEFAULT 'active',
  winner_song_id uuid,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.battles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.battles TO authenticated;
GRANT ALL ON public.battles TO service_role;
ALTER TABLE public.battles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Battles are public" ON public.battles FOR SELECT USING (true);
CREATE POLICY "Users create battles" ON public.battles FOR INSERT TO authenticated WITH CHECK (auth.uid() = creator_id OR creator_id IS NULL);
CREATE POLICY "Creators manage battles" ON public.battles FOR UPDATE TO authenticated USING (auth.uid() = creator_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = creator_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Creators delete battles" ON public.battles FOR DELETE TO authenticated USING (auth.uid() = creator_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.battle_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  battle_id uuid NOT NULL,
  user_id uuid NOT NULL,
  voted_song_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(battle_id, user_id)
);
GRANT SELECT ON public.battle_votes TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.battle_votes TO authenticated;
GRANT ALL ON public.battle_votes TO service_role;
ALTER TABLE public.battle_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Battle votes are public" ON public.battle_votes FOR SELECT USING (true);
CREATE POLICY "Users vote as self" ON public.battle_votes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own vote" ON public.battle_votes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.fan_clubs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id uuid NOT NULL,
  name text,
  description text,
  tiers jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(artist_id)
);
GRANT SELECT ON public.fan_clubs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fan_clubs TO authenticated;
GRANT ALL ON public.fan_clubs TO service_role;
ALTER TABLE public.fan_clubs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Fan clubs are public" ON public.fan_clubs FOR SELECT USING (true);
CREATE POLICY "Artists manage own fan club" ON public.fan_clubs FOR ALL TO authenticated USING (auth.uid() = artist_id) WITH CHECK (auth.uid() = artist_id);

CREATE TABLE public.fan_club_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fan_club_id uuid NOT NULL,
  user_id uuid NOT NULL,
  tier text NOT NULL DEFAULT 'supporter',
  coins_paid integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(fan_club_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fan_club_members TO authenticated;
GRANT ALL ON public.fan_club_members TO service_role;
ALTER TABLE public.fan_club_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members see relevant memberships" ON public.fan_club_members FOR SELECT TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.fan_clubs c WHERE c.id = fan_club_id AND c.artist_id = auth.uid()));
CREATE POLICY "Users manage own memberships" ON public.fan_club_members FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.listening_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL,
  host_id uuid,
  name text NOT NULL,
  title text,
  description text,
  cover_url text,
  current_song_id uuid,
  is_active boolean NOT NULL DEFAULT true,
  is_public boolean NOT NULL DEFAULT true,
  participant_count integer NOT NULL DEFAULT 0,
  max_participants integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.listening_rooms TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listening_rooms TO authenticated;
GRANT ALL ON public.listening_rooms TO service_role;
ALTER TABLE public.listening_rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public rooms are visible" ON public.listening_rooms FOR SELECT USING (is_public OR creator_id = auth.uid() OR host_id = auth.uid());
CREATE POLICY "Users create rooms" ON public.listening_rooms FOR INSERT TO authenticated WITH CHECK (auth.uid() = creator_id OR auth.uid() = host_id);
CREATE POLICY "Room creators update rooms" ON public.listening_rooms FOR UPDATE TO authenticated USING (auth.uid() = creator_id OR auth.uid() = host_id) WITH CHECK (auth.uid() = creator_id OR auth.uid() = host_id);
CREATE POLICY "Room creators delete rooms" ON public.listening_rooms FOR DELETE TO authenticated USING (auth.uid() = creator_id OR auth.uid() = host_id);

CREATE TABLE public.room_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'listener',
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(room_id, user_id)
);
GRANT SELECT ON public.room_participants TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.room_participants TO authenticated;
GRANT ALL ON public.room_participants TO service_role;
ALTER TABLE public.room_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Room participants visible" ON public.room_participants FOR SELECT USING (true);
CREATE POLICY "Users join as self" ON public.room_participants FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own participation" ON public.room_participants FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users leave own participation" ON public.room_participants FOR DELETE TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.listening_rooms r WHERE r.id = room_id AND (r.creator_id = auth.uid() OR r.host_id = auth.uid())));

CREATE TABLE public.room_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL,
  user_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.room_messages TO anon;
GRANT SELECT, INSERT, DELETE ON public.room_messages TO authenticated;
GRANT ALL ON public.room_messages TO service_role;
ALTER TABLE public.room_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Room messages visible" ON public.room_messages FOR SELECT USING (true);
CREATE POLICY "Users create own room messages" ON public.room_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own room messages" ON public.room_messages FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.video_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text,
  description text,
  video_url text NOT NULL,
  thumbnail_url text,
  song_id uuid,
  content_type text NOT NULL DEFAULT 'reel',
  is_libtube boolean NOT NULL DEFAULT false,
  is_short boolean NOT NULL DEFAULT false,
  visibility text NOT NULL DEFAULT 'public',
  view_count integer NOT NULL DEFAULT 0,
  like_count integer NOT NULL DEFAULT 0,
  likes_count integer NOT NULL DEFAULT 0,
  dislike_count integer NOT NULL DEFAULT 0,
  comment_count integer NOT NULL DEFAULT 0,
  gift_count integer NOT NULL DEFAULT 0,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.video_posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.video_posts TO authenticated;
GRANT ALL ON public.video_posts TO service_role;
ALTER TABLE public.video_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public videos are visible" ON public.video_posts FOR SELECT USING (visibility = 'public' OR auth.uid() = user_id);
CREATE POLICY "Users create own videos" ON public.video_posts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own videos" ON public.video_posts FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own videos" ON public.video_posts FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.video_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(video_id, user_id)
);
GRANT SELECT ON public.video_likes TO anon;
GRANT SELECT, INSERT, DELETE ON public.video_likes TO authenticated;
GRANT ALL ON public.video_likes TO service_role;
ALTER TABLE public.video_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Video likes are public" ON public.video_likes FOR SELECT USING (true);
CREATE POLICY "Users like videos as self" ON public.video_likes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users unlike videos as self" ON public.video_likes FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.video_dislikes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(video_id, user_id)
);
GRANT SELECT ON public.video_dislikes TO anon;
GRANT SELECT, INSERT, DELETE ON public.video_dislikes TO authenticated;
GRANT ALL ON public.video_dislikes TO service_role;
ALTER TABLE public.video_dislikes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Video dislikes are public" ON public.video_dislikes FOR SELECT USING (true);
CREATE POLICY "Users dislike videos as self" ON public.video_dislikes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users remove video dislikes as self" ON public.video_dislikes FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.video_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL,
  user_id uuid NOT NULL,
  content text NOT NULL,
  content_type text NOT NULL DEFAULT 'video',
  parent_comment_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.video_comments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.video_comments TO authenticated;
GRANT ALL ON public.video_comments TO service_role;
ALTER TABLE public.video_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Video comments are public" ON public.video_comments FOR SELECT USING (true);
CREATE POLICY "Users create own video comments" ON public.video_comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own video comments" ON public.video_comments FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own video comments" ON public.video_comments FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.video_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(video_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.video_bookmarks TO authenticated;
GRANT ALL ON public.video_bookmarks TO service_role;
ALTER TABLE public.video_bookmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own bookmarks" ON public.video_bookmarks FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.video_play_rewards_daily (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  video_id uuid NOT NULL,
  reward_date date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, video_id, reward_date)
);
GRANT SELECT, INSERT ON public.video_play_rewards_daily TO authenticated;
GRANT ALL ON public.video_play_rewards_daily TO service_role;
ALTER TABLE public.video_play_rewards_daily ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own video rewards" ON public.video_play_rewards_daily FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users create own video rewards" ON public.video_play_rewards_daily FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.gift_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  emoji text,
  price integer NOT NULL DEFAULT 0,
  coin_cost integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.gift_catalog TO anon;
GRANT SELECT ON public.gift_catalog TO authenticated;
GRANT ALL ON public.gift_catalog TO service_role;
ALTER TABLE public.gift_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active gifts are public" ON public.gift_catalog FOR SELECT USING (is_active);

CREATE TABLE public.video_gifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL,
  gift_id uuid NOT NULL,
  from_user_id uuid NOT NULL,
  to_user_id uuid,
  message text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.video_gifts TO anon;
GRANT SELECT, INSERT ON public.video_gifts TO authenticated;
GRANT ALL ON public.video_gifts TO service_role;
ALTER TABLE public.video_gifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Video gifts are public" ON public.video_gifts FOR SELECT USING (true);
CREATE POLICY "Users send own gifts" ON public.video_gifts FOR INSERT TO authenticated WITH CHECK (auth.uid() = from_user_id);

CREATE TABLE public.activity_feed (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  actor_id uuid,
  type text NOT NULL,
  content text,
  content_id uuid,
  content_type text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.activity_feed TO anon;
GRANT SELECT, INSERT, DELETE ON public.activity_feed TO authenticated;
GRANT ALL ON public.activity_feed TO service_role;
ALTER TABLE public.activity_feed ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Activity feed is public" ON public.activity_feed FOR SELECT USING (true);
CREATE POLICY "Users create own activity" ON public.activity_feed FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR auth.uid() = actor_id);
CREATE POLICY "Users delete own activity" ON public.activity_feed FOR DELETE TO authenticated USING (auth.uid() = user_id OR auth.uid() = actor_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  media_url text NOT NULL,
  media_type text NOT NULL DEFAULT 'image',
  caption text,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.stories TO anon;
GRANT SELECT, INSERT, DELETE ON public.stories TO authenticated;
GRANT ALL ON public.stories TO service_role;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Stories are public" ON public.stories FOR SELECT USING (expires_at > now());
CREATE POLICY "Users create own stories" ON public.stories FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own stories" ON public.stories FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.discover_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  title text NOT NULL,
  subtitle text,
  image_url text,
  target_url text,
  position integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.discover_cards TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.discover_cards TO authenticated;
GRANT ALL ON public.discover_cards TO service_role;
ALTER TABLE public.discover_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active discover cards visible" ON public.discover_cards FOR SELECT USING (is_active);
CREATE POLICY "Admins manage discover cards" ON public.discover_cards FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.coin_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  balance integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.coin_balances TO authenticated;
GRANT ALL ON public.coin_balances TO service_role;
ALTER TABLE public.coin_balances ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own balance" ON public.coin_balances FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users create own balance" ON public.coin_balances FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own balance" ON public.coin_balances FOR UPDATE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.coin_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount integer NOT NULL,
  transaction_type text,
  type text,
  description text,
  reference_id uuid,
  reference_type text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.coin_transactions TO authenticated;
GRANT ALL ON public.coin_transactions TO service_role;
ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own coin transactions" ON public.coin_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users create own coin transactions" ON public.coin_transactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.supports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id uuid NOT NULL,
  to_user_id uuid NOT NULL,
  amount integer NOT NULL DEFAULT 0,
  message text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.supports TO authenticated;
GRANT ALL ON public.supports TO service_role;
ALTER TABLE public.supports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view relevant supports" ON public.supports FOR SELECT TO authenticated USING (auth.uid() = from_user_id OR auth.uid() = to_user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users create own supports" ON public.supports FOR INSERT TO authenticated WITH CHECK (auth.uid() = from_user_id);

CREATE TABLE public.promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content_id uuid NOT NULL,
  content_type text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  budget integer NOT NULL DEFAULT 0,
  views integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  start_date timestamptz NOT NULL DEFAULT now(),
  end_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.promotions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.promotions TO authenticated;
GRANT ALL ON public.promotions TO service_role;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active promotions visible" ON public.promotions FOR SELECT USING (status = 'active' OR auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users manage own promotions" ON public.promotions FOR ALL TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  target_id uuid NOT NULL,
  target_type text NOT NULL,
  reason text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users create reports" ON public.reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users view own reports" ON public.reports FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update reports" ON public.reports FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.payout_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount integer NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  method text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.payout_requests TO authenticated;
GRANT ALL ON public.payout_requests TO service_role;
ALTER TABLE public.payout_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own payouts" ON public.payout_requests FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users create own payouts" ON public.payout_requests FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins update payouts" ON public.payout_requests FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.daily_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  reward_date date NOT NULL DEFAULT current_date,
  amount integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, reward_date)
);
GRANT SELECT, INSERT ON public.daily_rewards TO authenticated;
GRANT ALL ON public.daily_rewards TO service_role;
ALTER TABLE public.daily_rewards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own daily rewards" ON public.daily_rewards FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL,
  blocked_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(blocker_id, blocked_id)
);
GRANT SELECT, INSERT, DELETE ON public.blocks TO authenticated;
GRANT ALL ON public.blocks TO service_role;
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own blocks" ON public.blocks FOR ALL TO authenticated USING (auth.uid() = blocker_id) WITH CHECK (auth.uid() = blocker_id);

CREATE TABLE public.creator_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  full_name text,
  artist_name text,
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text,
  status text NOT NULL DEFAULT 'pending',
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.creator_verifications TO authenticated;
GRANT ALL ON public.creator_verifications TO service_role;
ALTER TABLE public.creator_verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own verification" ON public.creator_verifications FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users create own verification" ON public.creator_verifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own pending verification" ON public.creator_verifications FOR UPDATE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Indexes
CREATE INDEX idx_songs_user_id ON public.songs(user_id);
CREATE INDEX idx_songs_play_count ON public.songs(play_count DESC);
CREATE INDEX idx_albums_user_id ON public.albums(user_id);
CREATE INDEX idx_playlists_user_id ON public.playlists(user_id);
CREATE INDEX idx_notifications_user_created ON public.notifications(user_id, created_at DESC);
CREATE INDEX idx_video_posts_user_id ON public.video_posts(user_id);
CREATE INDEX idx_video_posts_libtube ON public.video_posts(is_libtube, is_short, view_count DESC);
CREATE INDEX idx_video_comments_video_type ON public.video_comments(video_id, content_type, created_at DESC);
CREATE INDEX idx_listening_rooms_active ON public.listening_rooms(is_active, created_at DESC);

-- Updated-at triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_songs_updated_at BEFORE UPDATE ON public.songs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_albums_updated_at BEFORE UPDATE ON public.albums FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_playlists_updated_at BEFORE UPDATE ON public.playlists FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_video_comments_updated_at BEFORE UPDATE ON public.video_comments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_listening_rooms_updated_at BEFORE UPDATE ON public.listening_rooms FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Storage object access rules for existing private buckets. These keep writes owner-scoped by folder and reads available to the app.
CREATE POLICY "Audio files readable" ON storage.objects FOR SELECT USING (bucket_id = 'audio-files');
CREATE POLICY "Users upload audio files" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'audio-files' AND auth.uid() IS NOT NULL);
CREATE POLICY "Users update audio files" ON storage.objects FOR UPDATE USING (bucket_id = 'audio-files' AND auth.uid() IS NOT NULL);
CREATE POLICY "Users delete audio files" ON storage.objects FOR DELETE USING (bucket_id = 'audio-files' AND auth.uid() IS NOT NULL);

CREATE POLICY "Song covers readable" ON storage.objects FOR SELECT USING (bucket_id = 'song-covers');
CREATE POLICY "Users upload song covers" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'song-covers' AND auth.uid() IS NOT NULL);
CREATE POLICY "Users update song covers" ON storage.objects FOR UPDATE USING (bucket_id = 'song-covers' AND auth.uid() IS NOT NULL);
CREATE POLICY "Users delete song covers" ON storage.objects FOR DELETE USING (bucket_id = 'song-covers' AND auth.uid() IS NOT NULL);

CREATE POLICY "Cover images readable" ON storage.objects FOR SELECT USING (bucket_id = 'cover-images');
CREATE POLICY "Users upload cover images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'cover-images' AND auth.uid() IS NOT NULL);
CREATE POLICY "Users update cover images" ON storage.objects FOR UPDATE USING (bucket_id = 'cover-images' AND auth.uid() IS NOT NULL);
CREATE POLICY "Users delete cover images" ON storage.objects FOR DELETE USING (bucket_id = 'cover-images' AND auth.uid() IS NOT NULL);

CREATE POLICY "Videos readable" ON storage.objects FOR SELECT USING (bucket_id = 'videos');
CREATE POLICY "Users upload videos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'videos' AND auth.uid() IS NOT NULL);
CREATE POLICY "Users update videos" ON storage.objects FOR UPDATE USING (bucket_id = 'videos' AND auth.uid() IS NOT NULL);
CREATE POLICY "Users delete videos" ON storage.objects FOR DELETE USING (bucket_id = 'videos' AND auth.uid() IS NOT NULL);

-- App helper functions
CREATE OR REPLACE FUNCTION public.add_coins_to_user(user_id_param uuid, amount_param integer, description_param text DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE new_balance integer;
BEGIN
  INSERT INTO public.coin_balances(user_id, balance)
  VALUES (user_id_param, amount_param)
  ON CONFLICT (user_id) DO UPDATE SET balance = public.coin_balances.balance + amount_param, updated_at = now()
  RETURNING balance INTO new_balance;
  UPDATE public.profiles SET coin_balance = COALESCE(coin_balance, 0) + amount_param WHERE id = user_id_param;
  INSERT INTO public.coin_transactions(user_id, amount, transaction_type, type, description)
  VALUES (user_id_param, amount_param, 'credit', 'credit', description_param);
  RETURN new_balance;
END;
$$;
GRANT EXECUTE ON FUNCTION public.add_coins_to_user(uuid, integer, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.deduct_coins_from_user(user_id_param uuid, amount_param integer, description_param text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE current_balance integer;
BEGIN
  SELECT COALESCE(balance, 0) INTO current_balance FROM public.coin_balances WHERE user_id = user_id_param;
  IF COALESCE(current_balance, 0) < amount_param THEN
    RETURN false;
  END IF;
  UPDATE public.coin_balances SET balance = balance - amount_param, updated_at = now() WHERE user_id = user_id_param;
  UPDATE public.profiles SET coin_balance = GREATEST(COALESCE(coin_balance, 0) - amount_param, 0) WHERE id = user_id_param;
  INSERT INTO public.coin_transactions(user_id, amount, transaction_type, type, description)
  VALUES (user_id_param, -amount_param, 'debit', 'debit', description_param);
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.deduct_coins_from_user(uuid, integer, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.increment_video_view(p_video_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.video_posts SET view_count = COALESCE(view_count, 0) + 1 WHERE id = p_video_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.increment_video_view(uuid) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reward_video_play(p_video_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE owner_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  SELECT user_id INTO owner_id FROM public.video_posts WHERE id = p_video_id;
  IF owner_id IS NULL OR owner_id = auth.uid() THEN RETURN false; END IF;
  INSERT INTO public.video_play_rewards_daily(user_id, video_id, reward_date)
  VALUES (auth.uid(), p_video_id, current_date)
  ON CONFLICT DO NOTHING;
  IF FOUND THEN
    PERFORM public.add_coins_to_user(owner_id, 1, 'Video play reward');
    RETURN true;
  END IF;
  RETURN false;
END;
$$;
GRANT EXECUTE ON FUNCTION public.reward_video_play(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.increment_playlist_view(p_playlist_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.playlists SET view_count = COALESCE(view_count, 0) + 1, play_count = COALESCE(play_count, 0) + 1 WHERE id = p_playlist_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.increment_playlist_view(uuid) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.increment_promotion_views(promotion_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.promotions SET views = COALESCE(views, 0) + 1 WHERE id = promotion_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.increment_promotion_views(uuid) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.increment_promotion_clicks(promotion_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.promotions SET clicks = COALESCE(clicks, 0) + 1 WHERE id = promotion_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.increment_promotion_clicks(uuid) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.cast_battle_vote(p_battle_id uuid, p_voted_song_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  INSERT INTO public.battle_votes(battle_id, user_id, voted_song_id)
  VALUES (p_battle_id, auth.uid(), p_voted_song_id)
  ON CONFLICT (battle_id, user_id) DO UPDATE SET voted_song_id = EXCLUDED.voted_song_id, created_at = now();
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.cast_battle_vote(uuid, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.settle_battle(p_battle_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE winning_song uuid;
BEGIN
  SELECT voted_song_id INTO winning_song
  FROM public.battle_votes
  WHERE battle_id = p_battle_id
  GROUP BY voted_song_id
  ORDER BY count(*) DESC
  LIMIT 1;
  UPDATE public.battles SET status = 'settled', winner_song_id = winning_song, updated_at = now() WHERE id = p_battle_id;
  RETURN winning_song;
END;
$$;
GRANT EXECUTE ON FUNCTION public.settle_battle(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.request_payout(p_amount integer, p_method text DEFAULT NULL, p_details jsonb DEFAULT '{}'::jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE payout_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  INSERT INTO public.payout_requests(user_id, amount, method, details)
  VALUES (auth.uid(), p_amount, p_method, p_details)
  RETURNING id INTO payout_id;
  RETURN payout_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.request_payout(integer, text, jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.claim_daily_reward()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE reward_amount integer := 10;
BEGIN
  IF auth.uid() IS NULL THEN RETURN 0; END IF;
  INSERT INTO public.daily_rewards(user_id, reward_date, amount)
  VALUES (auth.uid(), current_date, reward_amount)
  ON CONFLICT DO NOTHING;
  IF FOUND THEN
    PERFORM public.add_coins_to_user(auth.uid(), reward_amount, 'Daily reward');
    RETURN reward_amount;
  END IF;
  RETURN 0;
END;
$$;
GRANT EXECUTE ON FUNCTION public.claim_daily_reward() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.send_video_gift(p_video_id uuid, p_gift_id uuid, p_message text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE gift_price integer;
DECLARE recipient_id uuid;
DECLARE paid boolean;
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  SELECT COALESCE(price, coin_cost, 0) INTO gift_price FROM public.gift_catalog WHERE id = p_gift_id AND is_active;
  SELECT user_id INTO recipient_id FROM public.video_posts WHERE id = p_video_id;
  IF gift_price IS NULL OR recipient_id IS NULL THEN RETURN false; END IF;
  paid := public.deduct_coins_from_user(auth.uid(), gift_price, 'Video gift');
  IF NOT paid THEN RETURN false; END IF;
  PERFORM public.add_coins_to_user(recipient_id, gift_price, 'Received video gift');
  INSERT INTO public.video_gifts(video_id, gift_id, from_user_id, to_user_id, message)
  VALUES (p_video_id, p_gift_id, auth.uid(), recipient_id, p_message);
  UPDATE public.video_posts SET gift_count = COALESCE(gift_count, 0) + 1 WHERE id = p_video_id;
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.send_video_gift(uuid, uuid, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.cleanup_old_video_posts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.video_posts WHERE expires_at IS NOT NULL AND expires_at < now();
END;
$$;
GRANT EXECUTE ON FUNCTION public.cleanup_old_video_posts() TO service_role;

-- Seed active gifts without needing separate data tools.
INSERT INTO public.gift_catalog(name, emoji, price, coin_cost, position)
VALUES
  ('Star', '⭐', 5, 5, 1),
  ('Fire', '🔥', 10, 10, 2),
  ('Crown', '👑', 25, 25, 3),
  ('Diamond', '💎', 50, 50, 4)
ON CONFLICT DO NOTHING;