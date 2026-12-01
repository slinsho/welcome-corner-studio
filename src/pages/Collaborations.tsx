import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Handshake, Plus, Music, Mic2, Guitar, Headphones, MessageSquare, Clock, Trash2, Upload, Play, Pause } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

interface Collab {
  id: string;
  creator_id: string;
  title: string;
  collab_type: string;
  description: string | null;
  genre: string | null;
  status: string;
  created_at: string;
  demo_song_url: string | null;
  demo_song_name: string | null;
  profile?: { artist_name: string | null; username: string | null; avatar_url: string | null };
  response_count?: number;
  responses?: { id: string; responder_id: string; message: string | null; status: string; profile?: any }[];
}

const typeIcons: Record<string, any> = {
  vocalist: Mic2,
  producer: Headphones,
  instrumentalist: Guitar,
  general: Music,
};

const typeColors: Record<string, string> = {
  vocalist: 'border-pink-400/30 text-pink-300',
  producer: 'border-purple-400/30 text-purple-300',
  instrumentalist: 'border-sky-400/30 text-sky-300',
  general: 'border-accent/40 text-accent',
};

const Collaborations = () => {
  const { user } = useAuth();
  const [collabs, setCollabs] = useState<Collab[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [responding, setResponding] = useState<string | null>(null);
  const [responseMsg, setResponseMsg] = useState('');
  const [newCollab, setNewCollab] = useState({ title: '', collab_type: 'general', description: '', genre: '' });
  const [demoFile, setDemoFile] = useState<File | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => { loadCollabs(); }, []);

  const loadCollabs = async () => {
    try {
      const { data } = await supabase
        .from('collaborations')
        .select('*')
        .eq('status', 'open')
        .order('created_at', { ascending: false })
        .limit(30);

      if (!data) { setLoading(false); return; }

      const userIds = [...new Set(data.map(c => c.creator_id))];
      const { data: profiles } = await supabase.from('profiles').select('id, artist_name, username, avatar_url').in('id', userIds);
      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      // Load responses for user's own collabs
      const myCollabIds = data.filter(c => c.creator_id === user?.id).map(c => c.id);
      let responsesMap: Record<string, any[]> = {};
      if (myCollabIds.length > 0) {
        const { data: resps } = await supabase.from('collaboration_responses').select('*').in('collaboration_id', myCollabIds);
        if (resps && resps.length > 0) {
          const responderIds = [...new Set(resps.map(r => r.responder_id))];
          const { data: rProfiles } = await supabase.from('profiles').select('id, artist_name, username, avatar_url').in('id', responderIds);
          const rProfileMap = new Map((rProfiles || []).map(p => [p.id, p]));
          resps.forEach(r => {
            if (!responsesMap[r.collaboration_id]) responsesMap[r.collaboration_id] = [];
            responsesMap[r.collaboration_id].push({ ...r, profile: rProfileMap.get(r.responder_id) });
          });
        }
      }

      setCollabs(data.map(c => ({ ...c, profile: profileMap.get(c.creator_id), responses: responsesMap[c.id] || [] })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!user) { toast.error('Please log in'); return; }
    if (!newCollab.title.trim()) { toast.error('Add a title'); return; }
    setCreating(true);
    try {
      let demo_song_url: string | null = null;
      let demo_song_name: string | null = null;
      if (demoFile) {
        const path = `collab-demos/${user.id}/${Date.now()}-${demoFile.name}`;
        const { error: upErr } = await supabase.storage.from('audio-files').upload(path, demoFile);
        if (upErr) throw upErr;
        demo_song_url = supabase.storage.from('audio-files').getPublicUrl(path).data.publicUrl;
        demo_song_name = demoFile.name;
      }
      await supabase.from('collaborations').insert({
        creator_id: user.id,
        title: newCollab.title,
        collab_type: newCollab.collab_type,
        description: newCollab.description || null,
        genre: newCollab.genre || null,
        demo_song_url,
        demo_song_name,
      });
      toast.success('Collaboration posted!');
      setShowCreate(false);
      setNewCollab({ title: '', collab_type: 'general', description: '', genre: '' });
      setDemoFile(null);
      loadCollabs();
    } catch (e: any) {
      toast.error(e.message || 'Failed to create');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this collab post?')) return;
    const { error } = await supabase.from('collaborations').delete().eq('id', id);
    if (error) { toast.error('Failed to delete'); return; }
    toast.success('Deleted');
    setCollabs(prev => prev.filter(c => c.id !== id));
  };

  const togglePlay = (id: string, url: string) => {
    if (playing === id) {
      audioRef.current?.pause();
      setPlaying(null);
      return;
    }
    if (audioRef.current) audioRef.current.pause();
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.onended = () => setPlaying(null);
    audio.play();
    setPlaying(id);
  };

  const handleRespond = async (collabId: string) => {
    if (!user) { toast.error('Please log in'); return; }
    try {
      await supabase.from('collaboration_responses').insert({
        collaboration_id: collabId,
        responder_id: user.id,
        message: responseMsg || null,
      });
      toast.success('Response sent!');
      setResponding(null);
      setResponseMsg('');
    } catch (e: any) {
      if (e.message?.includes('unique')) toast.info('You already responded');
      else toast.error('Failed to respond');
    }
  };

  const types = ['general', 'vocalist', 'producer', 'instrumentalist'];

  return (
    <div className="min-h-screen bg-background pb-40 lg:pb-0 font-sans">
      <Navigation />
      <div className="relative border-b border-border/40">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(hsl(var(--accent)) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        />
        <div className="relative max-w-2xl mx-auto px-5 pt-10 pb-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-accent mb-3 flex items-center gap-2">
                <Handshake className="w-3 h-3" /> Open Call · Creative Partners
              </p>
              <h1 className="font-display text-[40px] leading-[1.02] font-semibold tracking-tight text-foreground">
                Collaborations.
              </h1>
              <p className="text-sm text-muted-foreground mt-3 max-w-md leading-relaxed">
                Pitch a track, find a voice, hire a producer. Real briefs from real artists.
              </p>
            </div>

            <Dialog open={showCreate} onOpenChange={setShowCreate}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1.5 rounded-lg px-4 h-10 bg-foreground text-background hover:bg-accent hover:text-accent-foreground text-[11px] uppercase tracking-wider font-semibold shrink-0" disabled={!user}>
                  <Plus className="w-4 h-4" /> Post
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border/50">
                <DialogHeader><DialogTitle className="font-display tracking-tight">Post a Collaboration</DialogTitle></DialogHeader>
                <div className="space-y-3 mt-2">
                  <Input placeholder="What are you looking for?" value={newCollab.title} onChange={e => setNewCollab(p => ({ ...p, title: e.target.value }))} />
                  <div className="flex gap-2 flex-wrap">
                    {types.map(t => (
                      <button key={t} onClick={() => setNewCollab(p => ({ ...p, collab_type: t }))}
                        className={`px-3 py-1.5 rounded-md text-[11px] uppercase tracking-wider font-semibold capitalize border transition-colors ${newCollab.collab_type === t ? 'bg-accent text-accent-foreground border-accent' : 'border-border/40 text-muted-foreground hover:border-accent/40'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                  <Input placeholder="Genre (optional)" value={newCollab.genre} onChange={e => setNewCollab(p => ({ ...p, genre: e.target.value }))} />
                  <Textarea placeholder="Describe what you need..." value={newCollab.description} onChange={e => setNewCollab(p => ({ ...p, description: e.target.value }))} rows={3} />
                  <div>
                    <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1.5"><Upload className="w-3 h-3" /> Demo song (optional)</label>
                    <Input type="file" accept="audio/*" onChange={e => setDemoFile(e.target.files?.[0] || null)} className="text-xs" />
                    {demoFile && <p className="text-[10px] text-muted-foreground mt-1 truncate">{demoFile.name}</p>}
                  </div>
                  <Button onClick={handleCreate} disabled={creating} className="w-full bg-foreground text-background hover:bg-accent hover:text-accent-foreground">
                    {creating ? 'Posting...' : 'Post Collaboration'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="mt-5 h-px bg-gradient-to-r from-accent/50 via-accent/15 to-transparent" />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 py-7">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="bg-card rounded-xl p-4 h-32 animate-pulse" />)}
          </div>
        ) : collabs.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 mx-auto rounded-2xl border border-border/40 flex items-center justify-center mb-4">
              <Handshake className="w-7 h-7 text-accent/70" />
            </div>
            <h3 className="font-display text-xl font-semibold">No collaborations yet</h3>
            <p className="text-sm text-muted-foreground mt-2">Be the first to post a brief.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {collabs.map(collab => {
              const Icon = typeIcons[collab.collab_type] || Music;
              const colorClass = typeColors[collab.collab_type] || typeColors.general;

              return (
                <article key={collab.id} className="bg-card/50 backdrop-blur rounded-xl p-5 border border-border/40 hover:border-accent/40 transition-colors">
                  <div className="flex items-start gap-3">
                    <img src={collab.profile?.avatar_url || '/placeholder.svg'} className="w-11 h-11 rounded-full object-cover flex-shrink-0 ring-1 ring-border/40" alt="" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13px] font-display font-semibold text-foreground">{collab.profile?.artist_name || collab.profile?.username}</span>
                        <span className="text-[10px] text-muted-foreground/60">·</span>
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          {formatDistanceToNow(new Date(collab.created_at), { addSuffix: true })}
                        </span>
                      </div>
                      <h3 className="font-display text-[17px] leading-snug font-semibold text-foreground mt-2">{collab.title}</h3>
                      {collab.description && <p className="text-[13px] text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">{collab.description}</p>}
                      <div className="flex items-center gap-2 mt-3 flex-wrap">
                        <span className={`inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold px-2 py-1 rounded border ${colorClass}`}>
                          <Icon className="w-3 h-3" />
                          {collab.collab_type}
                        </span>
                        {collab.genre && <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-1 rounded border border-border/40 text-muted-foreground">{collab.genre}</span>}
                      </div>
                    </div>
                    {user?.id === collab.creator_id && (
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(collab.id)} className="h-8 w-8 text-destructive flex-shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>

                  {collab.demo_song_url && (
                    <button
                      onClick={() => togglePlay(collab.id, collab.demo_song_url!)}
                      className="mt-4 w-full flex items-center gap-3 p-3 rounded-lg bg-background/40 border border-border/30 hover:border-accent/40 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-full bg-accent text-accent-foreground flex items-center justify-center flex-shrink-0">
                        {playing === collab.id ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                      </div>
                      <div className="flex-1 min-w-0 text-left">
                        <p className="text-[10px] uppercase tracking-wider text-accent font-semibold">Demo preview</p>
                        <p className="text-[12px] text-foreground truncate mt-0.5">{collab.demo_song_name || 'Listen to the demo'}</p>
                      </div>
                    </button>
                  )}

                  {user && user.id !== collab.creator_id && (
                    <div className="mt-3">
                      {responding === collab.id ? (
                        <div className="space-y-2">
                          <Textarea placeholder="Introduce yourself and your skills..." value={responseMsg} onChange={e => setResponseMsg(e.target.value)} rows={2} className="text-xs" />
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleRespond(collab.id)} className="flex-1 text-xs h-8">Send</Button>
                            <Button size="sm" variant="ghost" onClick={() => setResponding(null)} className="text-xs h-8">Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <Button size="sm" variant="secondary" className="w-full text-xs h-8 gap-1.5" onClick={() => setResponding(collab.id)}>
                          <MessageSquare className="w-3.5 h-3.5" /> Respond
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Show responses to owner */}
                  {user && user.id === collab.creator_id && collab.responses && collab.responses.length > 0 && (
                    <div className="mt-3 border-t border-border/20 pt-2 space-y-2">
                      <p className="text-[10px] font-semibold text-muted-foreground">{collab.responses.length} response(s)</p>
                      {collab.responses.map(r => (
                        <div key={r.id} className="flex items-start gap-2 bg-muted/30 rounded-lg p-2">
                          <img src={r.profile?.avatar_url || '/placeholder.svg'} className="w-7 h-7 rounded-full object-cover flex-shrink-0" alt="" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold">{r.profile?.artist_name || r.profile?.username}</p>
                            {r.message && <p className="text-[10px] text-muted-foreground mt-0.5">{r.message}</p>}
                            <Badge variant="outline" className="text-[9px] mt-1 capitalize">{r.status}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default Collaborations;
