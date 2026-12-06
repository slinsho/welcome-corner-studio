import { useState, useEffect, useMemo } from 'react';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { supabase } from '@/integrations/supabase/client';
import { Music, Play, Pause, Sparkles, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAudio } from '@/contexts/AudioContext';
import { Badge } from '@/components/ui/badge';

interface Song {
  id: string;
  title: string;
  artist?: string;
  cover_url?: string;
  audio_url?: string;
  play_count: number;
  duration?: number;
}

const Browse = () => {
  const [selectedGenre, setSelectedGenre] = useState<string>(() => {
    const genre = new URLSearchParams(window.location.search).get('genre');
    return genre?.toLowerCase() || 'all';
  });
  const [songs, setSongs] = useState<Song[]>([]);
  const [promotedSongIds, setPromotedSongIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const { currentSong, isPlaying, playSong, togglePlay } = useAudio();

  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return songs;
    return songs.filter(s =>
      s.title.toLowerCase().includes(q) ||
      (s.artist || '').toLowerCase().includes(q)
    );
  }, [songs, searchQuery]);

  const genres = [
    { id: 'all', name: 'All' },
    { id: 'hipco', name: 'Hipco' },
    { id: 'gbema', name: 'Gbema' },
    { id: 'afrobeats', name: 'Afrobeats' },
    { id: 'gospel', name: 'Gospel' },
    { id: 'r&b', name: 'R&B' },
    { id: 'trapco', name: 'Trapco' },
    { id: 'reggae', name: 'Reggae' },
    { id: 'dancehall', name: 'Dancehall' },
    { id: 'hip-hop', name: 'Hip-Hop' },
    { id: 'drill', name: 'Drill' },
    { id: 'amapiano', name: 'Amapiano' },
    { id: 'soul', name: 'Soul' },
  ];

  useEffect(() => {
    loadSongs();
    loadPromotions();
  }, [selectedGenre]);

  const loadPromotions = async () => {
    const { data: promotions } = await supabase
      .from('promotions').select('content_id').eq('content_type', 'song').eq('status', 'active').gt('end_date', new Date().toISOString());
    setPromotedSongIds(new Set(promotions?.map(p => p.content_id) || []));
  };

  const loadSongs = async () => {
    try {
      setLoading(true);
      let query = supabase.from('songs').select('id, title, artist, cover_url, audio_url, play_count, duration, user_id').order('created_at', { ascending: false });
      if (selectedGenre !== 'all') query = query.ilike('genre', `%${selectedGenre}%`);
      const { data, error } = await query.limit(50);
      if (error) throw error;
      setSongs(data || []);
    } catch (error) {
      console.error('Error loading songs:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPlays = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const handlePlayClick = (e: React.MouseEvent, song: Song) => {
    e.stopPropagation();
    if (currentSong?.id === song.id) {
      togglePlay();
    } else if (song.audio_url) {
      playSong({ id: song.id, title: song.title, artist: song.artist, cover_url: song.cover_url, audio_url: song.audio_url }, songs.map(s => ({ id: s.id, title: s.title, artist: s.artist, cover_url: s.cover_url, audio_url: s.audio_url })));
    }
  };

  return (
    <div className="min-h-screen bg-background pb-40">
      <Navigation />
      
      {/* Header */}
      <div className="px-4 pt-4 pb-2">
        <h1 className="text-xl font-bold text-foreground tracking-tight">Browse</h1>
        <p className="text-xs text-muted-foreground">{filteredSongs.length} of {songs.length} songs</p>
      </div>

      {/* Search */}
      <div className="px-4 pb-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search songs or artists..."
            className="w-full bg-card border border-border/40 rounded-full pl-10 pr-9 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Genre Filter */}
      <div className="px-4 pb-3">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {genres.map((genre) => {
            const isActive = selectedGenre === genre.id;
            return (
              <button
                key={genre.id}
                onClick={() => setSelectedGenre(genre.id)}
                className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-smooth touch-feedback border ${
                  isActive
                    ? 'bg-primary text-primary-foreground border-primary shadow-primary'
                    : 'bg-secondary text-secondary-foreground border-border/30'
                }`}
              >
                {genre.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Songs Grid - 2 columns */}
      <div className="px-4">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-square bg-muted rounded-xl mb-2" />
                <div className="h-3.5 bg-muted rounded w-3/4 mb-1" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : filteredSongs.length === 0 ? (
          <div className="text-center py-20 px-4">
            <Music className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-bold text-foreground mb-1">No songs found</h3>
            <p className="text-sm text-muted-foreground">{searchQuery ? 'Try a different search' : 'Try a different genre'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredSongs.map((song) => {
              const isCurrent = currentSong?.id === song.id;
              const isPromoted = promotedSongIds.has(song.id);
              return (
                <div
                  key={song.id}
                  className="cursor-pointer touch-feedback group"
                  onClick={() => navigate(`/song/${song.id}`)}
                >
                  <div className="relative mb-1.5 overflow-hidden rounded-xl">
                    <img src={song.cover_url || '/placeholder.svg'} alt={song.title} className="w-full aspect-square object-cover" />
                    <div className="absolute inset-0 bg-background/60 opacity-0 group-hover:opacity-100 transition-smooth flex items-center justify-center rounded-xl">
                      <button
                        onClick={(e) => handlePlayClick(e, song)}
                        className="h-10 w-10 rounded-full bg-primary flex items-center justify-center"
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="h-4 w-4 text-primary-foreground" />
                        ) : (
                          <Play className="h-4 w-4 text-primary-foreground ml-0.5" />
                        )}
                      </button>
                    </div>
                    {isPromoted && (
                      <Badge className="absolute top-2 left-2 bg-primary/90 text-primary-foreground text-[9px] px-1.5 py-0 border-0">
                        <Sparkles className="h-2.5 w-2.5 mr-0.5" /> Featured
                      </Badge>
                    )}
                  </div>
                  <h3 className={`font-semibold text-xs truncate ${isCurrent ? 'text-primary' : 'text-foreground'}`}>{song.title}</h3>
                  <p className="text-[10px] text-muted-foreground truncate">{song.artist || 'Unknown'} · {formatPlays(song.play_count)} plays</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default Browse;
