import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { Flame, ChevronRight, Play } from 'lucide-react';
import { useAudio } from '@/contexts/AudioContext';
import { optimizedImage } from '@/lib/imageOptimization';

interface ChartSong {
  id: string;
  title: string;
  artist: string | null;
  cover_url: string | null;
  audio_url: string | null;
  play_count: number;
  weekly_plays: number;
}

/**
 * "Made in Liberia This Week" — Top 10 most-played songs in last 7 days
 * by Liberia-based artists (profiles.hometown).
 */
export default function MadeInLiberiaChart() {
  const [songs, setSongs] = useState<ChartSong[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { playSong } = useAudio();

  useEffect(() => {
    const since = new Date();
    since.setDate(since.getDate() - 7);

    (async () => {
      // Pull last 7 days of plays, count per song, then join with songs + Liberian profiles.
      const { data: plays } = await supabase
        .from('plays')
        .select('song_id')
        .gte('played_at', since.toISOString())
        .limit(1000);

      if (!plays || plays.length === 0) {
        setLoading(false);
        return;
      }

      const counts = new Map<string, number>();
      plays.forEach((p: any) => counts.set(p.song_id, (counts.get(p.song_id) || 0) + 1));
      const topIds = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([id]) => id);

      const { data: songRows } = await supabase
        .from('songs')
        .select('id, title, artist, cover_url, audio_url, play_count, user_id')
        .in('id', topIds);

      const userIds = [...new Set((songRows || []).map((s: any) => s.user_id).filter(Boolean))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, hometown')
        .in('id', userIds);

      const liberianIds = new Set(
        (profiles || [])
          .filter((p: any) => (p.hometown || '').toLowerCase().includes('liberia') || !p.hometown)
          .map((p: any) => p.id)
      );

      const ranked = (songRows || [])
        .filter((s: any) => liberianIds.has(s.user_id))
        .map((s: any) => ({ ...s, weekly_plays: counts.get(s.id) || 0 }))
        .sort((a, b) => b.weekly_plays - a.weekly_plays)
        .slice(0, 10);

      setSongs(ranked);
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <section className="mt-5 px-3">
        <div className="bg-gradient-to-br from-primary/10 to-accent/5 rounded-2xl p-4 border border-primary/15">
          <div className="h-5 bg-muted rounded w-40 mb-3 animate-pulse" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 py-2 animate-pulse">
              <div className="w-5 h-3 bg-muted rounded" />
              <div className="w-11 h-11 bg-muted rounded-lg" />
              <div className="flex-1">
                <div className="h-3 bg-muted rounded w-2/3 mb-1.5" />
                <div className="h-2.5 bg-muted rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (songs.length === 0) return null;

  return (
    <section className="mt-5 px-3">
      <div className="bg-gradient-to-br from-primary/12 via-accent/5 to-transparent rounded-2xl border border-primary/20 overflow-hidden">
        <div
          onClick={() => navigate('/charts/songs')}
          className="flex items-center justify-between px-4 pt-4 pb-2 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-primary" />
            <div>
              <h2 className="text-sm font-bold text-foreground">Made in Liberia 🇱🇷</h2>
              <p className="text-[10px] text-muted-foreground">Hottest tracks this week</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-primary" />
        </div>

        <div className="divide-y divide-border/10">
          {songs.map((s, i) => (
            <div
              key={s.id}
              onClick={() => navigate(`/song/${s.id}`)}
              className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-muted/30 active:bg-muted/50 transition-colors"
            >
              <span
                className={`w-5 text-center font-display font-bold text-sm tabular-nums ${
                  i < 3 ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                {i + 1}
              </span>
              <img
                src={optimizedImage(s.cover_url, 96)}
                alt={s.title}
                width={44}
                height={44}
                loading="lazy"
                decoding="async"
                className="w-11 h-11 rounded-lg object-cover shadow-card"
              />
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-foreground truncate">{s.title}</h4>
                <p className="text-[11px] text-muted-foreground truncate">
                  {s.artist || 'Unknown'} · {s.weekly_plays} plays this week
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (s.audio_url) {
                    playSong({
                      id: s.id,
                      title: s.title,
                      artist: s.artist || undefined,
                      cover_url: s.cover_url || undefined,
                      audio_url: s.audio_url,
                    });
                  }
                }}
                className="h-9 w-9 rounded-full flex items-center justify-center bg-primary/15 hover:bg-primary/25 transition-colors"
                aria-label={`Play ${s.title}`}
              >
                <Play className="w-3.5 h-3.5 text-primary ml-0.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
