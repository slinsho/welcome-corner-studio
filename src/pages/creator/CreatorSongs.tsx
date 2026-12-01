import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Trash2, TrendingUp, Upload, Music } from 'lucide-react';
import UploadModal from '@/components/UploadModal';
import { toast } from 'sonner';

interface Song {
  id: string;
  title: string;
  artist: string;
  genre: string;
  cover_url: string;
  audio_url: string;
  play_count: number;
  created_at: string;
  album_id: string | null;
}

interface Album {
  id: string;
  title: string;
  cover_url: string | null;
  genre: string | null;
  play_count: number;
  song_count: number;
}

export default function CreatorSongs() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [songs, setSongs] = useState<Song[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    try {
      // Load all songs
      const { data: songsData, error: songsError } = await supabase
        .from('songs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (songsError) throw songsError;
      setSongs(songsData || []);

      // Load albums with song counts
      const { data: albumsData, error: albumsError } = await supabase
        .from('albums')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (albumsError) throw albumsError;
      
      // Calculate song count for each album
      const albumsWithCounts = (albumsData || []).map(album => {
        const songCount = (songsData || []).filter(song => song.album_id === album.id).length;
        return { ...album, song_count: songCount };
      });
      
      setAlbums(albumsWithCounts);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load songs and albums');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (songId: string) => {
    if (!confirm('Are you sure you want to delete this song?')) return;
    try {
      const { error } = await supabase.from('songs').delete().eq('id', songId);
      if (error) throw error;
      toast.success('Song deleted successfully');
      loadData();
    } catch (error) {
      console.error('Error deleting song:', error);
      toast.error('Failed to delete song');
    }
  };

  // Filter songs to only show standalone songs (no album_id)
  const standaloneSongs = songs.filter(song => !song.album_id);

  return (
    <div className="min-h-screen bg-music-bg pb-6">
      {/* Header */}
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-music-text mb-1">My Songs</h1>
            <p className="text-sm text-music-text-muted">Manage your music catalog</p>
          </div>
          <button 
            onClick={() => setShowUploadModal(true)} 
            className="p-3 rounded-full bg-gradient-primary shadow-primary hover:scale-105 transition-transform"
          >
            <Upload className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="px-4">
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-music-card border border-border rounded-2xl p-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 bg-music-card-hover rounded-xl"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-music-card-hover rounded mb-2 w-3/4"></div>
                    <div className="h-3 bg-music-card-hover rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : songs.length === 0 && albums.length === 0 ? (
        <div className="px-4">
          <Card className="bg-music-card border border-border rounded-2xl p-8 text-center">
            <Music className="w-16 h-16 text-music-text-muted mx-auto mb-4" />
            <p className="text-music-text-muted mb-4">You haven't uploaded any songs yet</p>
            <button 
              onClick={() => setShowUploadModal(true)}
              className="bg-gradient-primary text-white px-6 py-3 rounded-full font-medium hover:scale-105 transition-transform"
            >
              Upload Your First Song
            </button>
          </Card>
        </div>
      ) : (
        <div className="px-4 space-y-6">
          {/* Albums Section */}
          {albums.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-music-text mb-3">Albums</h2>
              <div className="space-y-3">
                {albums.map((album) => (
                  <div
                    key={album.id} 
                    className="bg-music-card border border-border rounded-2xl p-4 cursor-pointer hover:bg-music-card-hover transition-smooth"
                    onClick={() => navigate(`/album/${album.id}`)}
                  >
                    <div className="flex items-center gap-3">
                      {album.cover_url ? (
                        <img src={album.cover_url} alt={album.title} className="w-16 h-16 rounded-xl object-cover" />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-music-card-hover flex items-center justify-center">
                          <Music className="w-7 h-7 text-music-text-muted" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-music-text font-bold text-base truncate">{album.title}</h3>
                        <p className="text-music-text-muted text-xs">Album • {album.song_count} {album.song_count === 1 ? 'song' : 'songs'}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-music-text-muted">
                          <span className="flex items-center gap-1">
                            <TrendingUp className="w-3 h-3" />
                            {album.play_count} plays
                          </span>
                          {album.genre && <span>• {album.genre}</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Standalone Songs Section */}
          {standaloneSongs.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-music-text mb-3">Individual Songs</h2>
              <div className="space-y-3">
                {standaloneSongs.map((song) => (
                  <div key={song.id} className="bg-music-card border border-border rounded-2xl p-4">
                    <div className="flex items-center gap-3">
                      <img src={song.cover_url} alt={song.title} className="w-16 h-16 rounded-xl object-cover" />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-music-text font-bold text-base truncate">{song.title}</h3>
                        <p className="text-music-text-muted text-xs truncate">{song.artist}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-music-text-muted">
                          <span className="flex items-center gap-1">
                            <TrendingUp className="w-3 h-3" />
                            {song.play_count} plays
                          </span>
                          <span>• {song.genre}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => navigate(`/song/${song.id}`)}
                          className="p-2 rounded-full bg-primary/10 hover:bg-primary/20 transition-smooth"
                        >
                          <Play className="w-4 h-4 text-primary" />
                        </button>
                        <button 
                          onClick={() => handleDelete(song.id)}
                          className="p-2 rounded-full bg-destructive/10 hover:bg-destructive/20 transition-smooth"
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <UploadModal isOpen={showUploadModal} onClose={() => setShowUploadModal(false)} />
    </div>
  );
}
