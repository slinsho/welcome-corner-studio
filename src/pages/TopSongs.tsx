import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { supabase } from '@/integrations/supabase/client';
import { TrendingUp, Play, Clock, Music2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Song {
  id: string;
  title: string;
  artist?: string;
  cover_url?: string;
  play_count: number;
  duration?: number;
  genre?: string;
}

const genres = [
  'All', 'Hip Hop', 'Pop', 'Rock', 'Jazz', 'Classical', 'Electronic', 'R&B', 'Country',
  'Folk', 'Reggae', 'Blues', 'Gospel', 'Afrobeat', 'Afro Fusion', 'Dancehall', 'Alternative'
];

const TopSongs = () => {
  const [songs, setSongs] = useState<Song[]>([]);
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadSongs();
  }, [selectedGenre]);

  const loadSongs = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('songs')
        .select('id, title, artist, cover_url, play_count, duration, genre, user_id')
        .is('album_id', null)
        .order('play_count', { ascending: false })
        .limit(100);

      if (selectedGenre !== 'All') {
        query = query.ilike('genre', selectedGenre);
      }

      const { data, error } = await query;
      if (error) throw error;
      setSongs(data || []);
    } catch (error) {
      console.error('Error loading songs:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return "0:00";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatPlays = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M plays`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K plays`;
    return `${count} plays`;
  };

  return (
    <div className="min-h-screen bg-music-bg pb-40 lg:pb-0">
      <Navigation />

      <div className="px-4 md:px-6 lg:px-8 py-6 md:py-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-primary rounded-lg flex items-center justify-center">
                <Music2 className="h-5 w-5 md:h-6 md:w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-music-text">
                  Top Songs
                </h1>
                <p className="text-sm md:text-base text-music-text-muted">
                  Most played songs on the platform
                </p>
              </div>
            </div>

            {/* Genre Filter */}
            <Select value={selectedGenre} onValueChange={setSelectedGenre}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Genres" />
              </SelectTrigger>
              <SelectContent>
                {genres.map((genre) => (
                  <SelectItem key={genre} value={genre}>
                    {genre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Songs List */}
        {loading ? (
          <div className="space-y-2 md:space-y-3">
            {[...Array(10)].map((_, index) => (
              <Card key={index} className="bg-music-card border-border p-3 md:p-4 animate-pulse">
                <div className="flex items-center gap-3 md:gap-4">
                  <div className="w-8 h-8 md:w-10 md:h-10 bg-music-card-hover rounded"></div>
                  <div className="w-12 h-12 md:w-16 md:h-16 bg-music-card-hover rounded-lg"></div>
                  <div className="flex-1">
                    <div className="h-4 md:h-5 bg-music-card-hover rounded mb-2 w-3/4"></div>
                    <div className="h-3 bg-music-card-hover rounded w-1/2"></div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-2 md:space-y-3">
            {songs.map((song, index) => (
              <Card
                key={song.id}
                className="bg-music-card border-border hover:bg-music-card-hover transition-smooth cursor-pointer group"
                onClick={() => navigate(`/song/${song.id}`)}
              >
                <div className="p-3 md:p-4 flex items-center gap-3 md:gap-4">
                  {/* Rank */}
                  <div className={`w-8 h-8 md:w-10 md:h-10 flex items-center justify-center font-bold text-base md:text-lg ${
                    index === 0 ? 'text-yellow-400' :
                    index === 1 ? 'text-gray-300' :
                    index === 2 ? 'text-orange-400' :
                    'text-music-text-muted'
                  }`}>
                    {index + 1}
                  </div>

                  {/* Cover */}
                  <div className="relative">
                    <img
                      src={song.cover_url || '/placeholder.svg'}
                      alt={song.title}
                      className="w-12 h-12 md:w-16 md:h-16 rounded-lg object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-smooth flex items-center justify-center rounded-lg">
                      <Play className="h-5 w-5 md:h-6 md:w-6 text-white" />
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm md:text-base text-music-text truncate">
                      {song.title}
                    </h3>
                    <p className="text-xs md:text-sm text-music-text-muted truncate">
                      {song.artist || 'Unknown Artist'}
                    </p>
                  </div>

                  {/* Stats */}
                  <div className="hidden sm:flex items-center gap-4 md:gap-6 text-xs md:text-sm text-music-text-muted">
                    <div className="flex items-center gap-1 md:gap-2">
                      <Clock className="h-3 w-3 md:h-4 md:w-4" />
                      <span>{formatDuration(song.duration)}</span>
                    </div>
                    <div className="flex items-center gap-1 md:gap-2">
                      <TrendingUp className="h-3 w-3 md:h-4 md:w-4" />
                      <span>{formatPlays(song.play_count)}</span>
                    </div>
                  </div>

                  {/* Mobile Stats */}
                  <div className="sm:hidden text-xs text-music-text-muted">
                    <div>{formatPlays(song.play_count)}</div>
                  </div>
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

export default TopSongs;
