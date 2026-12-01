import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Radio, Plus, Users, Music, Send, LogOut, Clock, Smile, ChevronLeft, Flame, Calendar, Bell, CheckCircle2, Play, Eye, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { useAudio } from '@/contexts/AudioContext';
import { formatDistanceToNow } from 'date-fns';

interface Room {
  id: string;
  host_id: string;
  name: string;
  current_song_id: string | null;
  is_active: boolean;
  max_participants: number;
  ends_at: string | null;
  starts_at?: string | null;
  participant_count?: number;
  host?: { artist_name: string | null; username: string | null; avatar_url: string | null; is_verified?: boolean | null };
  current_song?: { title: string; artist: string | null; cover_url: string | null; audio_url: string | null } | null;
}

interface RoomMessage {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  profile?: { artist_name: string | null; username: string | null; avatar_url: string | null };
}

const ListeningRooms = () => {
  const { user } = useAuth();
  const { playSong, setRoomLock, audioRef } = useAudio();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [scheduled, setScheduled] = useState<Room[]>([]);
  const [ended, setEnded] = useState<Room[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  const [stats, setStats] = useState({ listeners: 0, hosted: 0, songs: 0 });
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [duration, setDuration] = useState('60');
  const [startTime, setStartTime] = useState<string>(''); // datetime-local; empty = start now
  const [showCreate, setShowCreate] = useState(false);
  const [userSongs, setUserSongs] = useState<any[]>([]);
  const [showSongPicker, setShowSongPicker] = useState(false);
  const [songSearch, setSongSearch] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { loadRooms(); }, []);
  useEffect(() => { if (user) loadUserSongs(); }, [user]);

  // Stop audio + release room-lock helper
  const stopRoomAudio = useCallback(() => {
    try { audioRef.current?.pause(); } catch {}
    setRoomLock(null);
  }, [audioRef, setRoomLock]);

  useEffect(() => {
    if (!activeRoom) return;
    const isHost = activeRoom.host_id === user?.id;
    // Lock playback controls for everyone except the host
    setRoomLock({ isHost });

    const channel = supabase
      .channel(`room-${activeRoom.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_messages', filter: `room_id=eq.${activeRoom.id}` }, async (payload) => {
        const msg = payload.new as any;
        const { data: profile } = await supabase.from('profiles').select('artist_name, username, avatar_url').eq('id', msg.user_id).single();
        setMessages(prev => [...prev, { ...msg, profile }]);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      })
      // Sync current song from host to listeners in real time
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'listening_rooms', filter: `id=eq.${activeRoom.id}` }, async (payload) => {
        const updated = payload.new as any;
        // Room ended / deactivated by host → kick everyone out
        if (updated.is_active === false) {
          toast.info('Host ended the room');
          stopRoomAudio();
          setActiveRoom(null);
          setMessages([]);
          return;
        }
        // Non-hosts follow the host's song selection automatically
        if (!isHost && updated.current_song_id && updated.current_song_id !== activeRoom.current_song_id) {
          const { data: song } = await supabase
            .from('songs')
            .select('id, title, artist, cover_url, audio_url')
            .eq('id', updated.current_song_id)
            .maybeSingle();
          if (song) {
            playSong({ id: song.id, title: song.title, artist: song.artist || undefined, cover_url: song.cover_url || undefined, audio_url: song.audio_url || undefined });
            setActiveRoom((prev) => prev ? { ...prev, current_song_id: song.id, current_song: song as any } : prev);
          }
        }
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'listening_rooms', filter: `id=eq.${activeRoom.id}` }, () => {
        toast.info('Room closed');
        stopRoomAudio();
        setActiveRoom(null);
        setMessages([]);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
      setRoomLock(null);
    };
  }, [activeRoom?.id, user?.id]);

  const loadUserSongs = async () => {
    if (!user) return;
    const { data } = await supabase.from('songs').select('id, title, artist, cover_url, audio_url').eq('user_id', user.id);
    setUserSongs(data || []);
  };

  const loadRooms = async () => {
    try {
      const nowIso = new Date().toISOString();
      // Soft-close expired rooms (keep them for "Recently Ended")
      await supabase
        .from('listening_rooms')
        .update({ is_active: false } as any)
        .eq('is_active', true)
        .lt('ends_at', nowIso);

      const [activeRes, scheduledRes, endedRes] = await Promise.all([
        supabase.from('listening_rooms').select('*').eq('is_active', true).or(`starts_at.is.null,starts_at.lte.${nowIso}`).order('created_at', { ascending: false }),
        supabase.from('listening_rooms').select('*').eq('is_active', true).gt('starts_at', nowIso).order('starts_at', { ascending: true }).limit(5),
        supabase.from('listening_rooms').select('*').eq('is_active', false).order('created_at', { ascending: false }).limit(6),
      ]);
      const activeData = activeRes.data || [];
      const schedData = scheduledRes.data || [];
      const endedData = endedRes.data || [];

      const allData = [...activeData, ...schedData, ...endedData];
      const hostIds = [...new Set(allData.map(r => r.host_id))];
      const songIds = allData.map(r => r.current_song_id).filter(Boolean) as string[];

      const [hostsRes, songsRes] = await Promise.all([
        hostIds.length ? supabase.from('profiles').select('id, artist_name, username, avatar_url, is_verified').in('id', hostIds) : Promise.resolve({ data: [] as any[] }),
        songIds.length ? supabase.from('songs').select('id, title, artist, cover_url, audio_url').in('id', songIds) : Promise.resolve({ data: [] as any[] }),
      ]);
      const hostMap = new Map(((hostsRes as any).data || []).map((p: any) => [p.id, p]));
      const songMap = new Map(((songsRes as any).data || []).map((s: any) => [s.id, s]));

      const counts: Record<string, number> = {};
      if (activeData.length) {
        await Promise.all(activeData.map(async (room) => {
          const { count } = await supabase.from('room_participants').select('*', { count: 'exact', head: true }).eq('room_id', room.id);
          counts[room.id] = count || 0;
        }));
      }

      const decorate = (r: any) => ({
        ...r,
        host: hostMap.get(r.host_id),
        current_song: r.current_song_id ? songMap.get(r.current_song_id) : null,
        participant_count: counts[r.id] || 0,
      });

      const activeDecorated = activeData.map(decorate).sort((a, b) => (b.participant_count || 0) - (a.participant_count || 0));
      setRooms(activeDecorated);
      setScheduled(schedData.map(decorate));
      setEnded(endedData.map(decorate));

      // Stats
      const listenerSum = activeDecorated.reduce((sum, r) => sum + (r.participant_count || 0), 0);
      const { count: hostedToday } = await supabase.from('listening_rooms')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', new Date(new Date().setHours(0, 0, 0, 0)).toISOString());
      const songsPlayed = activeDecorated.filter(r => r.current_song_id).length + endedData.filter(r => r.current_song_id).length;
      setStats({ listeners: listenerSum, hosted: hostedToday || 0, songs: songsPlayed });

      // Friends listening
      if (user) {
        const { data: following } = await supabase.from('follows').select('following_id').eq('follower_id', user.id);
        const followingIds = new Set((following || []).map((f: any) => f.following_id));
        const friendsList = activeDecorated
          .filter(r => followingIds.has(r.host_id))
          .slice(0, 5)
          .map(r => r.host)
          .filter(Boolean);
        setFriends(friendsList);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Periodic refresh
  useEffect(() => {
    const interval = setInterval(() => loadRooms(), 60_000);
    return () => clearInterval(interval);
  }, []);

  const createRoom = async () => {
    if (!user || !newRoomName.trim()) return;
    try {
      const mins = parseInt(duration);
      const startMs = startTime ? new Date(startTime).getTime() : Date.now();
      if (Number.isNaN(startMs)) { toast.error('Invalid start time'); return; }
      const startsAt = new Date(startMs).toISOString();
      const endsAt = new Date(startMs + mins * 60000).toISOString();
      const { data } = await supabase.from('listening_rooms').insert({
        host_id: user.id, name: newRoomName, ends_at: endsAt, starts_at: startsAt,
      } as any).select().single();
      if (data) {
        await supabase.from('room_participants').insert({ room_id: data.id, user_id: user.id });

        const { data: followers } = await supabase.from('follows').select('follower_id').eq('following_id', user.id);
        if (followers && followers.length > 0) {
          const notifications = followers.map(f => ({
            user_id: f.follower_id,
            from_user_id: user.id,
            type: 'room_created',
            message: `started a listening room: "${newRoomName}"`,
          }));
          await supabase.from('notifications').insert(notifications);
        }

        toast.success('Room scheduled! Followers notified.');
        setShowCreate(false);
        setNewRoomName('');
        setStartTime('');
        loadRooms();
      }
    } catch (e) { toast.error('Failed to create room'); }
  };

  const joinRoom = async (room: Room) => {
    if (!user) { toast.error('Please log in'); return; }
    try {
      await supabase.from('room_participants').upsert({ room_id: room.id, user_id: user.id }, { onConflict: 'room_id,user_id' });
      const { data: msgs } = await supabase.from('room_messages').select('*').eq('room_id', room.id).order('created_at', { ascending: true }).limit(100);

      if (msgs && msgs.length > 0) {
        const userIds = [...new Set(msgs.map(m => m.user_id))];
        const { data: profiles } = await supabase.from('profiles').select('id, artist_name, username, avatar_url').in('id', userIds);
        const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
        setMessages(msgs.map(m => ({ ...m, profile: profileMap.get(m.user_id) })));
      } else {
        setMessages([]);
      }

      setActiveRoom(room);
      if (room.current_song?.audio_url) {
        playSong({ id: room.current_song_id!, title: room.current_song.title, artist: room.current_song.artist || undefined, cover_url: room.current_song.cover_url || undefined, audio_url: room.current_song.audio_url });
      }
    } catch (e) { toast.error('Failed to join'); }
  };

  const leaveRoom = async () => {
    if (!user || !activeRoom) return;
    const isHost = activeRoom.host_id === user.id;
    await supabase.from('room_participants').delete().eq('room_id', activeRoom.id).eq('user_id', user.id);
    if (isHost) {
      // Host leaving ends the room for everyone (realtime UPDATE fires)
      await supabase.from('listening_rooms').update({ is_active: false }).eq('id', activeRoom.id);
    }
    stopRoomAudio();
    setActiveRoom(null);
    setMessages([]);
  };

  const sendMessage = async () => {
    if (!user || !activeRoom || !newMessage.trim()) return;
    await supabase.from('room_messages').insert({ room_id: activeRoom.id, user_id: user.id, content: newMessage });
    setNewMessage('');
  };

  const changeSong = async (song: any) => {
    if (!activeRoom || activeRoom.host_id !== user?.id) { toast.error('Only the host can change songs'); return; }
    await supabase.from('listening_rooms').update({ current_song_id: song.id }).eq('id', activeRoom.id);
    setActiveRoom({ ...activeRoom, current_song_id: song.id, current_song: song });
    playSong({ id: song.id, title: song.title, artist: song.artist || undefined, cover_url: song.cover_url || undefined, audio_url: song.audio_url });
    setShowSongPicker(false);
    toast.success(`Now playing: ${song.title}`);
  };

  const sendEmoji = async (emoji: string) => {
    if (!user || !activeRoom) return;
    await supabase.from('room_messages').insert({ room_id: activeRoom.id, user_id: user.id, content: emoji, message_type: 'emoji' });
  };

  // Active room view - mobile chat style
  if (activeRoom) {
    return (
      <div className="min-h-screen bg-background flex flex-col h-screen">
        {/* Chat header */}
        <div className="bg-card border-b border-border px-3 py-2.5 flex items-center gap-2 safe-area-top flex-shrink-0">
          <Button size="icon" variant="ghost" onClick={leaveRoom} className="h-8 w-8">
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <Radio className="w-4 h-4 text-primary animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-bold text-foreground truncate">{activeRoom.name}</h2>
            <p className="text-[10px] text-muted-foreground">
              by {activeRoom.host?.artist_name || activeRoom.host?.username}
              {activeRoom.ends_at && ` · ${formatDistanceToNow(new Date(activeRoom.ends_at), { addSuffix: true })}`}
            </p>
          </div>
          <Button size="sm" variant="ghost" onClick={leaveRoom} className="text-destructive text-xs h-7 px-2">
            <LogOut className="w-3.5 h-3.5 mr-1" /> Leave
          </Button>
        </div>

        {/* Now playing bar */}
        <div className="bg-card/80 backdrop-blur px-3 py-2 flex items-center gap-2.5 border-b border-border/30 flex-shrink-0">
          {activeRoom.current_song ? (
            <>
              <img src={activeRoom.current_song.cover_url || '/placeholder.svg'} className="w-10 h-10 rounded-lg object-cover" alt="" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate">{activeRoom.current_song.title}</p>
                <p className="text-[10px] text-muted-foreground truncate">{activeRoom.current_song.artist}</p>
              </div>
              <Music className="w-4 h-4 text-primary animate-pulse" />
            </>
          ) : (
            <p className="text-xs text-muted-foreground flex-1">No song playing</p>
          )}
          {activeRoom.host_id === user?.id && (
            <Button size="sm" variant="secondary" className="text-[10px] h-7 px-2" onClick={() => setShowSongPicker(true)}>
              <Music className="w-3 h-3 mr-1" /> Change
            </Button>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5" style={{ WebkitOverflowScrolling: 'touch' }}>
          {messages.length === 0 && (
            <div className="text-center py-10">
              <Radio className="w-10 h-10 mx-auto text-muted-foreground/20 mb-2" />
              <p className="text-xs text-muted-foreground">No messages yet. Say hi! 👋</p>
            </div>
          )}
          {messages.map(msg => {
            const isMe = msg.user_id === user?.id;
            return (
              <div key={msg.id} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                {!isMe && (
                  <img src={msg.profile?.avatar_url || '/placeholder.svg'} className="w-7 h-7 rounded-full object-cover flex-shrink-0 mt-1" alt="" />
                )}
                <div className={`max-w-[75%] ${isMe ? 'bg-primary text-primary-foreground rounded-2xl rounded-tr-md' : 'bg-muted rounded-2xl rounded-tl-md'} px-3 py-2`}>
                  {!isMe && (
                    <p className="text-[10px] font-semibold text-primary mb-0.5">
                      {msg.profile?.artist_name || msg.profile?.username}
                    </p>
                  )}
                  <p className="text-[13px] leading-relaxed">{msg.content}</p>
                  <p className={`text-[9px] mt-0.5 ${isMe ? 'text-primary-foreground/50' : 'text-muted-foreground'}`}>
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick emoji bar */}
        <div className="px-3 py-1 flex gap-2 overflow-x-auto scrollbar-hide flex-shrink-0">
          {['🔥', '❤️', '🎵', '👏', '😍', '💯', '🎶', '🙌'].map(e => (
            <button key={e} onClick={() => sendEmoji(e)} className="text-lg active:scale-125 transition-transform flex-shrink-0">{e}</button>
          ))}
        </div>

        {/* Message input */}
        <div className="border-t border-border px-3 py-2.5 flex gap-2 safe-area-bottom flex-shrink-0">
          <Input
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="text-sm rounded-full h-10"
            onKeyDown={e => e.key === 'Enter' && sendMessage()}
          />
          <Button size="icon" onClick={sendMessage} disabled={!newMessage.trim()} className="rounded-full h-10 w-10 flex-shrink-0">
            <Send className="w-4 h-4" />
          </Button>
        </div>

        {/* Song picker dialog */}
        <Dialog open={showSongPicker} onOpenChange={setShowSongPicker}>
          <DialogContent className="bg-card max-h-[70vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Select a Song</DialogTitle></DialogHeader>
            <Input
              placeholder="Search your songs..."
              value={songSearch}
              onChange={e => setSongSearch(e.target.value)}
              className="mb-2"
            />
            <div className="space-y-1">
              {userSongs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No songs uploaded yet</p>
              ) : userSongs
                .filter(s => !songSearch || s.title.toLowerCase().includes(songSearch.toLowerCase()) || (s.artist || '').toLowerCase().includes(songSearch.toLowerCase()))
                .map(song => (
                <div
                  key={song.id}
                  className="flex items-center gap-3 p-2 rounded-xl cursor-pointer hover:bg-muted/40 active:bg-muted/60 transition-smooth"
                  onClick={() => changeSong(song)}
                >
                  <img src={song.cover_url || '/placeholder.svg'} className="w-10 h-10 rounded-lg object-cover" alt="" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{song.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{song.artist}</p>
                  </div>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  const initials = (r: Room) => {
    const n = r.host?.artist_name || r.host?.username || 'L';
    return n.substring(0, 2).toUpperCase();
  };
  const formatCountdown = (iso?: string | null) => {
    if (!iso) return '';
    const diff = new Date(iso).getTime() - Date.now();
    if (diff <= 0) return 'now';
    const m = Math.floor(diff / 60000);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ${m % 60}m`;
    return `${Math.floor(h / 24)}d ${h % 24}h`;
  };

  const filters = ['All', 'Live', 'Following', 'Hip Hop', 'Afrobeats', 'Gospel', 'Pop'];
  const visibleRooms = activeFilter === 'Following'
    ? rooms.filter(r => friends.some(f => f && (f.username === r.host?.username)))
    : rooms;

  return (
    <div className="min-h-screen bg-background pb-32 lg:pb-0 font-sans">
      <Navigation />

      {/* HERO */}
      <div className="relative overflow-hidden border-b border-border/40">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-orange-500/10 via-transparent to-transparent" />
        <div className="relative max-w-2xl mx-auto px-4 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-orange-500 mb-1.5 flex items-center gap-1.5">
                <span className="relative flex h-1.5 w-1.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" /><span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-orange-500" /></span>
                Live · Together
              </p>
              <h1 className="font-display text-2xl leading-tight font-bold tracking-tight text-foreground">
                Listening Rooms.
              </h1>
              <p className="text-[11px] text-muted-foreground mt-1.5 max-w-[220px] leading-snug">
                Press play with people in real time.
              </p>
            </div>
            {/* Orbital avatars */}
            <div className="relative w-20 h-20 shrink-0">
              <div className="absolute inset-0 rounded-full border border-orange-500/30" />
              <div className="absolute inset-2 rounded-full border border-orange-500/20" />
              <div className="absolute inset-4 rounded-full bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white text-[10px] font-bold">
                <Radio className="w-4 h-4" />
              </div>
              {rooms.slice(0, 3).map((r, i) => (
                <div key={r.id}
                  className="absolute w-5 h-5 rounded-full bg-card border border-orange-500/60 overflow-hidden text-[8px] font-bold flex items-center justify-center text-foreground"
                  style={{
                    top: `${50 + 42 * Math.sin((i * 2 * Math.PI) / 3)}%`,
                    left: `${50 + 42 * Math.cos((i * 2 * Math.PI) / 3)}%`,
                    transform: 'translate(-50%, -50%)',
                  }}>
                  {r.host?.avatar_url
                    ? <img src={r.host.avatar_url} alt="" className="w-full h-full object-cover" />
                    : initials(r)}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <Dialog open={showCreate} onOpenChange={setShowCreate}>
              <DialogTrigger asChild>
                <Button size="sm" className="flex-1 h-9 gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-red-600 text-white text-[11px] font-semibold uppercase tracking-wider shadow-lg shadow-orange-500/20 hover:opacity-95" disabled={!user}>
                  <Plus className="w-3.5 h-3.5" /> Host a Room
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border/50">
                <DialogHeader><DialogTitle className="font-display tracking-tight">Host a Room</DialogTitle></DialogHeader>
                <div className="space-y-3 mt-2">
                  <Input placeholder="Room name" value={newRoomName} onChange={e => setNewRoomName(e.target.value)} />
                  <div>
                    <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Duration</label>
                    <Select value={duration} onValueChange={setDuration}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="30">30 minutes</SelectItem>
                        <SelectItem value="60">1 hour</SelectItem>
                        <SelectItem value="120">2 hours</SelectItem>
                        <SelectItem value="240">4 hours</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Start time (optional)</label>
                    <Input type="datetime-local" value={startTime} onChange={e => setStartTime(e.target.value)} />
                    <p className="text-[10px] text-muted-foreground mt-1">Leave empty to start now.</p>
                  </div>
                  <Button onClick={createRoom} className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white">Create & Notify</Button>
                </div>
              </DialogContent>
            </Dialog>
            <button className="h-9 w-9 rounded-full bg-card border border-border/40 flex items-center justify-center">
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* STATS */}
      <div className="max-w-2xl mx-auto px-4 pt-4">
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Listeners today', value: stats.listeners, icon: Users, tint: 'text-orange-500' },
            { label: 'Rooms hosted', value: stats.hosted, icon: Radio, tint: 'text-emerald-500' },
            { label: 'Songs played', value: stats.songs, icon: Music, tint: 'text-violet-500' },
          ].map(s => (
            <div key={s.label} className="rounded-xl bg-card border border-border/40 p-2.5">
              <s.icon className={`w-3.5 h-3.5 ${s.tint} mb-1`} />
              <p className="text-lg font-display font-bold leading-none">{s.value}</p>
              <p className="text-[9px] text-muted-foreground mt-1 leading-tight">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* FILTERS */}
      <div className="max-w-2xl mx-auto px-4 pt-3">
        <div className="flex gap-1.5 overflow-x-auto scrollbar-hide -mx-4 px-4 pb-1">
          {filters.map(f => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`shrink-0 h-7 px-3 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all ${
                activeFilter === f
                  ? 'bg-orange-500 text-white shadow shadow-orange-500/20'
                  : 'bg-card border border-border/40 text-muted-foreground hover:text-foreground'
              }`}
            >
              {f === 'Live' && <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 mr-1 align-middle" />}
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* TRENDING HOSTS */}
      <div className="max-w-2xl mx-auto px-4 pt-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[13px] font-display font-bold flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-orange-500" /> Trending Hosts
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-500/15 text-red-500 tracking-wider">LIVE</span>
          </h2>
          <button className="text-[10px] text-muted-foreground flex items-center gap-0.5">See all <ChevronRight className="w-3 h-3" /></button>
        </div>

        {loading ? (
          <div className="flex gap-2 overflow-hidden">
            {[1, 2].map(i => <div key={i} className="w-52 h-32 rounded-xl bg-card animate-pulse shrink-0" />)}
          </div>
        ) : visibleRooms.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/50 p-6 text-center">
            <Radio className="w-6 h-6 text-orange-500/60 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">No live rooms right now.</p>
            <button onClick={() => setShowCreate(true)} disabled={!user} className="mt-2 text-[11px] font-semibold text-orange-500">Be the first to go live →</button>
          </div>
        ) : (
          <div className="flex gap-2.5 overflow-x-auto scrollbar-hide -mx-4 px-4 pb-1 snap-x snap-mandatory">
            {visibleRooms.map(room => (
              <button
                key={room.id}
                onClick={() => joinRoom(room)}
                className="snap-start shrink-0 w-52 rounded-xl bg-card border border-border/40 overflow-hidden text-left hover:border-orange-500/50 transition-all"
              >
                <div className="relative h-20 bg-gradient-to-br from-orange-500/30 via-red-500/20 to-violet-600/30 flex items-center justify-center">
                  {room.current_song?.cover_url ? (
                    <img src={room.current_song.cover_url} alt="" className="absolute inset-0 w-full h-full object-cover opacity-70" />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <span className="absolute top-1.5 left-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-500 text-white text-[8px] font-bold tracking-wider">
                    <span className="w-1 h-1 rounded-full bg-white animate-pulse" /> LIVE
                  </span>
                  <span className="absolute top-1.5 right-1.5 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/50 backdrop-blur text-white text-[9px] font-semibold">
                    <Eye className="w-2.5 h-2.5" /> {room.participant_count}
                  </span>
                  <div className="absolute bottom-1.5 left-1.5 right-1.5">
                    <p className="text-white text-[11px] font-semibold truncate flex items-center gap-1">
                      {room.host?.artist_name || room.host?.username}
                      {room.host?.is_verified && <CheckCircle2 className="w-2.5 h-2.5 text-sky-400 fill-sky-400/30" />}
                    </p>
                  </div>
                </div>
                <div className="p-2">
                  <h3 className="text-[12px] font-display font-semibold truncate">{room.name}</h3>
                  {room.current_song ? (
                    <p className="text-[10px] text-orange-500 truncate flex items-center gap-1 mt-0.5">
                      <Play className="w-2.5 h-2.5 fill-current" /> {room.current_song.title}
                    </p>
                  ) : (
                    <p className="text-[10px] text-muted-foreground mt-0.5">Waiting for track…</p>
                  )}
                  <div className="mt-1.5 flex items-center justify-between">
                    <div className="flex -space-x-1">
                      {Array.from({ length: Math.min(3, room.participant_count) }).map((_, i) => (
                        <div key={i} className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-orange-400 to-violet-500 border border-card" />
                      ))}
                    </div>
                    <span className="text-[9px] text-muted-foreground">{room.participant_count}/{room.max_participants}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SCHEDULED */}
      {scheduled.length > 0 && (
        <div className="max-w-2xl mx-auto px-4 pt-5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[13px] font-display font-bold flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-violet-500" /> Scheduled Rooms
            </h2>
          </div>
          <div className="space-y-2">
            {scheduled.map(room => (
              <div key={room.id} className="rounded-xl bg-card border border-border/40 p-2.5 flex items-center gap-2.5">
                <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-violet-500 to-orange-500 flex items-center justify-center text-white text-[11px] font-bold shrink-0">
                  {initials(room)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[12px] font-display font-semibold truncate">{room.name}</h3>
                  <p className="text-[10px] text-muted-foreground truncate">by {room.host?.artist_name || room.host?.username}</p>
                  <p className="text-[10px] text-orange-500 mt-0.5 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> Starts in {formatCountdown(room.starts_at)}
                  </p>
                </div>
                <button className="h-7 px-2.5 rounded-full bg-orange-500/10 text-orange-500 text-[10px] font-semibold flex items-center gap-1 shrink-0">
                  <Bell className="w-3 h-3" /> Remind
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RECENTLY ENDED */}
      {ended.length > 0 && (
        <div className="max-w-2xl mx-auto px-4 pt-5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[13px] font-display font-bold">Recently Ended</h2>
          </div>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-4 px-4 pb-1">
            {ended.map(room => (
              <div key={room.id} className="shrink-0 w-40 rounded-xl bg-card border border-border/40 p-2.5">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-6 h-6 rounded-full bg-muted overflow-hidden flex items-center justify-center text-[9px] font-bold">
                    {room.host?.avatar_url ? <img src={room.host.avatar_url} alt="" className="w-full h-full object-cover" /> : initials(room)}
                  </div>
                  <p className="text-[10px] text-muted-foreground truncate flex-1">{room.host?.artist_name || room.host?.username}</p>
                </div>
                <h3 className="text-[11px] font-display font-semibold truncate">{room.name}</h3>
                <p className="text-[9px] text-muted-foreground mt-0.5">
                  {room.ends_at ? formatDistanceToNow(new Date(room.ends_at), { addSuffix: true }) : 'Ended'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FRIENDS LISTENING */}
      {friends.length > 0 && (
        <div className="max-w-2xl mx-auto px-4 pt-5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[13px] font-display font-bold">Friends Listening</h2>
          </div>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-4 px-4 pb-1">
            {friends.map((f, i) => (
              <div key={i} className="shrink-0 flex flex-col items-center w-14">
                <div className="w-11 h-11 rounded-full ring-2 ring-orange-500 p-0.5">
                  <div className="w-full h-full rounded-full bg-muted overflow-hidden flex items-center justify-center text-[10px] font-bold">
                    {f.avatar_url ? <img src={f.avatar_url} alt="" className="w-full h-full object-cover" /> : (f.artist_name || f.username || 'U').substring(0, 2).toUpperCase()}
                  </div>
                </div>
                <p className="text-[9px] text-muted-foreground mt-1 truncate w-full text-center">{f.artist_name || f.username}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CTA banner */}
      {!loading && rooms.length === 0 && (
        <div className="max-w-2xl mx-auto px-4 pt-5">
          <button
            onClick={() => setShowCreate(true)}
            disabled={!user}
            className="w-full rounded-xl p-3 bg-gradient-to-r from-orange-500 via-red-500 to-violet-600 text-white text-left flex items-center gap-3 shadow-lg shadow-orange-500/20"
          >
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <Radio className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-[13px] font-display font-bold">Be the first to go live today!</p>
              <p className="text-[10px] opacity-90">Your followers will be notified instantly.</p>
            </div>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Floating + */}
      <button
        onClick={() => setShowCreate(true)}
        disabled={!user}
        className="fixed bottom-24 lg:bottom-8 right-4 z-40 w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-xl shadow-orange-500/40 flex items-center justify-center active:scale-95 transition-transform"
        aria-label="Host a room"
      >
        <Plus className="w-5 h-5" />
      </button>

      <MobileBottomNav />
    </div>
  );
};

export default ListeningRooms;
