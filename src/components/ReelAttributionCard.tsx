import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Video } from 'lucide-react';

interface Row { reel_id: string; plays: number; title: string | null; thumbnail_url: string | null; }

export default function ReelAttributionCard() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      // Get my songs
      const { data: mySongs } = await supabase.from('songs').select('id').eq('user_id', user.id);
      const songIds = (mySongs || []).map((s: any) => s.id);
      if (!songIds.length) { setRows([]); return; }

      const { data: plays } = await (supabase as any)
        .from('plays')
        .select('reel_id')
        .in('song_id', songIds)
        .not('reel_id', 'is', null)
        .limit(5000);

      const counts = new Map<string, number>();
      for (const p of (plays || [])) counts.set(p.reel_id, (counts.get(p.reel_id) || 0) + 1);
      const reelIds = Array.from(counts.keys());
      if (!reelIds.length) { setRows([]); return; }

      const { data: vids } = await (supabase as any)
        .from('video_posts')
        .select('id, title, caption, thumbnail_url')
        .in('id', reelIds);

      const vmap = new Map((vids || []).map((v: any) => [v.id, v]));
      const out: Row[] = reelIds.map((id) => {
        const v: any = vmap.get(id) || {};
        return { reel_id: id, plays: counts.get(id) || 0, title: v.title || v.caption || 'Reel', thumbnail_url: v.thumbnail_url || null };
      }).sort((a, b) => b.plays - a.plays).slice(0, 10);
      setRows(out);
    })();
  }, [user]);

  return (
    <Card className="bg-card border">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2"><Video className="h-4 w-4 text-primary" /> Plays driven by Reels</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-center py-8 text-muted-foreground text-sm">No reel-attributed plays yet. Tag a song in your reel to see attribution.</p>
        ) : (
          <div className="space-y-2">
            {rows.map((r) => (
              <div key={r.reel_id} className="flex items-center gap-3 p-2 bg-background rounded-lg">
                <div className="w-12 h-12 rounded bg-muted overflow-hidden flex-shrink-0">
                  {r.thumbnail_url && <img src={r.thumbnail_url} className="w-full h-full object-cover" />}
                </div>
                <p className="flex-1 text-sm truncate">{r.title}</p>
                <p className="text-sm font-bold text-primary">{r.plays} plays</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
