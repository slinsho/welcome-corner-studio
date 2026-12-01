import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { supabase } from '@/integrations/supabase/client';
import { User, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Artist {
  id: string;
  artist_name?: string;
  full_name?: string;
  avatar_url?: string;
  total_plays: number;
  bio?: string;
}

const TopArtists = () => {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadArtists();
  }, []);

  const loadArtists = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('id, artist_name, full_name, avatar_url, total_plays, bio')
        .order('total_plays', { ascending: false })
        .limit(100);

      if (error) throw error;
      setArtists(data || []);
    } catch (error) {
      console.error('Error loading artists:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPlays = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M plays`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K plays`;
    return `${count} plays`;
  };

  return (
    <div className="min-h-screen bg-music-bg pb-40 lg:pb-0">
      <Navigation />

      <div className="px-4 md:px-6 lg:px-8 py-6 md:py-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-primary rounded-lg flex items-center justify-center">
              <User className="h-5 w-5 md:h-6 md:w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-music-text">
                Top Artists
              </h1>
              <p className="text-sm md:text-base text-music-text-muted">
                Most popular artists on the platform
              </p>
            </div>
          </div>
        </div>

        {/* Artists Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {[...Array(24)].map((_, index) => (
              <Card key={index} className="bg-music-card border-border p-4 animate-pulse">
                <div className="w-full aspect-square bg-music-card-hover rounded-full mb-3"></div>
                <div className="h-4 bg-music-card-hover rounded mb-2"></div>
                <div className="h-3 bg-music-card-hover rounded w-3/4 mx-auto"></div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {artists.map((artist) => (
              <Card
                key={artist.id}
                className="bg-music-card border-border hover:bg-music-card-hover transition-smooth cursor-pointer group"
                onClick={() => navigate(`/profile/${artist.id}`)}
              >
                <div className="p-4 flex flex-col items-center text-center">
                  <div className="relative mb-3">
                    <img
                      src={artist.avatar_url || '/placeholder.svg'}
                      alt={artist.artist_name || artist.full_name || 'Artist'}
                      className="w-24 h-24 rounded-full object-cover border-2 border-border group-hover:border-primary transition-smooth"
                    />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-smooth rounded-full"></div>
                  </div>
                  <h3 className="font-semibold text-sm text-music-text truncate w-full mb-1">
                    {artist.artist_name || artist.full_name || 'Unknown Artist'}
                  </h3>
                  <div className="flex items-center gap-1 text-xs text-primary">
                    <TrendingUp className="h-3 w-3" />
                    <span>{formatPlays(artist.total_plays)}</span>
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

export default TopArtists;
