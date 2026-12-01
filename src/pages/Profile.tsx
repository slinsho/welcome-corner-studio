import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import Navigation from '@/components/Navigation';
import ProfileHeader from '@/components/ProfileHeader';
import ProfileSections from '@/components/ProfileSections';
import MobileBottomNav from '@/components/MobileBottomNav';

const Profile = () => {
  const { userId } = useParams<{ userId: string }>();
  const { user, profile: currentProfile } = useAuth();
  const [profileData, setProfileData] = useState<any>(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [songs, setSongs] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [topTracks, setTopTracks] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [likedSongs, setLikedSongs] = useState([]);
  const [followers, setFollowers] = useState([]);
  const [followingUsers, setFollowingUsers] = useState([]);
  const [libtubeVideos, setLibtubeVideos] = useState<any[]>([]);
  const [libtubeShorts, setLibtubeShorts] = useState<any[]>([]);

  useEffect(() => {
    loadProfileData();
  }, [userId, user, currentProfile]);

  const loadProfileData = async () => {
    const targetUserId = userId || user?.id;
    if (!targetUserId) return;

    setIsOwnProfile(!userId || userId === user?.id);
    setLoading(true);
    
    try {
      let profile;
      
      if (!userId || userId === user?.id) {
        profile = currentProfile;
        setProfileData(currentProfile);
      } else {
        const { data, error } = await supabase.from('profiles').select('*').eq('id', targetUserId).single();
        if (error) throw error;
        profile = data;
        setProfileData(data);
      }

      if (!profile) return;

      const [songsResult, albumsResult, playlistsResult, likedSongsResult, followersResult, followingResult, videosResult, shortsResult] = await Promise.all([
        supabase.from('songs').select('*').eq('user_id', profile.id).is('album_id', null).order('created_at', { ascending: false }),
        supabase.from('albums').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }),
        supabase.from('playlists').select('id, name, cover_url, user_id, created_at').eq('user_id', profile.id).order('created_at', { ascending: false }),
        supabase.from('likes').select('song:songs(id, title, artist, cover_url, audio_url, play_count, user_id)').eq('user_id', profile.id).order('created_at', { ascending: false }),
        supabase.from('follows').select('follower:profiles!follower_id(id, artist_name, full_name, avatar_url)').eq('following_id', profile.id),
        supabase.from('follows').select('following:profiles!following_id(id, artist_name, full_name, avatar_url)').eq('follower_id', profile.id),
        profile.is_verified
          ? (supabase as any).from('video_posts').select('id, title, caption, thumbnail_url, video_url, duration, view_count, created_at').eq('user_id', profile.id).eq('is_libtube', true).eq('is_short', false).order('created_at', { ascending: false })
          : Promise.resolve({ data: [] as any[] } as any),
        profile.is_verified
          ? (supabase as any).from('video_posts').select('id, title, caption, thumbnail_url, video_url, duration, view_count, created_at').eq('user_id', profile.id).eq('is_short', true).order('created_at', { ascending: false })
          : Promise.resolve({ data: [] as any[] } as any),
      ]);

      const playlistsData = playlistsResult.data || [];
      const playlistsWithCounts = await Promise.all(
        playlistsData.map(async (playlist: any) => {
          const { count } = await supabase.from('playlist_songs').select('*', { count: 'exact', head: true }).eq('playlist_id', playlist.id);
          return { ...playlist, song_count: count || 0 };
        })
      );

      const userSongs = songsResult.data || [];
      setSongs(userSongs);
      setAlbums(albumsResult.data || []);
      setTopTracks(userSongs.slice().sort((a: any, b: any) => b.play_count - a.play_count).slice(0, 10));
      setPlaylists(playlistsWithCounts);
      setLikedSongs(likedSongsResult.data?.map((like: any) => like.song).filter(Boolean) || []);
      setFollowers(followersResult.data?.map((follow: any) => follow.follower).filter(Boolean) || []);
      setFollowingUsers(followingResult.data?.map((follow: any) => follow.following).filter(Boolean) || []);
      setLibtubeVideos((videosResult as any)?.data || []);
      setLibtubeShorts((shortsResult as any)?.data || []);

      const totalPlays = userSongs.reduce((sum: number, song: any) => sum + (song.play_count || 0), 0);
      if (totalPlays !== profile.total_plays) {
        await supabase.from('profiles').update({ total_plays: totalPlays }).eq('id', profile.id);
        setProfileData((prev: any) => ({ ...prev, total_plays: totalPlays }));
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
    }
    setLoading(false);
  };

  const socialLinks = [];
  if (profileData?.website_link) socialLinks.push({ platform: 'Website', url: profileData.website_link });
  if (profileData?.instagram) socialLinks.push({ platform: 'Instagram', url: `https://instagram.com/${profileData.instagram}` });
  if (profileData?.facebook) socialLinks.push({ platform: 'Facebook', url: `https://facebook.com/${profileData.facebook}` });
  if (profileData?.youtube) socialLinks.push({ platform: 'YouTube', url: `https://youtube.com/@${profileData.youtube}` });
  if (profileData?.tiktok) socialLinks.push({ platform: 'TikTok', url: `https://tiktok.com/@${profileData.tiktok}` });

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground text-sm">Please log in to view profiles.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-40 lg:pb-8">
      <Navigation />
      
      <div className="max-w-lg mx-auto">
        {loading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="flex flex-col items-center gap-2">
              <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-muted-foreground">Loading profile...</p>
            </div>
          </div>
        ) : (
          <>
            <ProfileHeader
              profileData={profileData}
              isOwnProfile={isOwnProfile}
              followerCount={followers.length}
              followingCount={followingUsers.length}
            />
            <ProfileSections
              profileData={profileData}
              socialLinks={socialLinks}
              songs={songs}
              albums={albums}
              topTracks={topTracks}
              playlists={playlists}
              likedSongs={likedSongs}
              followers={followers}
              following={followingUsers}
              libtubeVideos={libtubeVideos}
              libtubeShorts={libtubeShorts}
              onDataUpdate={loadProfileData}
            />
          </>
        )}
      </div>

      <MobileBottomNav />
    </div>
  );
};

export default Profile;
