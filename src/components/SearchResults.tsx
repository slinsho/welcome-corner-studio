import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Music, User } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import defaultAvatar from '@/assets/default-avatar.png';

interface SearchResultsProps {
  query: string;
  onClose: () => void;
}

interface Profile {
  id: string;
  artist_name?: string;
  full_name?: string;
  avatar_url?: string;
}

interface Song {
  id: string;
  title: string;
  artist?: string;
  cover_url?: string;
  user_id: string;
}

const SearchResults: React.FC<SearchResultsProps> = ({ query, onClose }) => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [followingUsers, setFollowingUsers] = useState<Set<string>>(new Set());
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (query.length > 0) {
      searchAll(query);
    } else {
      setProfiles([]);
      setSongs([]);
    }
  }, [query]);

  const searchAll = async (searchQuery: string) => {
    setLoading(true);
    try {
      // Search profiles by artist name or full name
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id, artist_name, full_name, avatar_url')
        .or(`artist_name.ilike.%${searchQuery}%,full_name.ilike.%${searchQuery}%`)
        .limit(10);

      // Search songs by title
      const { data: songData } = await supabase
        .from('songs')
        .select('id, title, artist, cover_url, user_id')
        .ilike('title', `%${searchQuery}%`)
        .limit(10);

      setProfiles(profileData || []);
      setSongs(songData || []);

      // Get following status for each profile
      if (user && profileData) {
        const profileIds = profileData.map(p => p.id);
        const { data: followData } = await supabase
          .from('follows')
          .select('following_id')
          .eq('follower_id', user.id)
          .in('following_id', profileIds);
        
        setFollowingUsers(new Set(followData?.map(f => f.following_id) || []));
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async (profileId: string) => {
    if (!user) return;

    try {
      const isFollowing = followingUsers.has(profileId);
      
      if (isFollowing) {
        await supabase
          .from('follows')
          .delete()
          .eq('follower_id', user.id)
          .eq('following_id', profileId);
        
        setFollowingUsers(prev => {
          const newSet = new Set(prev);
          newSet.delete(profileId);
          return newSet;
        });
      } else {
        await supabase
          .from('follows')
          .insert({
            follower_id: user.id,
            following_id: profileId
          });
        
        setFollowingUsers(prev => new Set(prev).add(profileId));

        // Create notification
        await supabase
          .from('notifications')
          .insert({
            user_id: profileId,
            type: 'follow',
            message: 'started following you',
            from_user_id: user.id
          });
      }
    } catch (error) {
      console.error('Follow error:', error);
    }
  };

  const handleProfileClick = (profileId: string) => {
    navigate(`/profile/${profileId}`);
    onClose();
  };

  const handleSongClick = (songId: string) => {
    navigate(`/song/${songId}`);
    onClose();
  };

  if (!query) return null;

  return (
    <Card className="absolute top-full left-0 right-0 mt-1 bg-music-card border-border z-50 max-h-96 overflow-y-auto">
      {loading && (
        <div className="p-4 text-center text-music-text-muted">
          Searching...
        </div>
      )}
      
      {!loading && profiles.length === 0 && songs.length === 0 && query.length > 0 && (
        <div className="p-4 text-center text-music-text-muted">
          No results found
        </div>
      )}

      {profiles.length > 0 && (
        <div className="p-3">
          <h4 className="text-sm font-semibold text-music-text mb-3 flex items-center">
            <User className="h-4 w-4 mr-2" />
            Artists
          </h4>
          <div className="space-y-2">
            {profiles.map((profile) => (
              <div key={profile.id} className="flex items-center justify-between p-2 hover:bg-music-card-hover rounded-lg">
                <div 
                  className="flex items-center space-x-3 flex-1 cursor-pointer"
                  onClick={() => handleProfileClick(profile.id)}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={profile.avatar_url || defaultAvatar} />
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {profile.artist_name?.[0] || profile.full_name?.[0] || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-music-text font-medium">
                    {profile.artist_name || profile.full_name || 'Unknown Artist'}
                  </span>
                </div>
                {user && user.id !== profile.id && (
                  <Button
                    size="sm"
                    variant={followingUsers.has(profile.id) ? "outline" : "default"}
                    onClick={() => handleFollow(profile.id)}
                    className="ml-2"
                  >
                    {followingUsers.has(profile.id) ? 'Following' : 'Follow'}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {songs.length > 0 && (
        <div className="p-3 border-t border-border">
          <h4 className="text-sm font-semibold text-music-text mb-3 flex items-center">
            <Music className="h-4 w-4 mr-2" />
            Songs
          </h4>
          <div className="space-y-2">
            {songs.map((song) => (
              <div 
                key={song.id} 
                className="flex items-center space-x-3 p-2 hover:bg-music-card-hover rounded-lg cursor-pointer"
                onClick={() => handleSongClick(song.id)}
              >
                <img 
                  src={song.cover_url || '/placeholder.svg'} 
                  alt={song.title}
                  className="h-8 w-8 rounded object-cover"
                />
                <div>
                  <p className="text-music-text font-medium">{song.title}</p>
                  <p className="text-music-text-muted text-sm">{song.artist}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};

export default SearchResults;