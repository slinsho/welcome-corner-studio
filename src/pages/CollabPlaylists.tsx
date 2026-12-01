import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { Users2, Music, ArrowLeft } from 'lucide-react';

interface Playlist {
  id: string;
  name: string;
  cover_url: string | null;
  user_id: string;
  is_collaborative?: boolean;
}

export default function CollabPlaylists() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    (async () => {
      setLoading(true);
      const [ownedRes, collabRes] = await Promise.all([
        (supabase as any).from('playlists').select('id, name, cover_url, user_id, is_collaborative').eq('user_id', user.id).eq('is_collaborative', true),
        (supabase as any).from('playlist_collaborators').select('playlist_id').eq('user_id', user.id),
      ]);
      const collabIds = (collabRes.data || []).map((c: any) => c.playlist_id);
      let collabPlaylists: Playlist[] = [];
      if (collabIds.length > 0) {
        const { data } = await (supabase as any).from('playlists').select('id, name, cover_url, user_id, is_collaborative').in('id', collabIds);
        collabPlaylists = data || [];
      }
      const merged = [...(ownedRes.data || []), ...collabPlaylists];
      const unique = Array.from(new Map(merged.map((p: Playlist) => [p.id, p])).values());
      setPlaylists(unique);
      setLoading(false);
    })();
  }, [user]);

  return (
    <div className="min-h-screen bg-background pb-40 text-foreground">
      <Navigation />
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border/20 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-card border border-border/30 flex items-center justify-center">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Users2 className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-bold flex-1">Collaborative Playlists</h1>
      </div>

      <div className="p-4">
        {!user ? (
          <p className="text-center text-muted-foreground py-10">Log in to see your collaborative playlists.</p>
        ) : loading ? (
          <p className="text-center text-muted-foreground py-10">Loading…</p>
        ) : playlists.length === 0 ? (
          <div className="text-center py-16">
            <Music className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
            <p className="font-semibold mb-1">No collaborative playlists yet</p>
            <p className="text-sm text-muted-foreground">Open a playlist you own and invite collaborators to start co-editing.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {playlists.map((p) => (
              <button
                key={p.id}
                onClick={() => navigate(`/playlist/${p.id}`)}
                className="bg-card rounded-xl overflow-hidden text-left border border-border/30 active:scale-[0.98] transition-transform"
              >
                <img src={p.cover_url || '/placeholder.svg'} alt={p.name} className="w-full aspect-square object-cover" />
                <div className="p-2.5">
                  <h3 className="text-sm font-semibold truncate">{p.name}</h3>
                  <p className="text-[11px] text-primary flex items-center gap-1 mt-0.5">
                    <Users2 className="h-3 w-3" /> Collaborative
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
      <MobileBottomNav />
    </div>
  );
}
