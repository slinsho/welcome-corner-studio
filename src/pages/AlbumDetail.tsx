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
import { Play, Clock, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Song {
  id: string;
  title: string;
  artist?: string;
  duration?: number;
  cover_url?: string;
  audio_url?: string;
  play_count: number;
  user_id?: string;
}

interface Album {
  id: string;
  title: string;
  description?: string;
  cover_url?: string;
  user_id: string;
  genre?: string;
  release_date?: string;
  play_count?: number;
  profiles?: {
    username?: string;
    artist_name?: string;
  };
}

const AlbumDetail = () => {
  const { albumId } = useParams<{ albumId: string }>();
  const { user } = useAuth();
  const { playSong } = useAudio();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [album, setAlbum] = useState<Album | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAlbum();
  }, [albumId]);

  const loadAlbum = async () => {
    if (!albumId) return;

    try {
      // Load album details
      const { data: albumData, error: albumError } = await supabase
        .from('albums')
        .select(`
          *,
          profiles(username, artist_name)
        `)
        .eq('id', albumId)
        .single();

      if (albumError) throw albumError;
      setAlbum(albumData);

      // Load album songs
      const { data: songsData, error: songsError } = await supabase
        .from('songs')
        .select('*')
        .eq('album_id', albumId)
        .order('created_at');

      if (songsError) throw songsError;
      setSongs(songsData || []);
    } catch (error) {
      console.error('Error loading album:', error);
      toast({
        title: "Error",
        description: "Failed to load album.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSong = async (songId: string) => {
    if (!user || album?.user_id !== user.id) return;

    if (!confirm('Are you sure you want to delete this song?')) return;

    try {
      const { error } = await supabase
        .from('songs')
        .delete()
        .eq('id', songId);

      if (error) throw error;

      setSongs(prev => prev.filter(s => s.id !== songId));
      toast({
        title: "Success",
        description: "Song deleted from album."
      });
    } catch (error) {
      console.error('Error deleting song:', error);
      toast({
        title: "Error",
        description: "Failed to delete song.",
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

  const formatPlays = (count?: number) => {
    const value = count || 0;
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
    return value.toLocaleString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-music-bg">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-music-text-muted">Loading album...</p>
        </div>
        <MobileBottomNav />
      </div>
    );
  }

  if (!album) {
    return (
      <div className="min-h-screen bg-music-bg">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-music-text-muted">Album not found</p>
        </div>
        <MobileBottomNav />
      </div>
    );
  }

  const isOwner = user?.id === album.user_id;

  return (
    <div className="min-h-screen bg-music-bg pb-40">
      <Navigation />
      
      {/* Album Hero - Full Width */}
      <div className="relative h-[50vh] min-h-[350px] w-full">
        <img 
          src={album.cover_url || '/placeholder.svg'}
          alt={album.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-music-bg via-music-bg/60 to-transparent" />
      </div>

      {/* Album Info - Overlay on bottom of image */}
      <div className="px-4 -mt-32 relative z-10">
        <div className="mb-4">
          <h1 className="text-3xl font-bold text-music-text mb-2 drop-shadow-lg">
            {album.title}
          </h1>
          {album.genre && (
            <span className="inline-block px-3 py-1 bg-primary/20 text-primary rounded-full text-xs mb-2">
              {album.genre}
            </span>
          )}
          {album.description && (
            <p className="text-sm text-music-text-muted mb-2">{album.description}</p>
          )}
          <p className="text-sm text-music-text-muted mb-3">
            {songs.length} {songs.length === 1 ? 'song' : 'songs'} · {formatPlays(album.play_count)} plays
          </p>
          {!isOwner && (
            <SupportArtistButton
              artistId={album.user_id}
              artistName={album.profiles?.artist_name || album.profiles?.username || 'Artist'}
              albumId={album.id}
            />
          )}
        </div>

        {/* Songs List */}
        <div className="space-y-2">
          {songs.length === 0 ? (
            <div className="bg-music-card rounded-2xl p-8 text-center border border-border">
              <p className="text-music-text-muted">No songs in this album yet</p>
            </div>
          ) : (
            songs.map((song, index) => (
              <div
                key={song.id}
                className="bg-music-card rounded-xl hover:bg-music-card-hover transition-smooth border border-border"
              >
                <div className="p-3 flex items-center gap-3">
                  {/* Position */}
                  <span className="text-music-text-muted w-5 text-center text-sm">
                    {index + 1}
                  </span>

                  {/* Play Button */}
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => playSong({ ...song, user_id: album.user_id }, songs)}
                    className="flex-shrink-0 h-9 w-9"
                  >
                    <Play className="h-4 w-4 text-primary" />
                  </Button>

                  {/* Song Info */}
                  <div 
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => navigate(`/song/${song.id}`)}
                  >
                    <p className="text-music-text font-medium truncate text-sm">
                      {song.title}
                    </p>
                    <p className="text-music-text-muted text-xs truncate">
                      {song.artist || 'Unknown artist'} · {formatPlays(song.play_count)} plays
                    </p>
                  </div>

                  {/* Duration */}
                  <div className="flex items-center gap-1 text-music-text-muted text-xs">
                    <Clock className="h-3 w-3" />
                    <span>{formatDuration(song.duration)}</span>
                  </div>

                  {/* Delete Button (owner only) */}
                  {isOwner && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDeleteSong(song.id)}
                      className="flex-shrink-0 h-8 w-8 text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <MobileBottomNav />
    </div>
  );
};

export default AlbumDetail;
