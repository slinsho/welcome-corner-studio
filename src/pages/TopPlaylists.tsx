import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { supabase } from '@/integrations/supabase/client';
import { ListMusic } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Playlist {
  id: string;
  name: string;
  description?: string;
  cover_url?: string;
  user_id: string;
  song_count?: number;
}

const TopPlaylists = () => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadPlaylists();
  }, []);

  const loadPlaylists = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('playlists')
        .select('id, name, description, cover_url, user_id')
        .eq('is_public', true)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      if (data) {
        const playlistsWithCounts = await Promise.all(
          data.map(async (playlist) => {
            const { count } = await supabase
              .from('playlist_songs')
              .select('*', { count: 'exact', head: true })
              .eq('playlist_id', playlist.id);
            return { ...playlist, song_count: count || 0 };
          })
        );
        setPlaylists(playlistsWithCounts);
      }
    } catch (error) {
      console.error('Error loading playlists:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-music-bg pb-40 lg:pb-0">
      <Navigation />

      <div className="px-4 md:px-6 lg:px-8 py-6 md:py-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-primary rounded-lg flex items-center justify-center">
              <ListMusic className="h-5 w-5 md:h-6 md:w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-music-text">
                Top Playlists
              </h1>
              <p className="text-sm md:text-base text-music-text-muted">
                Curated collections from the community
              </p>
            </div>
          </div>
        </div>

        {/* Playlists Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {[...Array(24)].map((_, index) => (
              <Card key={index} className="bg-music-card border-border p-3 animate-pulse">
                <div className="aspect-square bg-music-card-hover rounded-lg mb-3"></div>
                <div className="h-4 bg-music-card-hover rounded mb-2"></div>
                <div className="h-3 bg-music-card-hover rounded w-3/4"></div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {playlists.map((playlist) => (
              <Card
                key={playlist.id}
                className="bg-music-card border-border hover:bg-music-card-hover transition-smooth cursor-pointer group"
                onClick={() => navigate(`/playlist/${playlist.id}`)}
              >
                <div className="relative">
                  <img
                    src={playlist.cover_url || '/placeholder.svg'}
                    alt={playlist.name}
                    className="w-full aspect-square object-cover rounded-t-lg"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-smooth flex items-center justify-center rounded-t-lg">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                      <ListMusic className="h-6 w-6 text-white" />
                    </div>
                  </div>
                </div>
                <div className="p-3">
                  <h3 className="font-semibold text-sm text-music-text truncate mb-1">
                    {playlist.name}
                  </h3>
                  <p className="text-xs text-music-text-muted">
                    {playlist.song_count} songs
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default TopPlaylists;
