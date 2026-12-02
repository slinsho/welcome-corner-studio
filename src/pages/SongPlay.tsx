import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  Heart, Play, Pause, SkipBack, SkipForward, Repeat, Shuffle,
  ChevronDown, MoreVertical, Flame, Plus, Share2, ListMusic, Speaker, AudioLines,
  Volume2, VolumeX, Check, Trash2, Music2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useAudio } from '@/contexts/AudioContext';
import { useToast } from '@/hooks/use-toast';
import MobileBottomNav from '@/components/MobileBottomNav';
import PlaylistSelector from '@/components/PlaylistSelector';
import CommentSection from '@/components/CommentSection';
import SupportArtistButton from '@/components/SupportArtistButton';
import ReportBlockMenu from '@/components/ReportBlockMenu';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';

interface Song {
  id: string;
  title: string;
  artist?: string;
  cover_url?: string;
  audio_url?: string;
  user_id: string;
  play_count: number;
  duration?: number;
  genre?: string;
}
interface Profile {
  id: string;
  artist_name?: string;
  full_name?: string;
  avatar_url?: string;
  is_verified?: boolean;
}

const formatTime = (s: number) => {
  if (!isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
};
const formatPlays = (n: number) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return `${n}`;
};

const SongPlay: React.FC = () => {
  const { songId } = useParams<{ songId: string }>();
  const [song, setSong] = useState<Song | null>(null);
  const [artist, setArtist] = useState<Profile | null>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [trendingRank, setTrendingRank] = useState<number | null>(null);
  const [upNext, setUpNext] = useState<Song[]>([]);
  const [vibeSongs, setVibeSongs] = useState<Song[]>([]);
  // autoplay is sourced from the shared AudioContext below
  const [tab, setTab] = useState<'now' | 'lyrics'>('now');
  const [showPlaylistSelector, setShowPlaylistSelector] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [showQueue, setShowQueue] = useState(false);
  const [volume, setVolume] = useState(100);
  const [muted, setMuted] = useState(false);
  const [quality, setQuality] = useState<'auto' | 'high' | 'normal' | 'data-saver'>('high');

  const { user } = useAuth();
  const {
    currentSong, isPlaying, currentTime, duration, isLooping, isShuffled,
    queue, playlist,
    autoplayEnabled, setAutoplayEnabled,
    playSong, togglePlay, seek, playNext, playPrevious, toggleLoop, toggleShuffle,
    removeFromQueue, clearQueue, shuffleQueue, addToQueue,
    audioRef,
  } = useAudio();
  const { toast } = useToast();
  const navigate = useNavigate();

  const isCurrent = currentSong?.id === songId;

  // Only mirror playback changes (skip/next) back into the URL when the user is
  // already viewing the currently-playing track. Otherwise opening a new song
  // would get hijacked back to the previous one.
  const prevCurrentIdRef = React.useRef<string | undefined>(undefined);
  useEffect(() => {
    const prev = prevCurrentIdRef.current;
    if (currentSong && prev && prev !== currentSong.id && prev === songId) {
      navigate(`/song/${currentSong.id}`, { replace: true });
    }
    prevCurrentIdRef.current = currentSong?.id;
  }, [currentSong?.id, songId, navigate]);

  useEffect(() => { if (songId) load(); }, [songId, user]);

  // Apply volume / mute to the shared audio element
  useEffect(() => {
    const el = audioRef?.current;
    if (!el) return;
    el.volume = muted ? 0 : volume / 100;
    el.muted = muted;
  }, [volume, muted, audioRef]);


  const load = async () => {
    try {
      const { data: s } = await supabase.from('songs').select('*').eq('id', songId).single();
      if (!s) return;
      setSong(s as any);

      const [{ data: prof }, { count: likes }, likeRow, { data: trending }, { data: queue }] = await Promise.all([
        supabase.from('profiles').select('id, artist_name, full_name, avatar_url, is_verified').eq('id', s.user_id).single(),
        supabase.from('likes').select('*', { count: 'exact', head: true }).eq('song_id', songId),
        user ? supabase.from('likes').select('id').eq('song_id', songId).eq('user_id', user.id).maybeSingle() : Promise.resolve({ data: null }),
        supabase.from('songs').select('id').order('play_count', { ascending: false }).limit(50),
        supabase.from('songs').select('id, title, artist, cover_url, audio_url, user_id, play_count, duration').neq('id', songId).order('play_count', { ascending: false }).limit(10),
      ]);
      setArtist((prof as any) || null);
      setLikesCount(likes || 0);
      setIsLiked(!!(likeRow as any)?.data);
      const idx = (trending || []).findIndex(t => t.id === songId);
      setTrendingRank(idx >= 0 ? idx + 1 : null);
      setUpNext((queue as any) || []);
      loadVibe(s as any);
      loadComments();
    } catch (e) { console.error(e); }
  };

  // Genre similarity map – when a Vibe is requested we pull songs from related genres by *different* artists
  const SIMILAR: Record<string, string[]> = {
    'hipco': ['Gbema', 'Trapco', 'Hip-Hop', 'Drill'],
    'gbema': ['Hipco', 'Afrobeats', 'Dancehall'],
    'afrobeats': ['Amapiano', 'Dancehall', 'R&B', 'Gbema'],
    'amapiano': ['Afrobeats', 'Dancehall', 'R&B'],
    'hip-hop': ['Trapco', 'Drill', 'Hipco', 'R&B'],
    'trapco': ['Hip-Hop', 'Drill', 'Hipco'],
    'drill': ['Hip-Hop', 'Trapco', 'Hipco'],
    'r&b': ['Soul', 'Afrobeats', 'Gospel'],
    'soul': ['R&B', 'Gospel', 'Afrobeats'],
    'gospel': ['Soul', 'R&B'],
    'reggae': ['Dancehall', 'Afrobeats'],
    'dancehall': ['Reggae', 'Afrobeats', 'Amapiano'],
  };

  const loadVibe = async (current: Song) => {
    const key = (current.genre || '').toLowerCase().trim();
    const related = SIMILAR[key] || [];
    if (related.length === 0) { setVibeSongs([]); return; }
    let q = supabase
      .from('songs')
      .select('id, title, artist, cover_url, audio_url, user_id, play_count, duration, genre')
      .neq('id', current.id)
      .is('album_id', null)
      .in('genre', related)
      .order('play_count', { ascending: false })
      .limit(40);
    if (current.user_id) q = q.neq('user_id', current.user_id);
    const { data } = await q;
    // Shuffle for freshness, then pick 8
    const shuffled = [...((data as any[]) || [])].sort(() => Math.random() - 0.5);
    setVibeSongs(shuffled.slice(0, 8) as any);
  };

  const loadComments = async () => {
    setCommentsLoading(true);
    const { data, error } = await supabase
      .from('comments')
      .select(`id, content, created_at, parent_comment_id, profiles:user_id(id, artist_name, full_name, avatar_url)`)
      .eq('song_id', songId)
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Error loading song comments:', error);
      setCommentsError('Comments could not be loaded. Please try again.');
    } else {
      setCommentsError(null);
      setComments((data as any) || []);
    }
    setCommentsLoading(false);
  };

  const handlePlay = () => {
    if (isCurrent) togglePlay();
    else if (song) playSong({ ...song } as any, [song as any, ...upNext as any]);
  };

  const handleLike = async () => {
    if (!user || !song) return;
    if (isLiked) {
      await supabase.from('likes').delete().eq('song_id', song.id).eq('user_id', user.id);
      setIsLiked(false); setLikesCount(c => c - 1);
    } else {
      await supabase.from('likes').insert({ song_id: song.id, user_id: user.id });
      setIsLiked(true); setLikesCount(c => c + 1);
    }
  };

  const handleShare = async () => {
    const { shareContent } = await import('@/lib/shareUtils');
    await shareContent(
      { title: song?.title, text: `🎵 ${song?.title} by ${song?.artist}`, url: window.location.href },
      () => toast({ title: 'Link copied' })
    );
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  if (!song) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Skeleton className="h-72 w-72 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-32">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <button onClick={() => navigate(-1)} className="h-9 w-9 flex items-center justify-center">
          <ChevronDown className="h-6 w-6" />
        </button>
        <div className="flex items-center gap-6">
          <button onClick={() => setTab('now')} className="flex flex-col items-center">
            <span className={`text-sm font-semibold ${tab === 'now' ? 'text-foreground' : 'text-muted-foreground'}`}>Now Playing</span>
            {tab === 'now' && <div className="h-0.5 w-8 bg-primary rounded-full mt-1" />}
          </button>
          <button onClick={() => setTab('lyrics')} className="flex flex-col items-center">
            <span className={`text-sm font-semibold ${tab === 'lyrics' ? 'text-foreground' : 'text-muted-foreground'}`}>Lyrics</span>
            {tab === 'lyrics' && <div className="h-0.5 w-8 bg-primary rounded-full mt-1" />}
          </button>
        </div>
        <ReportBlockMenu contentType="song" contentId={song.id} ownerUserId={song.user_id} />
      </div>

      {tab === 'now' ? (
        <div className="px-4">
          {/* Cover */}
          <div className="w-full aspect-square rounded-2xl overflow-hidden shadow-card mt-2">
            <img src={song.cover_url || '/placeholder.svg'} alt={song.title} className="w-full h-full object-cover" />
          </div>

          {/* Title row */}
          <div className="flex items-center justify-between mt-5">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-extrabold truncate">{song.title}</h1>
              <button onClick={() => artist && navigate(`/profile/${artist.id}`)} className="flex items-center gap-1.5 mt-0.5">
                <span className="text-base text-muted-foreground">{artist?.artist_name || artist?.full_name || song.artist}</span>
                {artist?.is_verified && (
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">✓</span>
                )}
              </button>
            </div>
            <button onClick={handleLike} className="h-10 w-10 flex items-center justify-center">
              <Heart className={`h-6 w-6 ${isLiked ? 'fill-primary text-primary' : 'text-foreground'}`} />
            </button>
            <button onClick={() => setShowPlaylistSelector(true)} className="h-10 w-10 flex items-center justify-center">
              <MoreVertical className="h-5 w-5" />
            </button>
          </div>

          {/* Stats strip */}
          <div className="mt-4 grid grid-cols-4 bg-card/60 border border-border/30 rounded-2xl py-3 px-2 divide-x divide-border/30">
            <div className="flex flex-col items-center justify-center gap-0.5 px-1">
              <Flame className="h-4 w-4 text-primary" />
              <span className="text-[11px] font-bold leading-tight">{trendingRank ? `#${trendingRank}` : '—'}</span>
              <span className="text-[10px] text-muted-foreground">Trending</span>
            </div>
            <div className="flex flex-col items-center justify-center gap-0.5 px-1">
              <Play className="h-4 w-4" />
              <span className="text-[11px] font-bold leading-tight">{formatPlays(song.play_count)}</span>
              <span className="text-[10px] text-muted-foreground">Plays</span>
            </div>
            <button onClick={() => setShowPlaylistSelector(true)} className="flex flex-col items-center justify-center gap-0.5 px-1">
              <Plus className="h-4 w-4" />
              <span className="text-[11px] font-bold leading-tight">Add to</span>
              <span className="text-[10px] text-muted-foreground">Playlist</span>
            </button>
            <button onClick={handleShare} className="flex flex-col items-center justify-center gap-0.5 px-1">
              <Share2 className="h-4 w-4" />
              <span className="text-[11px] font-bold leading-tight">&nbsp;</span>
              <span className="text-[10px] text-muted-foreground">Share</span>
            </button>
          </div>

          {/* Progress */}
          <div className="mt-5">
            <div
              className="h-1 bg-border rounded-full cursor-pointer relative"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                seek(((e.clientX - r.left) / r.width) * duration);
              }}
            >
              <div className="h-full bg-primary rounded-full relative" style={{ width: `${progress}%` }}>
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-primary" />
              </div>
            </div>
            <div className="flex justify-between text-[11px] text-muted-foreground mt-1.5">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration || song.duration || 0)}</span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between mt-5 px-2">
            <button
              onClick={toggleShuffle}
              aria-label="Shuffle"
              className={`h-10 w-10 flex items-center justify-center ${isShuffled ? 'text-primary' : 'text-foreground'}`}
            >
              <Shuffle className="h-5 w-5" />
            </button>
            <button onClick={playPrevious} className="h-10 w-10 flex items-center justify-center">
              <SkipBack className="h-7 w-7 fill-current" />
            </button>
            <button
              onClick={handlePlay}
              className="h-16 w-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-primary"
            >
              {isCurrent && isPlaying ? <Pause className="h-7 w-7 fill-current" /> : <Play className="h-7 w-7 fill-current ml-0.5" />}
            </button>
            <button onClick={playNext} className="h-10 w-10 flex items-center justify-center">
              <SkipForward className="h-7 w-7 fill-current" />
            </button>
            <button
              onClick={toggleLoop}
              aria-label="Repeat"
              className={`h-10 w-10 flex items-center justify-center ${isLooping ? 'text-primary' : 'text-foreground'}`}
            >
              <Repeat className="h-5 w-5" />
            </button>
          </div>

          {/* Bottom row: speaker (volume), quality, queue */}
          <div className="flex items-center justify-between mt-5 px-2">
            {/* Speaker → volume popover */}
            <Popover>
              <PopoverTrigger asChild>
                <button
                  aria-label="Volume"
                  className={`h-9 w-9 flex items-center justify-center ${muted || volume === 0 ? 'text-primary' : 'text-muted-foreground'}`}
                >
                  {muted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Speaker className="h-5 w-5" />}
                </button>
              </PopoverTrigger>
              <PopoverContent side="top" align="start" className="w-56 p-3 bg-card border-border/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold">Volume</span>
                  <button
                    onClick={() => setMuted(m => !m)}
                    className="text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    {muted ? 'Unmute' : 'Mute'}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  {muted || volume === 0 ? <VolumeX className="h-4 w-4 text-muted-foreground" /> : <Volume2 className="h-4 w-4 text-muted-foreground" />}
                  <Slider
                    value={[muted ? 0 : volume]}
                    onValueChange={(v) => { setMuted(false); setVolume(v[0]); }}
                    max={100}
                    step={1}
                  />
                  <span className="text-[11px] text-muted-foreground w-8 text-right">{muted ? 0 : volume}</span>
                </div>
              </PopoverContent>
            </Popover>

            {/* Quality selector */}
            <Popover>
              <PopoverTrigger asChild>
                <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border/40 bg-card/50 hover:bg-card transition">
                  <AudioLines className="h-3.5 w-3.5 text-primary" />
                  <span className="text-xs font-semibold capitalize">
                    {quality === 'data-saver' ? 'Data Saver' : `${quality} Quality`}
                  </span>
                  <ChevronDown className="h-3 w-3" />
                </button>
              </PopoverTrigger>
              <PopoverContent side="top" align="center" className="w-52 p-1 bg-card border-border/40">
                {([
                  { key: 'auto', label: 'Auto', desc: 'Recommended' },
                  { key: 'high', label: 'High Quality', desc: '320 kbps' },
                  { key: 'normal', label: 'Normal', desc: '160 kbps' },
                  { key: 'data-saver', label: 'Data Saver', desc: '96 kbps' },
                ] as const).map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => {
                      setQuality(opt.key);
                      toast({ title: `Quality: ${opt.label}` });
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md hover:bg-muted/40 text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{opt.label}</p>
                      <p className="text-[10px] text-muted-foreground">{opt.desc}</p>
                    </div>
                    {quality === opt.key && <Check className="h-4 w-4 text-primary shrink-0" />}
                  </button>
                ))}
              </PopoverContent>
            </Popover>

            {/* Queue sheet */}
            <Sheet open={showQueue} onOpenChange={setShowQueue}>
              <button
                onClick={() => setShowQueue(true)}
                aria-label="Queue"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border/40 bg-card/50 hover:bg-card transition relative"
              >
                <ListMusic className="h-4 w-4 text-primary" />
                <span className="text-xs font-semibold">Queue</span>
                {queue.length > 0 && (
                  <span className="bg-primary text-primary-foreground text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
                    {queue.length}
                  </span>
                )}
              </button>
              <SheetContent side="bottom" className="bg-card border-border/40 max-h-[75vh] p-0 flex flex-col rounded-t-2xl">
                <SheetHeader className="px-4 pt-4 pb-2 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <SheetTitle>Up Next ({queue.length})</SheetTitle>
                    <div className="flex gap-1">
                      <button
                        onClick={shuffleQueue}
                        disabled={queue.length < 2}
                        className="h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-primary disabled:opacity-40"
                        aria-label="Shuffle queue"
                      >
                        <Shuffle className="h-4 w-4" />
                      </button>
                      <button
                        onClick={clearQueue}
                        disabled={queue.length === 0}
                        className="h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-destructive disabled:opacity-40"
                        aria-label="Clear queue"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto px-2 pb-6">
                  {queue.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                      <Music2 className="h-10 w-10 mb-2 opacity-40" />
                      <p className="text-sm">Queue is empty</p>
                    </div>
                  ) : (
                    queue.map((s, i) => (
                      <div key={`${s.id}-${i}`} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-muted/30">
                        <button onClick={() => { playSong(s as any); setShowQueue(false); }} className="flex items-center gap-3 flex-1 min-w-0 text-left">
                          <img src={s.cover_url || '/placeholder.svg'} className="w-10 h-10 rounded-md object-cover" alt={s.title} />
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{s.title}</p>
                            <p className="text-xs text-muted-foreground truncate">{s.artist}</p>
                          </div>
                        </button>
                        <button onClick={() => removeFromQueue(i)} className="h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-destructive" aria-label="Remove">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>


          {/* Support artist */}
          {artist && (
            <div className="mt-5">
              <SupportArtistButton
                artistId={artist.id}
                artistName={artist.artist_name || artist.full_name || 'Artist'}
                songId={song.id}
              />
            </div>
          )}

          {/* Up Next sheet */}
          <div className="mt-6 bg-card/60 border border-border/30 rounded-t-3xl -mx-4 px-4 pt-4 pb-6">
            <div className="w-10 h-1 bg-border rounded-full mx-auto mb-3" />
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold">Up Next</h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Autoplay</span>
                <Switch checked={autoplayEnabled} onCheckedChange={setAutoplayEnabled} />
              </div>
            </div>
            <div className="space-y-2">
              {upNext.slice(0, 6).map((s) => (
                <div key={s.id} className="w-full flex items-center gap-3 py-1.5">
                  <button onClick={() => navigate(`/song/${s.id}`)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
                    <img src={s.cover_url || '/placeholder.svg'} alt={s.title} className="w-11 h-11 rounded-md object-cover" />
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-semibold truncate">{s.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{s.artist}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{formatTime(s.duration || 0)}</span>
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="p-1" aria-label="More"><MoreVertical className="h-4 w-4 text-muted-foreground" /></button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => playSong(s as any)}>
                        <Play className="h-4 w-4 mr-2" /> Play
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => { addToQueue(s as any); toast({ title: 'Added to queue' }); }}>
                        <ListMusic className="h-4 w-4 mr-2" /> Add to queue
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate(`/song/${s.id}`)}>
                        <ChevronDown className="h-4 w-4 mr-2 rotate-[-90deg]" /> Open
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>
          </div>

          {/* Vibe – similar-genre songs from other artists */}
          {vibeSongs.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3 px-1">
                <div>
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    Vibe
                  </h3>
                  <p className="text-[11px] text-muted-foreground">Similar-genre cuts from other artists</p>
                </div>
              </div>
              <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4">
                {vibeSongs.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => navigate(`/song/${v.id}`, { replace: true })}
                    className="flex-none w-32 text-left touch-feedback"
                  >
                    <div className="relative w-32 h-32 rounded-xl overflow-hidden mb-2 bg-muted">
                      <img src={v.cover_url || '/placeholder.svg'} alt={v.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
                      <span className="absolute bottom-1.5 left-1.5 text-[9px] uppercase tracking-wider font-bold text-primary bg-background/70 px-1.5 py-0.5 rounded">
                        {v.genre}
                      </span>
                    </div>
                    <p className="text-xs font-semibold truncate">{v.title}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{v.artist}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <section className="mt-6 bg-card/60 border border-border/30 rounded-2xl p-4">
            <h3 className="font-bold mb-3">Comments <span className="text-muted-foreground font-normal">({comments.length})</span></h3>
            {commentsError ? (
              <div className="space-y-2">
                <p className="text-sm text-destructive">{commentsError}</p>
                <Button variant="outline" size="sm" onClick={() => void loadComments()}>Try again</Button>
              </div>
            ) : commentsLoading ? (
              <p className="text-sm text-muted-foreground">Loading comments…</p>
            ) : (
              <CommentSection
                songId={song.id}
                comments={comments as any}
                onCommentAdded={loadComments}
                onCommentDeleted={loadComments}
              />
            )}
          </section>
        </div>
      ) : (
        <div className="px-6 py-10 text-center text-muted-foreground">
          <p className="text-sm">Lyrics not available for this song yet.</p>
        </div>
      )}

      <MobileBottomNav />
      <PlaylistSelector
        isOpen={showPlaylistSelector}
        onClose={() => setShowPlaylistSelector(false)}
        songId={song.id}
      />
    </div>
  );
};

export default SongPlay;
