import { useEffect, useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Users, UserPlus, Trash2 } from 'lucide-react';

export default function PlaylistCollaborators({ playlistId, isOwner }: { playlistId: string; isOwner: boolean }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<any[]>([]);
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data: c } = await (supabase as any).from('playlist_collaborators').select('id, user_id').eq('playlist_id', playlistId);
    const ids = (c || []).map((x: any) => x.user_id);
    const { data: profs } = ids.length ? await supabase.from('profiles').select('id, username, full_name, avatar_url').in('id', ids) : { data: [] };
    const map = new Map((profs as any[] || []).map((p) => [p.id, p]));
    setList((c || []).map((x: any) => ({ ...x, profile: map.get(x.user_id) })));
  };

  useEffect(() => { if (open) load(); }, [open, playlistId]);

  const add = async () => {
    if (!username.trim()) return;
    setBusy(true);
    try {
      const { data: prof } = await supabase.from('profiles').select('id').eq('username', username.trim()).maybeSingle();
      if (!prof) { toast.error('User not found'); return; }
      const { error } = await (supabase as any).from('playlist_collaborators').insert({ playlist_id: playlistId, user_id: prof.id });
      if (error) throw error;
      toast.success('Collaborator added');
      setUsername(''); load();
    } catch (e: any) { toast.error(e.message || 'Failed'); }
    finally { setBusy(false); }
  };

  const remove = async (id: string) => {
    await (supabase as any).from('playlist_collaborators').delete().eq('id', id);
    load();
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm"><Users className="h-4 w-4 mr-1" /> Collaborators</Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="bg-card">
        <SheetHeader><SheetTitle>Playlist collaborators</SheetTitle></SheetHeader>
        {isOwner && (
          <div className="flex gap-2 mt-4">
            <Input placeholder="username" value={username} onChange={(e) => setUsername(e.target.value)} />
            <Button onClick={add} disabled={busy}><UserPlus className="h-4 w-4" /></Button>
          </div>
        )}
        <div className="mt-4 space-y-2">
          {list.length === 0 && <p className="text-sm text-muted-foreground">No collaborators yet.</p>}
          {list.map((c) => (
            <div key={c.id} className="flex items-center gap-3 p-2 rounded-lg bg-background">
              <div className="w-8 h-8 rounded-full bg-muted overflow-hidden">
                {c.profile?.avatar_url && <img src={c.profile.avatar_url} className="w-full h-full object-cover" />}
              </div>
              <span className="flex-1 text-sm">{c.profile?.full_name || c.profile?.username || 'User'}</span>
              {isOwner && <button onClick={() => remove(c.id)} className="text-destructive"><Trash2 className="h-4 w-4" /></button>}
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
