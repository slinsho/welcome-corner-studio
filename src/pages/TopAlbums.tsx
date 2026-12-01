import { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { supabase } from '@/integrations/supabase/client';
import { Disc3, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Album {
  id: string;
  title: string;
  cover_url?: string;
  play_count: number;
  genre?: string;
  profiles?: {
    artist_name?: string;
    full_name?: string;
  };
}

const genres = [
  'All', 'Hip Hop', 'Pop', 'Rock', 'Jazz', 'Classical', 'Electronic', 'R&B', 'Country',
  'Folk', 'Reggae', 'Blues', 'Gospel', 'Afrobeat', 'Afro Fusion', 'Dancehall', 'Alternative'
];

const TopAlbums = () => {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadAlbums();
  }, [selectedGenre]);

  const loadAlbums = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('albums')
        .select(`
          id, 
          title, 
          cover_url, 
          play_count, 
          genre,
          profiles:user_id (
            artist_name,
            full_name
          )
        `)
        .order('play_count', { ascending: false })
        .limit(100);

      if (selectedGenre !== 'All') {
        query = query.ilike('genre', selectedGenre);
      }

      const { data, error } = await query;
      if (error) throw error;
      setAlbums(data || []);
    } catch (error) {
      console.error('Error loading albums:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPlays = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const getArtistName = (album: Album) => {
    return album.profiles?.artist_name || album.profiles?.full_name || 'Unknown Artist';
  };

  return (
    <div className="min-h-screen bg-music-bg pb-40">
      <Navigation />

      {/* Header */}
      <div className="sticky top-0 bg-gradient-to-b from-music-bg via-music-bg to-music-bg/95 backdrop-blur-lg border-b border-border/30 z-10 shadow-lg">
        <div className="px-4 pt-6 pb-4">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-primary rounded-xl flex items-center justify-center shadow-primary">
                <Disc3 className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-music-text">Top Albums</h1>
                <p className="text-xs text-music-text-muted">{albums.length} albums</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Genre Filter */}
        <div className="px-4 pb-4">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide -mx-1 px-1">
            {['All', 'Afrobeat', 'Hip Hop', 'R&B', 'Pop', 'Gospel'].map((genre) => (
              <button
                key={genre}
                onClick={() => setSelectedGenre(genre)}
                className={`whitespace-nowrap rounded-2xl px-4 py-2 text-sm font-semibold transition-all duration-300 active:scale-95 ${
                  selectedGenre === genre
                    ? 'bg-gradient-primary text-white shadow-primary'
                    : 'bg-music-card/60 backdrop-blur-sm text-music-text-muted border border-border/40 hover:bg-music-card-hover'
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Albums Grid */}
      <div className="pt-2">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 px-4">
            {[...Array(8)].map((_, index) => (
              <div key={index} className="bg-music-card/40 backdrop-blur-sm border border-border/30 rounded-3xl p-3 animate-pulse">
                <div className="aspect-square bg-gradient-to-br from-music-card-hover to-music-card rounded-2xl mb-3 shadow-lg"></div>
                <div className="h-4 bg-music-card-hover rounded-xl mb-2"></div>
                <div className="h-3 bg-music-card-hover rounded-xl w-3/4"></div>
              </div>
            ))}
          </div>
        ) : albums.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="bg-gradient-to-br from-music-card to-music-card/50 backdrop-blur-sm rounded-3xl w-28 h-28 flex items-center justify-center mx-auto mb-6 border border-border/30 shadow-xl">
              <Disc3 className="h-14 w-14 text-music-text-muted" />
            </div>
            <h3 className="text-xl font-bold text-music-text mb-2">No albums found</h3>
            <p className="text-sm text-music-text-muted max-w-xs mx-auto">Try selecting a different genre</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 px-4">
            {albums.map((album) => (
              <div
                key={album.id}
                className="bg-music-card/40 backdrop-blur-sm border border-border/30 rounded-3xl p-3 active:scale-[0.98] transition-transform cursor-pointer group"
                onClick={() => navigate(`/album/${album.id}`)}
              >
                <div className="relative mb-3">
                  <img
                    src={album.cover_url || '/placeholder.svg'}
                    alt={album.title}
                    className="w-full aspect-square object-cover rounded-2xl shadow-lg"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-active:opacity-100 transition-opacity flex items-center justify-center rounded-2xl">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center shadow-primary">
                      <Play className="h-6 w-6 text-white ml-1" />
                    </div>
                  </div>
                </div>
                <h3 className="font-bold text-sm text-music-text truncate mb-1">
                  {album.title}
                </h3>
                <p className="text-xs text-music-text-muted truncate mb-1">
                  {getArtistName(album)}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-primary font-medium">{formatPlays(album.play_count)} plays</span>
                  {album.genre && (
                    <span className="text-[10px] text-music-text-muted bg-music-card-hover px-2 py-0.5 rounded-full">
                      {album.genre}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default TopAlbums;
