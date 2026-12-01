import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { supabase } from '@/integrations/supabase/client';
import { Sparkles, Play, Clock, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Song {
  id: string;
  title: string;
  artist?: string;
  cover_url?: string;
  play_count: number;
  duration?: number;
  created_at: string;
}

const NewReleases = () => {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const { data, error } = await (supabase as any)
          .from('songs')
          .select('id, title, artist, cover_url, play_count, duration, created_at')
          .is('album_id', null)
          .eq('is_published', true)
          .gte('created_at', thirtyDaysAgo)
          .order('created_at', { ascending: false })
          .limit(200);
        if (error) throw error;
        setSongs((data as any) || []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const fmt = (s?: number) => {
    if (!s) return '0:00';
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
  };

  const fmtPlays = (n: number) => n >= 1_000_000 ? `${(n/1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n/1000).toFixed(1)}K` : `${n}`;

  return (
    <div className="min-h-screen bg-music-bg pb-40 lg:pb-0">
      <Navigation />
      <div className="px-4 md:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-gradient-primary rounded-lg flex items-center justify-center">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-music-text">New Releases</h1>
            <p className="text-sm text-music-text-muted">Fresh songs uploaded in the last 30 days</p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="bg-music-card border-border p-3 animate-pulse h-20" />
            ))}
          </div>
        ) : songs.length === 0 ? (
          <div className="text-center py-20 text-music-text-muted">No new releases in the last 30 days.</div>
        ) : (
          <div className="space-y-2">
            {songs.map((song, index) => (
              <Card
                key={song.id}
                className="bg-music-card border-border hover:bg-music-card-hover transition-smooth cursor-pointer group"
                onClick={() => navigate(`/song/${song.id}`)}
              >
                <div className="p-3 flex items-center gap-3">
                  <div className="w-8 text-center font-bold text-music-text-muted">{index + 1}</div>
                  <div className="relative">
                    <img src={song.cover_url || '/placeholder.svg'} alt={song.title} className="w-14 h-14 rounded-lg object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-smooth flex items-center justify-center rounded-lg">
                      <Play className="h-5 w-5 text-white" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm text-music-text truncate">{song.title}</h3>
                    <p className="text-xs text-music-text-muted truncate">{song.artist || 'Unknown Artist'}</p>
                    <p className="text-[10px] text-primary mt-0.5">New · {new Date(song.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="hidden sm:flex items-center gap-4 text-xs text-music-text-muted">
                    <div className="flex items-center gap-1"><Clock className="h-3 w-3" />{fmt(song.duration)}</div>
                    <div className="flex items-center gap-1"><TrendingUp className="h-3 w-3" />{fmtPlays(song.play_count)}</div>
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

export default NewReleases;
