import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Swords, Trophy, Trash2, Coins, Users } from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

interface SongLite { id: string; title: string; artist: string | null; cover_url: string | null; user_id: string }
interface Battle {
  id: string;
  song_a_id: string; song_b_id: string;
  song_a_votes: number; song_b_votes: number;
  status: string; ends_at: string;
  prize_pool: number; vote_cost: number;
  cover_image_url: string | null;
  is_settled: boolean; winner_song_id: string | null;
  song_a?: SongLite; song_b?: SongLite;
}

export default function AdminBattles() {
  const { user } = useAuth();
  const [battles, setBattles] = useState<Battle[]>([]);
  const [songs, setSongs] = useState<SongLite[]>([]);
  const [songSearch, setSongSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [songA, setSongA] = useState<SongLite | null>(null);
  const [songB, setSongB] = useState<SongLite | null>(null);
  const [voteCost, setVoteCost] = useState('1');
  const [duration, setDuration] = useState('24');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    const [{ data: bs }, { data: ss }] = await Promise.all([
      supabase.from('battles').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('songs').select('id, title, artist, cover_url, user_id').order('created_at', { ascending: false }).limit(500),
    ]);
    setSongs(ss || []);
    if (bs) {
      const ids = [...new Set(bs.flatMap(b => [b.song_a_id, b.song_b_id]))];
      const { data: bsongs } = await supabase.from('songs').select('id, title, artist, cover_url, user_id').in('id', ids);
      const map = new Map((bsongs || []).map(s => [s.id, s]));
      setBattles(bs.map(b => ({ ...b, song_a: map.get(b.song_a_id), song_b: map.get(b.song_b_id) })) as Battle[]);
    }
  };

  const filteredSongs = songs.filter(s =>
    !songSearch || s.title.toLowerCase().includes(songSearch.toLowerCase()) || (s.artist || '').toLowerCase().includes(songSearch.toLowerCase())
  ).slice(0, 30);

  const createBattle = async () => {
    if (!user || !songA || !songB) { toast.error('Select two songs'); return; }
    if (songA.id === songB.id) { toast.error('Pick two different songs'); return; }
    setCreating(true);
    try {
      let coverUrl: string | null = null;
      if (coverFile) {
        const path = `battle-covers/${user.id}/${Date.now()}-${coverFile.name}`;
        const { error: upErr } = await supabase.storage.from('cover-images').upload(path, coverFile);
        if (upErr) throw upErr;
        coverUrl = supabase.storage.from('cover-images').getPublicUrl(path).data.publicUrl;
      }
      const endsAt = new Date(Date.now() + parseInt(duration) * 3600000).toISOString();
      const { data: createdBattle, error } = await supabase.from('battles').insert({
        song_a_id: songA.id, song_b_id: songB.id,
        created_by: user.id, ends_at: endsAt,
        vote_cost: parseFloat(voteCost) || 0,
        cover_image_url: coverUrl,
      }).select('id').single();
      if (error) throw error;
      toast.success('Battle created!');
      try {
        const { data: emailResult, error: emailError } = await supabase.functions.invoke('email-event-notifications', {
          body: { type: 'battle_created', battleId: createdBattle.id },
        });
        if (emailError || emailResult?.failed > 0) toast.error('The battle was created, but some announcement emails could not be sent.');
      } catch (emailError) {
        console.error('Could not send battle announcement emails:', emailError);
        toast.error('The battle was created, but its announcement email could not be sent.');
      }
      setShowCreate(false); setSongA(null); setSongB(null); setCoverFile(null);
      loadAll();
    } catch (e: any) {
      toast.error(e.message || 'Failed to create battle');
    } finally { setCreating(false); }
  };

  const settle = async (id: string) => {
    const { data, error } = await supabase.rpc('settle_battle', { p_battle_id: id });
    if (error || !data) { toast.error('Failed to settle'); return; }
    toast.success('Settled! Winner paid.');
    loadAll();
  };

  const deleteBattle = async (id: string) => {
    if (!confirm('Delete this battle permanently? Votes will also be removed.')) return;
    await supabase.from('battle_votes').delete().eq('battle_id', id);
    const { error } = await supabase.from('battles').delete().eq('id', id);
    if (error) { toast.error('Failed to delete: ' + error.message); return; }
    toast.success('Battle deleted');
    loadAll();
  };

  return (
    <div className="container mx-auto p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Swords /> Battles</h1>
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogTrigger asChild><Button><Plus className="w-4 h-4 mr-1" /> New Battle</Button></DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Create Battle</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Cover photo</Label>
                <Input type="file" accept="image/*" onChange={e => setCoverFile(e.target.files?.[0] || null)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Vote cost (coins)</Label>
                  <Input type="number" min="0" step="0.5" value={voteCost} onChange={e => setVoteCost(e.target.value)} />
                </div>
                <div>
                  <Label>Duration (hours)</Label>
                  <Input type="number" min="1" value={duration} onChange={e => setDuration(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Search songs</Label>
                <Input placeholder="Search by title or artist..." value={songSearch} onChange={e => setSongSearch(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 border rounded-lg">
                  <div className="font-semibold mb-1">Song A {songA && '✓'}</div>
                  {songA ? <div className="truncate">{songA.title}</div> : <div className="text-muted-foreground">Click a song</div>}
                </div>
                <div className="p-2 border rounded-lg">
                  <div className="font-semibold mb-1">Song B {songB && '✓'}</div>
                  {songB ? <div className="truncate">{songB.title}</div> : <div className="text-muted-foreground">Click a song</div>}
                </div>
              </div>
              <div className="max-h-64 overflow-y-auto border rounded-lg divide-y">
                {filteredSongs.map(s => (
                  <div key={s.id} className="p-2 flex items-center gap-2 hover:bg-muted/40">
                    <img src={s.cover_url || '/placeholder.svg'} className="w-8 h-8 rounded object-cover" alt="" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">{s.title}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{s.artist}</p>
                    </div>
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setSongA(s)}>A</Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setSongB(s)}>B</Button>
                  </div>
                ))}
              </div>
              <Button onClick={createBattle} disabled={creating || !songA || !songB} className="w-full">
                {creating ? 'Creating...' : 'Create Battle'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {battles.map(b => {
          const ended = new Date(b.ends_at) <= new Date();
          const total = b.song_a_votes + b.song_b_votes;
          return (
            <Card key={b.id} className="p-4 space-y-2">
              {b.cover_image_url && <img src={b.cover_image_url} className="w-full h-32 object-cover rounded-lg" alt="" />}
              <div className="flex items-center justify-between text-xs">
                <span className={`px-2 py-0.5 rounded-full ${b.is_settled ? 'bg-muted' : ended ? 'bg-orange-500/20 text-orange-600' : 'bg-primary/20 text-primary'}`}>
                  {b.is_settled ? 'Settled' : ended ? 'Ended' : 'Active'}
                </span>
                <span className="text-muted-foreground">{formatDistanceToNow(new Date(b.ends_at), { addSuffix: true })}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 items-center text-center">
                <div>
                  <img src={b.song_a?.cover_url || '/placeholder.svg'} className="w-full aspect-square rounded-lg object-cover" alt="" />
                  <p className="text-xs font-semibold mt-1 truncate">{b.song_a?.title}</p>
                  <p className="text-[10px] text-primary">{b.song_a_votes} votes</p>
                </div>
                <div>
                  <img src={b.song_b?.cover_url || '/placeholder.svg'} className="w-full aspect-square rounded-lg object-cover" alt="" />
                  <p className="text-xs font-semibold mt-1 truncate">{b.song_b?.title}</p>
                  <p className="text-[10px] text-primary">{b.song_b_votes} votes</p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1"><Coins className="w-3 h-3 text-yellow-500" /> Pool {Number(b.prize_pool).toFixed(2)}</span>
                <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {total} votes</span>
                <span>Cost: {Number(b.vote_cost).toFixed(2)}</span>
              </div>
              {b.winner_song_id && (
                <p className="text-xs flex items-center gap-1 text-primary"><Trophy className="w-3 h-3" /> Winner declared</p>
              )}
              {!b.is_settled && (
                <Button size="sm" className="w-full" onClick={() => settle(b.id)}>
                  <Trophy className="w-3.5 h-3.5 mr-1" /> Settle & Pay Winner {ended ? '' : '(Force end)'}
                </Button>
              )}
              <Button size="sm" variant="destructive" className="w-full" onClick={() => deleteBattle(b.id)}>
                <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete Battle
              </Button>
            </Card>
          );
        })}
        {battles.length === 0 && <p className="text-muted-foreground col-span-full text-center py-8">No battles yet.</p>}
      </div>
    </div>
  );
}
