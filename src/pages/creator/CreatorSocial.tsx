import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import {
  Swords, Radio, Handshake, Activity, Camera, Crown,
  Plus, Trash2, Users, Clock, Music, MessageSquare, Eye,
  ChevronRight, Image as ImageIcon, Send
} from 'lucide-react';

export default function CreatorSocial() {
  const { user } = useAuth();
  const [tab, setTab] = useState('battles');

  return (
    <div className="min-h-screen bg-background pb-10 font-sans">
      {/* Editorial header */}
      <div className="relative border-b border-border/40">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(hsl(var(--accent)) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        />
        <div className="relative px-5 pt-10 pb-7">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-accent mb-3 flex items-center gap-2">
            <Users className="w-3 h-3" /> Creator Studio · Social
          </p>
          <h1 className="font-display text-[36px] leading-[1.02] font-semibold tracking-tight text-foreground">
            Social Hub.
          </h1>
          <p className="text-sm text-muted-foreground mt-3 max-w-md leading-relaxed">
            Manage battles, rooms, collabs, stories, your feed, and your fan club — all from one console.
          </p>
          <div className="mt-5 h-px bg-gradient-to-r from-accent/50 via-accent/15 to-transparent" />
        </div>
      </div>

      <div className="px-5 pt-7">
        <div className="flex items-center gap-3 mb-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-accent">Engage</span>
          <span className="flex-1 h-px bg-border/40" />
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full grid grid-cols-3 h-auto bg-transparent border-b border-border/40 rounded-none p-0">
            <TabsTrigger value="battles" className="rounded-none border-b-2 border-transparent data-[state=active]:border-accent data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none text-muted-foreground text-[11px] uppercase tracking-wider font-semibold gap-1.5 pb-2.5">
              <Swords className="w-3 h-3" /> Battles
            </TabsTrigger>
            <TabsTrigger value="rooms" className="rounded-none border-b-2 border-transparent data-[state=active]:border-accent data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none text-muted-foreground text-[11px] uppercase tracking-wider font-semibold gap-1.5 pb-2.5">
              <Radio className="w-3 h-3" /> Rooms
            </TabsTrigger>
            <TabsTrigger value="collabs" className="rounded-none border-b-2 border-transparent data-[state=active]:border-accent data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none text-muted-foreground text-[11px] uppercase tracking-wider font-semibold gap-1.5 pb-2.5">
              <Handshake className="w-3 h-3" /> Collabs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="battles"><BattlesTab userId={user?.id} /></TabsContent>
          <TabsContent value="rooms"><RoomsTab userId={user?.id} /></TabsContent>
          <TabsContent value="collabs"><CollabsTab userId={user?.id} /></TabsContent>
        </Tabs>
      </div>

      <div className="px-5 mt-10">
        <div className="flex items-center gap-3 mb-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-accent">Audience</span>
          <span className="flex-1 h-px bg-border/40" />
        </div>
        <Tabs defaultValue="stories">
          <TabsList className="w-full grid grid-cols-3 h-auto bg-transparent border-b border-border/40 rounded-none p-0">
            <TabsTrigger value="stories" className="rounded-none border-b-2 border-transparent data-[state=active]:border-accent data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none text-muted-foreground text-[11px] uppercase tracking-wider font-semibold gap-1.5 pb-2.5">
              <Camera className="w-3 h-3" /> Stories
            </TabsTrigger>
            <TabsTrigger value="feed" className="rounded-none border-b-2 border-transparent data-[state=active]:border-accent data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none text-muted-foreground text-[11px] uppercase tracking-wider font-semibold gap-1.5 pb-2.5">
              <Activity className="w-3 h-3" /> Feed
            </TabsTrigger>
            <TabsTrigger value="fanclub" className="rounded-none border-b-2 border-transparent data-[state=active]:border-accent data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none text-muted-foreground text-[11px] uppercase tracking-wider font-semibold gap-1.5 pb-2.5">
              <Crown className="w-3 h-3" /> Fan Club
            </TabsTrigger>
          </TabsList>

          <TabsContent value="stories"><StoriesTab userId={user?.id} /></TabsContent>
          <TabsContent value="feed"><FeedTab userId={user?.id} /></TabsContent>
          <TabsContent value="fanclub"><FanClubTab userId={user?.id} /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

/* ==================== BATTLES TAB ==================== */
function BattlesTab({ userId }: { userId?: string }) {
  const [battles, setBattles] = useState<any[]>([]);
  const [songs, setSongs] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [songA, setSongA] = useState('');
  const [songB, setSongB] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (userId) load(); }, [userId]);

  const load = async () => {
    const [battlesRes, songsRes] = await Promise.all([
      supabase.from('battles').select('*').or(`created_by.eq.${userId},song_a_id.in.(select id from songs where user_id='${userId}'),song_b_id.in.(select id from songs where user_id='${userId}')`).order('created_at', { ascending: false }).limit(20),
      supabase.from('songs').select('id, title, cover_url').eq('user_id', userId!),
    ]);

    // Enrich battles with song data
    const allSongIds = (battlesRes.data || []).flatMap(b => [b.song_a_id, b.song_b_id]);
    const { data: battleSongs } = await supabase.from('songs').select('id, title, cover_url').in('id', allSongIds.length > 0 ? allSongIds : ['none']);
    const songMap = new Map((battleSongs || []).map(s => [s.id, s]));

    setBattles((battlesRes.data || []).map(b => ({ ...b, song_a: songMap.get(b.song_a_id), song_b: songMap.get(b.song_b_id) })));
    setSongs(songsRes.data || []);
    setLoading(false);
  };

  const createBattle = async () => {
    if (!songA || !songB || songA === songB) { toast.error('Select two different songs'); return; }
    const { error } = await supabase.from('battles').insert({
      song_a_id: songA, song_b_id: songB, created_by: userId,
    });
    if (error) { toast.error('Failed: ' + error.message); return; }
    toast.success('Battle created!');
    setShowCreate(false);
    setSongA(''); setSongB('');
    load();
  };

  const deleteBattle = async (id: string) => {
    // Only creator can update status to ended
    await supabase.from('battles').update({ status: 'ended' }).eq('id', id);
    toast.success('Battle ended');
    load();
  };

  if (loading) return <div className="space-y-2 mt-3">{[1,2].map(i => <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="mt-3 space-y-3">
      <Button size="sm" onClick={() => setShowCreate(true)} className="w-full gap-1.5">
        <Plus className="w-4 h-4" /> Create Battle
      </Button>

      {battles.length === 0 ? (
        <Card className="p-6 text-center"><p className="text-sm text-muted-foreground">No battles yet</p></Card>
      ) : battles.map(b => (
        <Card key={b.id} className="p-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <img src={b.song_a?.cover_url || '/placeholder.svg'} className="w-10 h-10 rounded-lg object-cover" alt="" />
              <span className="text-[10px] font-bold text-primary mx-1">VS</span>
              <img src={b.song_b?.cover_url || '/placeholder.svg'} className="w-10 h-10 rounded-lg object-cover" alt="" />
              <div className="ml-2 min-w-0">
                <p className="text-xs font-semibold truncate">{b.song_a?.title} vs {b.song_b?.title}</p>
                <p className="text-[10px] text-muted-foreground">{b.song_a_votes + b.song_b_votes} votes · {b.status}</p>
              </div>
            </div>
            {b.status === 'active' && (
              <Button size="icon" variant="ghost" onClick={() => deleteBattle(b.id)} className="h-8 w-8 text-destructive flex-shrink-0">
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        </Card>
      ))}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="bg-card">
          <DialogHeader><DialogTitle>Create a Battle</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <label className="text-xs font-medium mb-1 block">Song A</label>
              <Select value={songA} onValueChange={setSongA}>
                <SelectTrigger><SelectValue placeholder="Select your song" /></SelectTrigger>
                <SelectContent>{songs.map(s => <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium mb-1 block">Song B (opponent)</label>
              <Select value={songB} onValueChange={setSongB}>
                <SelectTrigger><SelectValue placeholder="Select opponent song" /></SelectTrigger>
                <SelectContent>{songs.map(s => <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <p className="text-[10px] text-muted-foreground">Battle lasts 24 hours. Voters earn 1 Xenco Coin.</p>
            <Button onClick={createBattle} className="w-full">Start Battle</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ==================== ROOMS TAB ==================== */
function RoomsTab({ userId }: { userId?: string }) {
  const [rooms, setRooms] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [duration, setDuration] = useState('60');
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (userId) load(); }, [userId]);

  const load = async () => {
    const { data } = await supabase.from('listening_rooms').select('*').eq('host_id', userId!).order('created_at', { ascending: false }).limit(20);
    setRooms(data || []);
    setLoading(false);
  };

  const createRoom = async () => {
    if (!roomName.trim()) { toast.error('Add a name'); return; }
    const mins = parseInt(duration);
    const endsAt = new Date(Date.now() + mins * 60000).toISOString();
    const { data, error } = await supabase.from('listening_rooms').insert({
      host_id: userId, name: roomName, ends_at: endsAt,
    }).select().single();
    if (error) { toast.error('Failed'); return; }

    // Join own room
    await supabase.from('room_participants').insert({ room_id: data.id, user_id: userId });

    // Notify followers
    const { data: followers } = await supabase.from('follows').select('follower_id').eq('following_id', userId!);
    if (followers && followers.length > 0) {
      const notifications = followers.map(f => ({
        user_id: f.follower_id,
        from_user_id: userId!,
        type: 'room_created',
        message: `started a listening room: "${roomName}"`,
      }));
      await supabase.from('notifications').insert(notifications);
    }

    toast.success('Room created! Followers notified.');
    setShowCreate(false);
    setRoomName('');
    load();
  };

  const deleteRoom = async (id: string) => {
    await supabase.from('listening_rooms').update({ is_active: false }).eq('id', id);
    toast.success('Room closed');
    load();
  };

  if (loading) return <div className="space-y-2 mt-3">{[1,2].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="mt-3 space-y-3">
      <Button size="sm" onClick={() => setShowCreate(true)} className="w-full gap-1.5">
        <Plus className="w-4 h-4" /> Create Room
      </Button>

      {rooms.length === 0 ? (
        <Card className="p-6 text-center"><p className="text-sm text-muted-foreground">No rooms yet</p></Card>
      ) : rooms.map(r => (
        <Card key={r.id} className={`p-3 ${!r.is_active ? 'opacity-50' : ''}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Radio className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{r.name}</p>
              <p className="text-[10px] text-muted-foreground">
                {r.is_active ? 'Active' : 'Closed'}
                {r.ends_at && ` · Ends ${formatDistanceToNow(new Date(r.ends_at), { addSuffix: true })}`}
              </p>
            </div>
            {r.is_active && (
              <Button size="icon" variant="ghost" onClick={() => deleteRoom(r.id)} className="h-8 w-8 text-destructive flex-shrink-0">
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        </Card>
      ))}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="bg-card">
          <DialogHeader><DialogTitle>Create Listening Room</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <Input placeholder="Room name" value={roomName} onChange={e => setRoomName(e.target.value)} />
            <div>
              <label className="text-xs font-medium mb-1 block">Duration</label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="60">1 hour</SelectItem>
                  <SelectItem value="120">2 hours</SelectItem>
                  <SelectItem value="240">4 hours</SelectItem>
                  <SelectItem value="480">8 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-[10px] text-muted-foreground">All your followers will be notified when you create a room.</p>
            <Button onClick={createRoom} className="w-full">Create & Notify Followers</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ==================== COLLABS TAB ==================== */
function CollabsTab({ userId }: { userId?: string }) {
  const [collabs, setCollabs] = useState<any[]>([]);
  const [responses, setResponses] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (userId) load(); }, [userId]);

  const load = async () => {
    const { data } = await supabase.from('collaborations').select('*').eq('creator_id', userId!).order('created_at', { ascending: false });
    setCollabs(data || []);

    // Load responses for each
    if (data && data.length > 0) {
      const ids = data.map(c => c.id);
      const { data: resps } = await supabase.from('collaboration_responses').select('*').in('collaboration_id', ids);
      if (resps) {
        // Get responder profiles
        const responderIds = [...new Set(resps.map(r => r.responder_id))];
        const { data: profiles } = await supabase.from('profiles').select('id, artist_name, username, avatar_url').in('id', responderIds.length > 0 ? responderIds : ['none']);
        const profileMap = new Map((profiles || []).map(p => [p.id, p]));

        const grouped: Record<string, any[]> = {};
        resps.forEach(r => {
          if (!grouped[r.collaboration_id]) grouped[r.collaboration_id] = [];
          grouped[r.collaboration_id].push({ ...r, profile: profileMap.get(r.responder_id) });
        });
        setResponses(grouped);
      }
    }
    setLoading(false);
  };

  const deleteCollab = async (id: string) => {
    await supabase.from('collaborations').delete().eq('id', id);
    toast.success('Deleted');
    load();
  };

  const updateResponseStatus = async (responseId: string, status: string) => {
    await supabase.from('collaboration_responses').update({ status }).eq('id', responseId);
    toast.success(`Response ${status}`);
    load();
  };

  if (loading) return <div className="space-y-2 mt-3">{[1,2].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="mt-3 space-y-3">
      {collabs.length === 0 ? (
        <Card className="p-6 text-center"><p className="text-sm text-muted-foreground">No collabs posted. Go to /collabs to create one!</p></Card>
      ) : collabs.map(c => (
        <Card key={c.id} className="p-3">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{c.title}</p>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-[10px]">{c.collab_type}</Badge>
                <Badge variant={c.status === 'open' ? 'default' : 'secondary'} className="text-[10px]">{c.status}</Badge>
              </div>
            </div>
            <Button size="icon" variant="ghost" onClick={() => deleteCollab(c.id)} className="h-8 w-8 text-destructive flex-shrink-0">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>

          {/* Responses */}
          {(responses[c.id] || []).length > 0 && (
            <div className="mt-2 space-y-2 border-t border-border/20 pt-2">
              <p className="text-[10px] font-semibold text-muted-foreground">{responses[c.id].length} response(s)</p>
              {responses[c.id].map(r => (
                <div key={r.id} className="flex items-start gap-2 bg-muted/30 rounded-lg p-2">
                  <img src={r.profile?.avatar_url || '/placeholder.svg'} className="w-7 h-7 rounded-full object-cover flex-shrink-0" alt="" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold">{r.profile?.artist_name || r.profile?.username}</p>
                    {r.message && <p className="text-[10px] text-muted-foreground">{r.message}</p>}
                    <Badge variant="outline" className="text-[9px] mt-1">{r.status}</Badge>
                  </div>
                  {r.status === 'pending' && (
                    <div className="flex gap-1">
                      <Button size="sm" variant="default" className="h-6 text-[10px] px-2" onClick={() => updateResponseStatus(r.id, 'accepted')}>Accept</Button>
                      <Button size="sm" variant="ghost" className="h-6 text-[10px] px-2" onClick={() => updateResponseStatus(r.id, 'rejected')}>Reject</Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

/* ==================== STORIES TAB ==================== */
function StoriesTab({ userId }: { userId?: string }) {
  const [stories, setStories] = useState<any[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (userId) load(); }, [userId]);

  const load = async () => {
    const { data } = await supabase.from('stories').select('*').eq('user_id', userId!).order('created_at', { ascending: false }).limit(20);
    setStories(data || []);
    setLoading(false);
  };

  const uploadStory = async (file: File) => {
    if (!userId) return;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `stories/${userId}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('cover-images').upload(path, file);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('cover-images').getPublicUrl(path);

      await supabase.from('stories').insert({
        user_id: userId,
        media_url: publicUrl,
        media_type: file.type.startsWith('video') ? 'video' : 'image',
        caption: caption || null,
      });

      toast.success('Story posted!');
      setShowUpload(false);
      setCaption('');
      load();
    } catch (e: any) {
      toast.error('Upload failed: ' + e.message);
    } finally {
      setUploading(false);
    }
  };

  const deleteStory = async (id: string) => {
    await supabase.from('stories').delete().eq('id', id);
    toast.success('Story deleted');
    load();
  };

  if (loading) return <div className="space-y-2 mt-3">{[1,2].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="mt-3 space-y-3">
      <Button size="sm" onClick={() => setShowUpload(true)} className="w-full gap-1.5">
        <Camera className="w-4 h-4" /> Upload Story
      </Button>

      {stories.length === 0 ? (
        <Card className="p-6 text-center"><p className="text-sm text-muted-foreground">No stories yet</p></Card>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {stories.map(s => (
            <div key={s.id} className="relative group">
              <img src={s.media_url} className="w-full aspect-[9/16] rounded-xl object-cover" alt="" />
              <div className="absolute inset-0 bg-black/40 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Button size="icon" variant="ghost" onClick={() => deleteStory(s.id)} className="text-white h-8 w-8">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
              {new Date(s.expires_at) < new Date() && (
                <Badge className="absolute top-1 left-1 text-[8px] bg-destructive">Expired</Badge>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="bg-card">
          <DialogHeader><DialogTitle>Upload Story</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <Input placeholder="Caption (optional)" value={caption} onChange={e => setCaption(e.target.value)} />
            <div className="border-2 border-dashed border-border rounded-xl p-6 text-center">
              <ImageIcon className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
              <p className="text-xs text-muted-foreground mb-2">Select image or video</p>
              <input
                type="file"
                accept="image/*,video/*"
                className="hidden"
                id="story-upload"
                onChange={e => e.target.files?.[0] && uploadStory(e.target.files[0])}
              />
              <Button variant="secondary" size="sm" onClick={() => document.getElementById('story-upload')?.click()} disabled={uploading}>
                {uploading ? 'Uploading...' : 'Choose File'}
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground">Stories expire after 24 hours.</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ==================== FEED TAB ==================== */
function FeedTab({ userId }: { userId?: string }) {
  const [posts, setPosts] = useState<any[]>([]);
  const [showPost, setShowPost] = useState(false);
  const [postContent, setPostContent] = useState('');
  const [selectedSong, setSelectedSong] = useState('');
  const [songs, setSongs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (userId) load(); }, [userId]);

  const load = async () => {
    const [feedRes, songsRes] = await Promise.all([
      supabase.from('activity_feed').select('*').eq('user_id', userId!).order('created_at', { ascending: false }).limit(20),
      supabase.from('songs').select('id, title').eq('user_id', userId!),
    ]);
    setPosts(feedRes.data || []);
    setSongs(songsRes.data || []);
    setLoading(false);
  };

  const createPost = async () => {
    if (!postContent.trim()) { toast.error('Add content'); return; }
    await supabase.from('activity_feed').insert({
      user_id: userId,
      activity_type: 'post',
      content: { text: postContent },
      related_song_id: selectedSong || null,
    });
    toast.success('Posted to feed!');
    setShowPost(false);
    setPostContent('');
    setSelectedSong('');
    load();
  };

  const deletePost = async (id: string) => {
    // Activity feed doesn't have delete RLS, so we'll just filter it out locally
    // Actually the table lacks DELETE policy - inform user
    toast.info('Feed posts cannot be deleted at this time');
  };

  if (loading) return <div className="space-y-2 mt-3">{[1,2].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="mt-3 space-y-3">
      <Button size="sm" onClick={() => setShowPost(true)} className="w-full gap-1.5">
        <Plus className="w-4 h-4" /> Post to Feed
      </Button>

      {posts.length === 0 ? (
        <Card className="p-6 text-center"><p className="text-sm text-muted-foreground">No feed posts yet</p></Card>
      ) : posts.map(p => (
        <Card key={p.id} className="p-3">
          <p className="text-xs font-medium">{p.activity_type === 'post' ? (p.content as any)?.text : p.activity_type}</p>
          <p className="text-[10px] text-muted-foreground mt-1">{formatDistanceToNow(new Date(p.created_at), { addSuffix: true })}</p>
        </Card>
      ))}

      <Dialog open={showPost} onOpenChange={setShowPost}>
        <DialogContent className="bg-card">
          <DialogHeader><DialogTitle>Post to Feed</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <Textarea placeholder="What's on your mind?" value={postContent} onChange={e => setPostContent(e.target.value)} rows={3} />
            <Select value={selectedSong} onValueChange={setSelectedSong}>
              <SelectTrigger><SelectValue placeholder="Attach a song (optional)" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">None</SelectItem>
                {songs.map(s => <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button onClick={createPost} className="w-full">Post</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ==================== FAN CLUB TAB ==================== */
function FanClubTab({ userId }: { userId?: string }) {
  const [club, setClub] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [clubName, setClubName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (userId) load(); }, [userId]);

  const load = async () => {
    const { data } = await supabase.from('fan_clubs').select('*').eq('artist_id', userId!).maybeSingle();
    setClub(data);
    if (data) {
      const { data: mems } = await supabase.from('fan_club_members').select('*').eq('fan_club_id', data.id);
      // Get member profiles
      if (mems && mems.length > 0) {
        const userIds = mems.map(m => m.user_id);
        const { data: profiles } = await supabase.from('profiles').select('id, artist_name, username, avatar_url').in('id', userIds);
        const profileMap = new Map((profiles || []).map(p => [p.id, p]));
        setMembers(mems.map(m => ({ ...m, profile: profileMap.get(m.user_id) })));
      }
    }
    setLoading(false);
  };

  const createClub = async () => {
    if (!clubName.trim()) { toast.error('Add a name'); return; }
    const { error } = await supabase.from('fan_clubs').insert({
      artist_id: userId, name: clubName, description: description || null,
    });
    if (error) { toast.error('Failed: ' + error.message); return; }
    toast.success('Fan club created!');
    setShowCreate(false);
    load();
  };

  if (loading) return <div className="space-y-2 mt-3">{[1,2].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)}</div>;

  if (!club) {
    return (
      <div className="mt-3">
        <Card className="p-6 text-center">
          <Crown className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-semibold mb-1">Create Your Fan Club</p>
          <p className="text-xs text-muted-foreground mb-3">Let fans support you with tiered memberships</p>
          <Button size="sm" onClick={() => setShowCreate(true)} className="gap-1.5">
            <Plus className="w-4 h-4" /> Create Fan Club
          </Button>
        </Card>

        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogContent className="bg-card">
            <DialogHeader><DialogTitle>Create Fan Club</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <Input placeholder="Fan club name" value={clubName} onChange={e => setClubName(e.target.value)} />
              <Textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} rows={2} />
              <p className="text-[10px] text-muted-foreground">Default tiers: Bronze (10 coins), Silver (25 coins), Gold (50 coins)</p>
              <Button onClick={createClub} className="w-full">Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-3">
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <Crown className="w-8 h-8 text-primary" />
          <div>
            <p className="text-sm font-bold">{club.name}</p>
            <p className="text-xs text-muted-foreground">{members.length} member(s)</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 mt-3">
          <div className="bg-amber-500/10 rounded-lg p-2 text-center">
            <p className="text-[10px] font-bold text-amber-600">Bronze</p>
            <p className="text-xs font-bold">{club.bronze_price} coins</p>
          </div>
          <div className="bg-gray-400/10 rounded-lg p-2 text-center">
            <p className="text-[10px] font-bold text-gray-500">Silver</p>
            <p className="text-xs font-bold">{club.silver_price} coins</p>
          </div>
          <div className="bg-yellow-500/10 rounded-lg p-2 text-center">
            <p className="text-[10px] font-bold text-yellow-600">Gold</p>
            <p className="text-xs font-bold">{club.gold_price} coins</p>
          </div>
        </div>
      </Card>

      {members.length > 0 && (
        <div>
          <p className="text-xs font-semibold mb-2">Members</p>
          {members.map(m => (
            <Card key={m.id} className="p-2 mb-1.5 flex items-center gap-2">
              <img src={m.profile?.avatar_url || '/placeholder.svg'} className="w-7 h-7 rounded-full object-cover" alt="" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate">{m.profile?.artist_name || m.profile?.username}</p>
              </div>
              <Badge variant="outline" className="text-[9px] capitalize">{m.tier}</Badge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
