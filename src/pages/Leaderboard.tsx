import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import MobileBottomNav from '@/components/MobileBottomNav';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Trophy, Play, Sparkles } from 'lucide-react';

const badge = (i: number) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;

export default function Leaderboard() {
  const navigate = useNavigate();
  const [range, setRange] = useState<'day' | 'week'>('week');
  const [songs, setSongs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const since = new Date(Date.now() - (range === 'day' ? 1 : 7) * 24 * 3600 * 1000).toISOString();
      const { data } = await supabase.from('songs').select('id, title, artist, cover_url, play_count, created_at').gte('created_at', since).order('play_count', { ascending: false }).limit(10);
      setSongs(data || []);
      setLoading(false);
    })();
  }, [range]);

  const Thumb = ({ it }: { it: any }) => {
    const thumb = it.cover_url || it.thumbnail_url;
    if (thumb) {
      return <img src={thumb} className="w-12 h-12 rounded-lg object-cover bg-muted" alt="" />;
    }
    return <div className="w-12 h-12 rounded-lg bg-muted" />;
  };

  const Section = ({ title, icon: Icon, items, onClick }: any) => (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-2 px-1">
        <Icon className="h-4 w-4 text-primary" />
        <h2 className="font-bold text-sm text-foreground uppercase tracking-wide">{title}</h2>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground px-1">Nothing yet in this window.</p>
      ) : (
        <div className="space-y-2">
          {items.map((it: any, i: number) => (
            <button key={it.id} onClick={() => onClick(it)} className="w-full flex items-center gap-3 bg-card border border-border/30 rounded-xl p-2 text-left active:scale-[0.99]">
              <div className="text-lg w-8 text-center">{badge(i)}</div>
              <Thumb it={it} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{it.title || it.caption || 'Untitled'}</p>
                <p className="text-xs text-muted-foreground">{it.artist || `${it.view_count || 0} views`}</p>
              </div>
              <Play className="h-4 w-4 text-primary" />
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-40 text-foreground">
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border/20 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-card border border-border/30 flex items-center justify-center"><ArrowLeft className="h-4 w-4" /></button>
        <Trophy className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-bold flex-1">Leaderboard</h1>
      </div>
      <div className="p-3">
        <Tabs value={range} onValueChange={(v) => setRange(v as any)} className="mb-4">
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="day">Today</TabsTrigger>
            <TabsTrigger value="week">This Week</TabsTrigger>
          </TabsList>
        </Tabs>
        {loading ? (
          <p className="text-center text-muted-foreground py-10">Loading…</p>
        ) : (
          <>
            <Section title="Top New Releases" icon={Sparkles} items={songs} onClick={(s: any) => navigate(`/song/${s.id}`)} />
          </>
        )}
      </div>
      <MobileBottomNav />
    </div>
  );
}
