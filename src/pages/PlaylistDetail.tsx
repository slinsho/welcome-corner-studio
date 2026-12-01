import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useAudio } from '@/contexts/AudioContext';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import SupportArtistButton from '@/components/SupportArtistButton';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Play, Clock, Trash2, PlayCircle, Music2, ListMusic, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import PlaylistCollaborators from '@/components/PlaylistCollaborators';

interface Song {
  id: string;
  title: string;
  artist?: string;
  duration?: number;
  cover_url?: string;
  audio_url?: string;
  play_count: number;
}

interface PlaylistSong {
  id: string;
  position: number;
  song: Song;
}

interface Playlist {
  id: string;
  name: string;
  description?: string;
  cover_url?: string;
  user_id: string;
  view_count?: number;
  profiles?: {
    username?: string;
    artist_name?: string;
  };
}

const PlaylistDetail = () => {
  const { playlistId } = useParams<{ playlistId: string }>();
  const { user } = useAuth();
  const { playSong } = useAudio();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [songs, setSongs] = useState<PlaylistSong[]>([]);
  const [similarPlaylists, setSimilarPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlaylist();
    if (playlistId) {
      supabase.rpc('increment_playlist_view' as any, { p_playlist_id: playlistId });
    }
    if (!playlistId) return;
    // Realtime sync for collaborative playlists
    const channel = supabase
      .channel(`playlist-${playlistId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'playlist_songs', filter: `playlist_id=eq.${playlistId}` }, () => {
        loadPlaylist();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [playlistId]);

  const loadPlaylist = async () => {
    if (!playlistId) return;

    try {
      // Load playlist details
      const { data: playlistData, error: playlistError } = await supabase
        .from('playlists')
        .select(`
          *,
          profiles(username, artist_name)
        `)
        .eq('id', playlistId)
        .single();

      if (playlistError) throw playlistError;
      setPlaylist(playlistData);

      // Load playlist songs
      const { data: songsData, error: songsError } = await supabase
        .from('playlist_songs')
        .select(`
          id,
          position,
          song:songs (
            id,
            title,
            artist,
            duration,
            cover_url,
            audio_url,
            play_count
          )
        `)
        .eq('playlist_id', playlistId)
        .order('position');

      if (songsError) throw songsError;
      setSongs(songsData || []);

      // Load similar playlists (public playlists from other users)
      const { data: similarData } = await supabase
        .from('playlists')
        .select(`
          *,
          profiles(username, artist_name)
        `)
        .eq('is_public', true)
        .neq('id', playlistId)
        .limit(10);

      setSimilarPlaylists(similarData || []);
    } catch (error) {
      console.error('Error loading playlist:', error);
      toast({
        title: "Error",
        description: "Failed to load playlist.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveSong = async (playlistSongId: string) => {
    if (!user || playlist?.user_id !== user.id) return;

    try {
      const { error } = await supabase
        .from('playlist_songs')
        .delete()
        .eq('id', playlistSongId);

      if (error) throw error;

      setSongs(prev => prev.filter(ps => ps.id !== playlistSongId));
      toast({
        title: "Success",
        description: "Song removed from playlist."
      });
    } catch (error) {
      console.error('Error removing song:', error);
      toast({
        title: "Error",
        description: "Failed to remove song.",
        variant: "destructive"
      });
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-music-bg">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-music-text-muted">Loading playlist...</p>
        </div>
        <MobileBottomNav />
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="min-h-screen bg-music-bg">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-music-text-muted">Playlist not found</p>
        </div>
        <MobileBottomNav />
      </div>
    );
  }

  const isOwner = user?.id === playlist.user_id;

  return (
    <div className="min-h-screen bg-music-bg pb-40">
      <Navigation />
      
      {/* Hero Section with Playlist Cover */}
      <div className="relative h-[50vh] min-h-[400px] w-full overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${playlist.cover_url || '/placeholder.svg'})`,
            filter: 'blur(40px) brightness(0.4)',
            transform: 'scale(1.1)'
          }}
        />
        
        {/* Overlay Content */}
        <div className="relative h-full flex flex-col items-center justify-end pb-6 px-4">
          <img 
            src={playlist.cover_url || '/placeholder.svg'}
            alt={playlist.name}
            className="w-40 h-40 rounded-2xl object-cover shadow-2xl mb-4"
          />
          <div className="flex items-center gap-2 mb-2">
            <ListMusic className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold text-primary uppercase tracking-wider">
              Playlist
            </span>
          </div>
          <h1 className="text-3xl font-bold text-white text-center mb-2">
            {playlist.name}
          </h1>
          {playlist.description && (
            <p className="text-white/80 text-sm text-center max-w-md mb-2 line-clamp-2">
              {playlist.description}
            </p>
          )}
          <p className="text-white/60 text-sm">
            {songs.length} {songs.length === 1 ? 'song' : 'songs'} · {(playlist.view_count ?? 0).toLocaleString()} {(playlist.view_count ?? 0) === 1 ? 'view' : 'views'}
          </p>
        </div>
      </div>

      <div className="px-4 py-4">
        {/* Action Buttons */}
        {!isOwner && (
          <div className="mb-6">
            <SupportArtistButton
              artistId={playlist.user_id}
              artistName={playlist.profiles?.artist_name || playlist.profiles?.username || 'Artist'}
              playlistId={playlist.id}
            />
          </div>
        )}

        {/* Collaborators toggle + invite (owner controls) */}
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          <PlaylistCollaborators playlistId={playlist.id} isOwner={isOwner} />
          {isOwner && (
            <button
              onClick={async () => {
                const next = !(playlist as any).is_collaborative;
                await (supabase as any).from('playlists').update({ is_collaborative: next }).eq('id', playlist.id);
                setPlaylist({ ...(playlist as any), is_collaborative: next });
                toast({ title: next ? 'Now collaborative' : 'Now private' });
              }}
              className="text-xs px-3 py-1.5 rounded-full bg-card border border-border/30"
            >
              <Users className="h-3 w-3 inline mr-1" />
              {(playlist as any).is_collaborative ? 'Collaborative: ON' : 'Make collaborative'}
            </button>
          )}
        </div>

        {/* Songs List */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-music-text mb-3 flex items-center gap-2">
            <Music2 className="h-5 w-5 text-primary" />
            Tracks
          </h2>
          
          {songs.length === 0 ? (
            <Card className="bg-music-card border border-border rounded-2xl p-8 text-center">
              <Music2 className="h-12 w-12 text-music-text-muted mx-auto mb-3" />
              <p className="text-music-text-muted">No songs in this playlist yet</p>
            </Card>
          ) : (
            <div className="space-y-2">
              {songs.map((playlistSong, index) => {
                const song = playlistSong.song as Song;
                return (
                  <div
                    key={playlistSong.id}
                    className="bg-music-card border border-border rounded-xl p-3 hover:bg-music-card-hover transition-smooth"
                  >
                    <div className="flex items-center gap-3">
                      {/* Position */}
                      <span className="text-music-text-muted w-6 text-center text-sm font-medium">
                        {index + 1}
                      </span>

                      {/* Play Button */}
                      <button
                        onClick={() => playSong(song)}
                        className="flex-shrink-0 h-10 w-10 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-smooth group"
                      >
                        <Play className="h-4 w-4 text-primary group-hover:scale-110 transition-transform" fill="currentColor" />
                      </button>

                      {/* Song Info */}
                      <div 
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => navigate(`/song/${song.id}`)}
                      >
                        <p className="text-music-text font-medium truncate text-sm">
                          {song.title}
                        </p>
                        <p className="text-music-text-muted text-xs truncate">
                          {song.artist}
                        </p>
                      </div>

                      {/* Duration */}
                      <span className="text-music-text-muted text-xs">
                        {formatDuration(song.duration)}
                      </span>

                      {/* Remove Button (owner only) */}
                      {isOwner && (
                        <button
                          onClick={() => handleRemoveSong(playlistSong.id)}
                          className="flex-shrink-0 h-8 w-8 rounded-full hover:bg-destructive/10 flex items-center justify-center text-destructive transition-smooth"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Similar Playlists */}
        {similarPlaylists.length > 0 && (
          <div className="mb-4">
            <h2 className="text-xl font-bold text-music-text mb-3 flex items-center gap-2">
              <ListMusic className="h-5 w-5 text-primary" />
              Similar Playlists
            </h2>
            
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {similarPlaylists.map((simPlaylist) => (
                <div
                  key={simPlaylist.id}
                  onClick={() => navigate(`/playlist/${simPlaylist.id}`)}
                  className="flex-shrink-0 w-36 cursor-pointer group"
                >
                  <div className="relative mb-2 rounded-xl overflow-hidden shadow-card">
                    <img
                      src={simPlaylist.cover_url || '/placeholder.svg'}
                      alt={simPlaylist.name}
                      className="w-full aspect-square object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <PlayCircle className="h-12 w-12 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                  <h3 className="text-music-text font-medium text-sm truncate mb-1">
                    {simPlaylist.name}
                  </h3>
                  <p className="text-music-text-muted text-xs truncate">
                    {simPlaylist.profiles?.artist_name || simPlaylist.profiles?.username || 'Unknown'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <MobileBottomNav />
    </div>
  );
};

export default PlaylistDetail;
