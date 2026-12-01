import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import MobileBottomNav from '@/components/MobileBottomNav';
import { ArrowLeft, Bookmark, Play, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function WatchLater() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    load();
  }, [user]);

  const load = async () => {
    setLoading(true);
    const { data: bm } = await (supabase as any)
      .from('video_bookmarks')
      .select('id, video_id, created_at')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false });
    const ids = (bm || []).map((b: any) => b.video_id);
    if (!ids.length) { setItems([]); setLoading(false); return; }
    const { data: vids } = await (supabase as any)
      .from('video_posts')
      .select('id, video_url, thumbnail_url, title, caption, duration, is_libtube, user_id, view_count, created_at')
      .in('id', ids);
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    // Exclude expired reels (non-libtube reels older than 24h)
    const activeVids = (vids || []).filter((v: any) => v.is_libtube || new Date(v.created_at).getTime() >= cutoff);
    const map = new Map(activeVids.map((v: any) => [v.id, v]));
    setItems((bm || []).map((b: any) => ({ bookmark_id: b.id, ...((map.get(b.video_id) as any) || {}) })).filter((x: any) => x.id));
    setLoading(false);
  };

  const remove = async (bookmarkId: string) => {
    await (supabase as any).from('video_bookmarks').delete().eq('id', bookmarkId);
    toast.success('Removed');
    load();
  };

  return (
    <div className="min-h-screen bg-background pb-40 text-foreground">
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border/20 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-card border border-border/30 flex items-center justify-center">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Bookmark className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-bold flex-1">Watch Later</h1>
      </div>
      <div className="p-3 space-y-3">
        {loading ? (
          <p className="text-center text-muted-foreground py-10">Loading…</p>
        ) : items.length === 0 ? (
          <div className="text-center py-20">
            <Bookmark className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">Nothing saved yet.</p>
            <Button className="mt-4" onClick={() => navigate('/libtube')}>Browse Lib-Tube</Button>
          </div>
        ) : items.map((v) => (
          <div key={v.bookmark_id} className="flex gap-3 bg-card rounded-xl p-2 border border-border/30">
            <button onClick={() => navigate(v.is_libtube ? `/libtube/${v.id}` : `/feed?reel=${v.id}`)} className="relative w-32 aspect-video rounded-lg overflow-hidden bg-black flex-shrink-0">
              {v.thumbnail_url ? <img src={v.thumbnail_url} className="w-full h-full object-cover" /> : <Play className="h-8 w-8 text-white m-auto" />}
            </button>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm line-clamp-2">{v.title || v.caption || 'Untitled'}</p>
              <p className="text-xs text-muted-foreground mt-1">{v.is_libtube ? 'Lib-Tube' : 'Reel'} · {v.view_count || 0} views</p>
            </div>
            <button onClick={() => remove(v.bookmark_id)} className="w-8 h-8 rounded-full hover:bg-destructive/10 flex items-center justify-center text-destructive flex-shrink-0">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <MobileBottomNav />
    </div>
  );
}
