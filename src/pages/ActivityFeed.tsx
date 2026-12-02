import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useAudio } from '@/contexts/AudioContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { Heart, MessageCircle, Gift, Plus, Volume2, VolumeX, Trash2, Send, Coins, X, Play, Music2, Eye, Search } from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import SongPickerSheet, { PickerSong } from '@/components/SongPickerSheet';
import { useUnifiedSearch } from '@/hooks/useUnifiedSearch';
import { captureFirstFrame } from '@/lib/videoThumbnail';
import { MAX_REEL_SIZE_BYTES, validateReelFile } from '@/lib/reelValidation';

const isImageUrl = (u?: string | null) => !!u && /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(u);

interface Video {
  id: string; user_id: string;
  video_url: string; thumbnail_url: string | null;
  caption: string | null; duration: number;
  like_count: number; comment_count: number; gift_count: number; coins_earned: number;
  view_count?: number;
  created_at: string;
  audio_song_id?: string | null;
  video_volume?: number | null;
  song_volume?: number | null;
  song?: { title: string; artist: string | null; audio_url: string | null } | null;
  profile?: { artist_name: string | null; username: string | null; avatar_url: string | null };
  liked_by_me?: boolean;
}
interface GiftItem { id: string; name: string; emoji: string; price: number; }
interface Comment { id: string; user_id: string; content: string; created_at: string; profile?: { artist_name: string | null; username: string | null; avatar_url: string | null }; }


const ActivityFeed = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const isVerified = !!profile?.is_verified;
  const { isPlaying: musicPlaying, togglePlay: toggleMusic } = useAudio();
  const { query, setQuery } = useUnifiedSearch();
  const [videos, setVideos] = useState<Video[]>([]);
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [showComments, setShowComments] = useState<string | null>(null);
  const [showGifts, setShowGifts] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const slideRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const songAudioRef = useRef<HTMLAudioElement | null>(null);
  const wasMusicPlaying = useRef(false);


  useEffect(() => { load(); }, [user?.id]);

  const load = async () => {
    setLoading(true);
    const [{ data: vids }, { data: g }] = await Promise.all([
      supabase
        .from('video_posts')
        .select('*')
        .or('is_libtube.eq.false,is_libtube.is.null')
        .lte('duration', 60)
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('gift_catalog').select('id, name, emoji, price').eq('is_active', true).order('position'),
    ]);
    setGifts(g || []);
    if (!vids) { setLoading(false); return; }
    const userIds = [...new Set(vids.map(v => v.user_id))];
    const songIds = [...new Set(vids.map((v: any) => v.audio_song_id).filter(Boolean))] as string[];
    const [{ data: profiles }, likes, songsRes] = await Promise.all([
      supabase.from('profiles').select('id, artist_name, username, avatar_url').in('id', userIds),
      user ? supabase.from('video_likes').select('video_id').eq('user_id', user.id).in('video_id', vids.map(v => v.id)) : Promise.resolve({ data: [] as any[] }),
      songIds.length > 0 ? supabase.from('songs').select('id, title, artist, audio_url').in('id', songIds) : Promise.resolve({ data: [] as any[] }),
    ]);
    const pmap = new Map((profiles || []).map(p => [p.id, p]));
    const smap = new Map(((songsRes as any).data || []).map((s: any) => [s.id, s]));
    const lset = new Set((likes.data || []).map((l: any) => l.video_id));
    setVideos(vids.map((v: any) => ({
      ...v,
      profile: pmap.get(v.user_id),
      song: v.audio_song_id ? smap.get(v.audio_song_id) || null : null,
      liked_by_me: lset.has(v.id),
    })));
    setLoading(false);
  };

  // Pause background music when entering feed; resume on leave if it was playing
  useEffect(() => {
    wasMusicPlaying.current = musicPlaying;
    if (musicPlaying) toggleMusic();
    return () => {
      if (wasMusicPlaying.current && !musicPlaying) toggleMusic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Realtime: refresh on likes/comments/gifts changes
  useEffect(() => {
    const ch = supabase
      .channel('feed-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'video_likes' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'video_comments' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'video_gifts' }, () => load())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'video_posts' }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // IntersectionObserver: only the most-visible reel plays
  useEffect(() => {
    if (!videos.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        let best: { id: string; ratio: number } | null = null;
        entries.forEach(e => {
          const id = (e.target as HTMLElement).dataset.id!;
          if (e.intersectionRatio > (best?.ratio ?? 0)) best = { id, ratio: e.intersectionRatio };
        });
        if (best && best.ratio > 0.6) setActiveId(best.id);
      },
      { threshold: [0, 0.3, 0.6, 0.9], root: containerRef.current }
    );
    Object.entries(slideRefs.current).forEach(([id, el]) => {
      if (el) {
        el.dataset.id = id;
        observer.observe(el);
      }
    });
    return () => observer.disconnect();
  }, [videos]);

  // Play active video + paired song audio, hard-pause others, keep them in lock-step
  useEffect(() => {
    // tear down previous song audio
    if (songAudioRef.current) {
      songAudioRef.current.pause();
      songAudioRef.current.src = '';
      songAudioRef.current = null;
    }

    const active = videos.find(x => x.id === activeId);
    const isImage = isImageUrl(active?.video_url);
    const hasSong = !!(active?.audio_song_id && active?.song?.audio_url);
    const vVol = hasSong ? Number(active?.video_volume ?? 0) : 1;
    const sVol = hasSong ? Number(active?.song_volume ?? 1) : 1;

    // Pause every other video
    Object.entries(videoRefs.current).forEach(([id, el]) => {
      if (!el) return;
      if (id !== activeId && !el.paused) el.pause();
      if (id !== activeId) el.muted = true;
    });

    const activeEl = activeId ? videoRefs.current[activeId] : null;
    if (activeEl && !isImage) {
      activeEl.muted = muted || (hasSong && vVol === 0);
      activeEl.volume = hasSong ? vVol : 1;
      const tryPlay = () => activeEl.play().catch(() => {});
      if (activeEl.readyState >= 2) tryPlay();
      else activeEl.addEventListener('canplay', tryPlay, { once: true });
    }

    let cleanupSync: (() => void) | undefined;
    if (hasSong && active?.song?.audio_url) {
      const a = new Audio(active.song.audio_url);
      a.crossOrigin = 'anonymous';
      a.loop = !isImage; // for images, end naturally with video pause
      a.volume = muted ? 0 : sVol;
      songAudioRef.current = a;

      // For image reels: just start the song (and let user pause manually with mute / re-tap)
      if (isImage) {
        if (!muted) {
          const start = () => a.play().catch(() => {});
          if (a.readyState >= 2) start(); else a.addEventListener('canplay', start, { once: true });
        }
      } else if (activeEl) {
        // Mirror video events to the song
        const onPlay = () => { if (!muted) a.play().catch(() => {}); };
        const onPause = () => a.pause();
        const onEnded = () => {
          a.pause();
          a.currentTime = 0;
          // Reward 0.20 coin to creator on full reel play-through (server-side self-guard)
          supabase.rpc('reward_video_play' as any, { p_video_id: activeId }).then(() => {});
        };
        const onSeeked = () => { /* keep song free-running */ };
        activeEl.addEventListener('play', onPlay);
        activeEl.addEventListener('pause', onPause);
        activeEl.addEventListener('ended', onEnded);
        activeEl.addEventListener('seeked', onSeeked);
        if (!activeEl.paused && !muted) {
          const start = () => a.play().catch(() => {});
          if (a.readyState >= 2) start(); else a.addEventListener('canplay', start, { once: true });
        }
        cleanupSync = () => {
          activeEl.removeEventListener('play', onPlay);
          activeEl.removeEventListener('pause', onPause);
          activeEl.removeEventListener('ended', onEnded);
          activeEl.removeEventListener('seeked', onSeeked);
        };
      }
    }

    return () => {
      cleanupSync?.();
      if (songAudioRef.current) {
        songAudioRef.current.pause();
        songAudioRef.current.src = '';
        songAudioRef.current = null;
      }
    };
  }, [activeId, muted, videos]);

  // Reel view counting: count a view only after 30s of cumulative playback
  // (or, for images, 30s of being the active slide)
  useEffect(() => {
    if (!activeId) return;
    const active = videos.find(x => x.id === activeId);
    if (!active) return;
    const isImage = isImageUrl(active.video_url);
    const el = videoRefs.current[activeId];
    let watched = 0;
    let last = 0;
    let counted = false;
    let imgInterval: number | undefined;

    const bump = () => {
      counted = true;
      supabase.rpc('increment_video_view' as any, { p_video_id: activeId }).then(() => {});
      setVideos(prev => prev.map(x => x.id === activeId ? { ...x, view_count: (x.view_count || 0) + 1 } : x));
      // Reward 0.20 coin to creator (self-play guarded server-side)
      supabase.rpc('reward_video_play' as any, { p_video_id: activeId }).then(() => {});
    };

    if (isImage) {
      // Image reel: count after 30s while it's the active slide
      imgInterval = window.setInterval(() => {
        watched += 1;
        if (!counted && watched >= 30) { bump(); window.clearInterval(imgInterval); }
      }, 1000);
    } else if (el) {
      const onTime = () => {
        const now = el.currentTime;
        const dt = now - last;
        last = now;
        if (!el.paused && dt > 0 && dt < 1.5) watched += dt;
        if (!counted && watched >= 30) bump();
      };
      const onPlay = () => { last = el.currentTime; };
      el.addEventListener('timeupdate', onTime);
      el.addEventListener('play', onPlay);
      el.addEventListener('seeking', onPlay);
      return () => {
        el.removeEventListener('timeupdate', onTime);
        el.removeEventListener('play', onPlay);
        el.removeEventListener('seeking', onPlay);
      };
    }
    return () => { if (imgInterval) window.clearInterval(imgInterval); };
  }, [activeId, videos]);


  const toggleLike = async (v: Video) => {
    if (!user) { toast.error('Log in first'); return; }
    if (v.liked_by_me) {
      await supabase.from('video_likes').delete().eq('video_id', v.id).eq('user_id', user.id);
      setVideos(prev => prev.map(x => x.id === v.id ? { ...x, liked_by_me: false, like_count: Math.max(0, x.like_count - 1) } : x));
    } else {
      await supabase.from('video_likes').insert({ video_id: v.id, user_id: user.id });
      setVideos(prev => prev.map(x => x.id === v.id ? { ...x, liked_by_me: true, like_count: x.like_count + 1 } : x));
    }
  };

  const removeVideo = async (v: Video) => {
    if (!confirm('Delete this video?')) return;
    await supabase.from('video_posts').delete().eq('id', v.id);
    setVideos(prev => prev.filter(x => x.id !== v.id));
    toast.success('Deleted');
  };

  const handleUploadClick = () => {
    if (!isVerified) {
      toast.error('Only verified creators can post reels. Apply for verification first.');
      navigate('/creator/verify');
      return;
    }
    setShowUpload(true);
  };

  const q = query.trim().toLowerCase();
  const filteredVideos = q
    ? videos.filter(v =>
        (v.caption || '').toLowerCase().includes(q) ||
        (v.song?.title || '').toLowerCase().includes(q) ||
        (v.song?.artist || '').toLowerCase().includes(q) ||
        (v.profile?.artist_name || '').toLowerCase().includes(q) ||
        (v.profile?.username || '').toLowerCase().includes(q))
    : videos;

  return (
    <div className="h-dvh overflow-hidden bg-black">
      {/* Transparent controls float over the full-screen reel */}
      <div className="fixed inset-x-0 top-0 z-50 px-3 pt-safe pb-2 pointer-events-none">
        <div className="relative mx-auto mt-2 flex max-w-md items-center gap-2 pointer-events-auto">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/70" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reels, songs, creators…"
              aria-label="Search reels, songs, and creators"
              className="w-full bg-transparent border border-white/30 text-white placeholder:text-white/70 rounded-full pl-10 pr-9 py-2 text-sm focus:outline-none focus:border-white/70"
            />
            {query && (
              <button onClick={() => setQuery('')} aria-label="Clear" className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full flex items-center justify-center text-white/70 hover:text-white">✕</button>
            )}
          </div>
          {user && (
            <Button
              type="button"
              size="icon"
              onClick={handleUploadClick}
              title={isVerified ? 'Post a reel' : 'Verification required'}
              aria-label="Upload a reel"
              variant="ghost"
              className="h-10 w-10 shrink-0 rounded-full border border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Plus className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex h-dvh items-center justify-center text-white/60">Loading...</div>
      ) : filteredVideos.length === 0 ? (
        <div className="flex h-dvh flex-col items-center justify-center px-6 text-center text-white/60">
          <Play className="w-16 h-16 mb-3 opacity-30" />
          <p className="font-semibold mb-1">{q ? `No reels match “${query}”` : 'No videos yet'}</p>
          {!q && <p className="text-sm">Be the first to share a 40-second clip!</p>}
          {user && !q && isVerified && <Button onClick={handleUploadClick} className="mt-4 gap-1.5"><Plus className="w-4 h-4" /> Upload video</Button>}
          {user && !q && !isVerified && <p className="text-xs mt-3 opacity-70">Verified creators only — apply in your profile.</p>}
        </div>
      ) : (
        <div
          ref={containerRef}
          className="h-dvh overflow-y-scroll snap-y snap-mandatory"
          style={{ scrollSnapType: 'y mandatory' }}
        >
          {filteredVideos.map((v) => {
            const isImg = isImageUrl(v.video_url);
            return (
            <div
              key={v.id}
              ref={(el) => { slideRefs.current[v.id] = el; }}
              className="relative flex h-dvh snap-start items-center justify-center bg-black"
            >
              {isImg ? (
                <img
                  src={v.video_url}
                  alt={v.caption || 'reel'}
                  className="absolute inset-0 w-full h-full object-cover"
                  onClick={() => {
                    const a = songAudioRef.current; if (!a) return;
                    a.paused ? a.play().catch(() => {}) : a.pause();
                  }}
                />
              ) : (
                <video
                  ref={(el) => { videoRefs.current[v.id] = el; }}
                  src={v.video_url}
                  poster={v.thumbnail_url || undefined}
                  className="absolute inset-0 w-full h-full object-cover"
                  playsInline
                  loop
                  muted={muted}
                  preload="metadata"
                  onClick={() => {
                    const el = videoRefs.current[v.id]; if (!el) return;
                    el.paused ? el.play() : el.pause();
                  }}
                />
              )}
              {/* Mute toggle */}
              <button
                onClick={() => setMuted(m => !m)}
                className="absolute right-3 top-20 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {/* Right action rail */}
              <div className="absolute right-2 bottom-24 flex flex-col items-center gap-3 text-white">
                <button onClick={() => toggleLike(v)} className="flex flex-col items-center active:scale-95">
                  <div className={`w-9 h-9 rounded-full ${v.liked_by_me ? 'bg-red-500' : 'bg-black/50'} backdrop-blur flex items-center justify-center`}>
                    <Heart className={`w-4 h-4 ${v.liked_by_me ? 'fill-white' : ''}`} />
                  </div>
                  <span className="text-[10px] font-bold mt-0.5">{v.like_count}</span>
                </button>
                <button onClick={() => setShowComments(v.id)} className="flex flex-col items-center active:scale-95">
                  <div className="w-9 h-9 rounded-full bg-black/50 backdrop-blur flex items-center justify-center">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold mt-0.5">{v.comment_count}</span>
                </button>
                <button onClick={() => setShowGifts(v.id)} className="flex flex-col items-center active:scale-95">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
                    <Gift className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold mt-0.5">{v.gift_count}</span>
                </button>
                <div className="flex flex-col items-center">
                  <div className="w-9 h-9 rounded-full bg-black/50 backdrop-blur flex items-center justify-center">
                    <Eye className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold mt-0.5">{v.view_count || 0}</span>
                </div>
                {user?.id === v.user_id && (
                  <button onClick={() => removeVideo(v)} className="w-9 h-9 rounded-full bg-black/50 backdrop-blur flex items-center justify-center">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Bottom info */}
              <div className="absolute left-0 right-16 bottom-6 px-4 text-white">
                <div className="flex items-center gap-2 mb-2">
                  <img src={v.profile?.avatar_url || '/placeholder.svg'} className="w-9 h-9 rounded-full object-cover ring-2 ring-white" alt="" />
                  <div>
                    <p className="text-sm font-bold">{v.profile?.artist_name || v.profile?.username || 'Artist'}</p>
                    <p className="text-[10px] opacity-70">{formatDistanceToNow(new Date(v.created_at), { addSuffix: true })}</p>
                  </div>
                </div>
                {v.caption && <p className="text-sm mb-1 line-clamp-3">{v.caption}</p>}
                {v.song && (
                  <div className="relative inline-block mb-1 max-w-full reel-song-glow">
                    <span aria-hidden className="reel-song-glow__ring" />
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); if (v.audio_song_id) navigate(`/song/${v.audio_song_id}`); }}
                      className="relative z-10 text-xs flex items-center gap-1.5 max-w-full active:scale-95 transition-transform bg-black/60 backdrop-blur px-2.5 py-1 rounded-full"
                    >
                      <Music2 className="w-3 h-3 shrink-0" />
                      <span className="truncate underline-offset-2 hover:underline">{v.song.title}{v.song.artist ? ` — ${v.song.artist}` : ''}</span>
                    </button>
                  </div>
                )}
                {Number(v.coins_earned) > 0 && (
                  <p className="text-xs flex items-center gap-1 text-yellow-300 font-semibold">
                    <Coins className="w-3 h-3" /> {Number(v.coins_earned).toFixed(0)} coins earned
                  </p>
                )}
              </div>
            </div>
            );
          })}
        </div>
      )}

      <UploadVideoDialog open={showUpload} onClose={() => setShowUpload(false)} userId={user?.id} onUploaded={load} />
      <CommentsSheet open={!!showComments} videoId={showComments} onClose={() => setShowComments(null)} userId={user?.id} onChange={load} />
      <GiftsSheet open={!!showGifts} videoId={showGifts} onClose={() => setShowGifts(null)} gifts={gifts} userId={user?.id} onSent={load} />

    </div>
  );
};

/* ======= Upload Dialog ======= */
function UploadVideoDialog({ open, onClose, userId, onUploaded }: { open: boolean; onClose: () => void; userId?: string; onUploaded: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [duration, setDuration] = useState(0);
  const [durationReady, setDurationReady] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedSong, setSelectedSong] = useState<PickerSong | null>(null);
  const [videoVolume, setVideoVolume] = useState(1);
  const [songVolume, setSongVolume] = useState(1);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);

  const isImg = !!file && file.type.startsWith('image/');

  const handleFile = (f: File | null) => {
    setFile(null); setDuration(0); setDurationReady(false); setPreviewUrl(null);
    if (!f) return;
    const isVideo = f.type.startsWith('video/');
    const isImage = f.type.startsWith('image/');
    if (!isVideo && !isImage) {
      toast.error('Only video or image files can be posted as reels');
      return;
    }
    if (validateReelFile(f, 0) === 'file_size') {
      toast.error('Reels must be 50 MB or smaller');
      return;
    }
    setFile(f);
    const url = URL.createObjectURL(f);
    setPreviewUrl(url);
    if (isVideo) {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () => {
        if (!Number.isFinite(v.duration)) {
          toast.error('Could not read the video length');
          return;
        }
        const roundedDuration = Math.ceil(v.duration);
        setDuration(roundedDuration);
        setDurationReady(true);
      };
      v.onerror = () => toast.error('Could not read the video length');
      v.src = url;
    } else {
      // image reels default to 0 (still photo)
      setDuration(0);
      setDurationReady(true);
    }
  };

  // Sync mixer to preview elements
  useEffect(() => {
    if (previewVideoRef.current) {
      previewVideoRef.current.volume = videoVolume;
      previewVideoRef.current.muted = videoVolume === 0;
    }
    if (previewAudioRef.current) previewAudioRef.current.volume = songVolume;
  }, [videoVolume, songVolume, isPreviewing]);

  const togglePreview = () => {
    const v = previewVideoRef.current;
    const a = previewAudioRef.current;
    if (!v) return;
    if (isPreviewing) {
      v.pause(); a?.pause();
      setIsPreviewing(false);
    } else {
      v.currentTime = 0;
      if (a) { a.currentTime = 0; a.loop = true; }
      v.play().catch(() => {});
      a?.play().catch(() => {});
      setIsPreviewing(true);
    }
  };

  // Pause preview when closing
  useEffect(() => {
    if (!open) {
      previewVideoRef.current?.pause();
      previewAudioRef.current?.pause();
      setIsPreviewing(false);
    }
  }, [open]);

  const upload = async () => {
    if (!userId || !file) { toast.error('Pick a video or image'); return; }
    const isVid = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVid && !isImage) { toast.error('Only video or image files can be posted as reels'); return; }
    if (!durationReady) { toast.error('Wait for the video length to finish checking'); return; }
    const validationError = validateReelFile(file, duration);
    if (validationError === 'file_size') { toast.error('Reels must be 50 MB or smaller'); return; }
    if (validationError === 'duration') { toast.error('Reels must be 60 seconds or less'); return; }
    if (validationError === 'file_type') { toast.error('Only video or image files can be posted as reels'); return; }
    setUploading(true);
    try {
      const path = `${userId}/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from('videos').upload(path, file, { contentType: file.type });
      if (upErr) throw upErr;
      const url = supabase.storage.from('videos').getPublicUrl(path).data.publicUrl;

      // Auto-generate a poster frame so reels always show a thumbnail on
      // leaderboards and grid views — falls back silently on failure.
      let thumbnailUrl: string | null = null;
      try {
        if (isVid) {
          const thumb = await captureFirstFrame(file);
          if (thumb) {
            const tPath = `${userId}/thumb-${Date.now()}.jpg`;
            const { error: tErr } = await supabase.storage.from('videos').upload(tPath, thumb, { contentType: 'image/jpeg' });
            if (!tErr) thumbnailUrl = supabase.storage.from('videos').getPublicUrl(tPath).data.publicUrl;
          }
        } else if (isImage) {
          thumbnailUrl = url; // image reels: the image IS the thumbnail
        }
      } catch (e) { console.warn('[reel-thumb]', e); }

      const { error } = await supabase.from('video_posts').insert({
        user_id: userId,
        video_url: url,
        thumbnail_url: thumbnailUrl,
        caption: caption || null,
        duration,
        is_libtube: false,
        audio_song_id: selectedSong?.id || null,
        video_volume: selectedSong ? videoVolume : 1,
        song_volume: selectedSong ? songVolume : 1,
      } as any);
      if (error) throw error;
      toast.success('Posted!');
      setFile(null); setCaption(''); setDuration(0); setDurationReady(false); setSelectedSong(null);
      setPreviewUrl(null); setVideoVolume(1); setSongVolume(1);
      onClose(); onUploaded();
    } catch (e: any) {
      toast.error(e.message || 'Upload failed');
    } finally { setUploading(false); }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="bg-card max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Post a 60s reel</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Video or image · up to 60 seconds and 50 MB</Label>
              <Input type="file" accept="video/mp4,video/webm,video/quicktime,video/*,image/*" onChange={e => handleFile(e.target.files?.[0] || null)} />
              {file && !durationReady && !isImg && <p className="text-xs mt-1 text-muted-foreground">Checking video length…</p>}
              {duration > 0 && <p className={`text-xs mt-1 ${duration > 60 ? 'text-destructive' : 'text-muted-foreground'}`}>{duration}s {duration > 60 && '— too long for Reels!'}</p>}
              {isImg && <p className="text-xs mt-1 text-muted-foreground">Image reel — add a song to play with it.</p>}
            </div>

            {previewUrl && (
              <div className="rounded-lg overflow-hidden bg-black relative">
                {isImg ? (
                  <img src={previewUrl} alt="preview" className="w-full aspect-[9/16] max-h-72 object-contain bg-black" />
                ) : (
                  <video
                    ref={previewVideoRef}
                    src={previewUrl}
                    className="w-full aspect-[9/16] max-h-72 object-contain bg-black"
                    playsInline
                    loop
                  />
                )}
                {selectedSong?.audio_url && (
                  <audio ref={previewAudioRef} src={selectedSong.audio_url} preload="metadata" />
                )}
                {!isImg && (
                  <button
                    type="button"
                    onClick={togglePreview}
                    className="absolute inset-0 flex items-center justify-center text-white bg-black/0 active:bg-black/20"
                  >
                    {!isPreviewing && <Play className="w-12 h-12 opacity-90" />}
                  </button>
                )}
              </div>
            )}

            <div>
              <Label>Add song (optional)</Label>
              {selectedSong ? (
                <div className="flex items-center gap-2 p-2 rounded-lg border border-border/40 bg-background">
                  <Music2 className="h-4 w-4 text-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{selectedSong.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{selectedSong.artist}</p>
                  </div>
                  <button onClick={() => setSelectedSong(null)} aria-label="Remove song" className="text-muted-foreground hover:text-destructive">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Button type="button" variant="outline" onClick={() => setPickerOpen(true)} className="w-full gap-2">
                  <Music2 className="h-4 w-4" /> Add song
                </Button>
              )}
            </div>

            {selectedSong && (
              <div className="space-y-3 p-3 rounded-lg bg-background border border-border/30">
                <p className="text-xs font-semibold text-muted-foreground">Mix audio</p>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span>Original video sound</span>
                    <span className="tabular-nums text-muted-foreground">{Math.round(videoVolume * 100)}%</span>
                  </div>
                  <Slider value={[videoVolume * 100]} onValueChange={(v) => setVideoVolume(v[0] / 100)} max={100} step={1} />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span>Selected song</span>
                    <span className="tabular-nums text-muted-foreground">{Math.round(songVolume * 100)}%</span>
                  </div>
                  <Slider value={[songVolume * 100]} onValueChange={(v) => setSongVolume(v[0] / 100)} max={100} step={1} />
                </div>
                <p className="text-[10px] text-muted-foreground">Tap the preview above to hear the mix before posting.</p>
              </div>
            )}

            <div>
              <Label>Caption</Label>
              <Textarea placeholder="What's this reel about?" value={caption} onChange={e => setCaption(e.target.value)} rows={2} maxLength={200} />
            </div>
            <Button onClick={upload} disabled={uploading || !file || !durationReady || (file.size > MAX_REEL_SIZE_BYTES) || (duration > 60)} className="w-full">
              {uploading ? 'Uploading...' : 'Post Reel'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <SongPickerSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(s) => setSelectedSong(s)}
      />
    </>
  );
}


/* ======= Comments Sheet ======= */
function CommentsSheet({ open, videoId, onClose, userId, onChange }: { open: boolean; videoId: string | null; onClose: () => void; userId?: string; onChange: () => void }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!videoId) return;
    setLoading(true);
    const { data } = await supabase.from('video_comments').select('*').eq('video_id', videoId).order('created_at', { ascending: false }).limit(100);
    if (!data) { setLoading(false); return; }
    const ids = [...new Set(data.map(d => d.user_id))];
    const { data: profiles } = await supabase.from('profiles').select('id, artist_name, username, avatar_url').in('id', ids);
    const pmap = new Map((profiles || []).map(p => [p.id, p]));
    setComments(data.map(c => ({ ...c, profile: pmap.get(c.user_id) })));
    setLoading(false);
  }, [videoId]);

  useEffect(() => { if (open) load(); }, [open, load]);

  const send = async () => {
    if (!userId) { toast.error('Log in first'); return; }
    if (!text.trim() || !videoId) return;
    const { error } = await supabase.from('video_comments').insert({ video_id: videoId, user_id: userId, content: text.trim() });
    if (error) { toast.error('Failed'); return; }
    setText(''); load(); onChange();
  };

  const remove = async (id: string) => {
    await supabase.from('video_comments').delete().eq('id', id);
    load(); onChange();
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="bottom" className="h-[70vh] rounded-t-3xl p-0 flex flex-col">
        <SheetHeader className="px-4 py-3 border-b"><SheetTitle>Comments</SheetTitle></SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {loading ? <p className="text-sm text-muted-foreground">Loading...</p> :
           comments.length === 0 ? <p className="text-sm text-center text-muted-foreground py-8">Be the first to comment</p> :
           comments.map(c => (
            <div key={c.id} className="flex gap-2">
              <img src={c.profile?.avatar_url || '/placeholder.svg'} className="w-8 h-8 rounded-full object-cover" alt="" />
              <div className="flex-1">
                <p className="text-xs font-semibold">{c.profile?.artist_name || c.profile?.username || 'User'}</p>
                <p className="text-sm">{c.content}</p>
                <p className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</p>
              </div>
              {c.user_id === userId && (
                <button onClick={() => remove(c.id)} className="text-muted-foreground"><X className="w-4 h-4" /></button>
              )}
            </div>
          ))}
        </div>
        <div className="border-t p-3 flex gap-2">
          <Input placeholder="Add a comment..." value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} />
          <Button size="icon" onClick={send}><Send className="w-4 h-4" /></Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ======= Gifts Sheet ======= */
function GiftsSheet({ open, videoId, onClose, gifts, userId, onSent }: { open: boolean; videoId: string | null; onClose: () => void; gifts: GiftItem[]; userId?: string; onSent: () => void }) {
  const [sending, setSending] = useState<string | null>(null);

  const send = async (g: GiftItem) => {
    if (!userId) { toast.error('Log in first'); return; }
    if (!videoId) return;
    setSending(g.id);
    try {
      const { error } = await supabase.rpc('send_video_gift', { p_video_id: videoId, p_gift_id: g.id, p_message: null });
      if (error) throw error;
      toast.success(`Sent ${g.emoji} ${g.name}!`);
      onSent(); onClose();
    } catch (e: any) {
      toast.error(e.message || 'Failed to send gift');
    } finally { setSending(null); }
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="bottom" className="rounded-t-3xl">
        <SheetHeader><SheetTitle className="flex items-center gap-2"><Gift className="w-5 h-5 text-yellow-500" /> Send a gift</SheetTitle></SheetHeader>
        <div className="grid grid-cols-3 gap-3 mt-4">
          {gifts.map(g => (
            <button
              key={g.id}
              onClick={() => send(g)}
              disabled={!!sending}
              className="flex flex-col items-center gap-1 p-3 rounded-2xl bg-muted/40 hover:bg-muted active:scale-95 transition disabled:opacity-50"
            >
              <span className="text-3xl">{g.emoji}</span>
              <span className="text-xs font-semibold">{g.name}</span>
              <span className="text-[10px] text-yellow-600 dark:text-yellow-500 font-bold flex items-center gap-0.5">
                <Coins className="w-3 h-3" /> {Number(g.price).toFixed(0)}
              </span>
            </button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default ActivityFeed;
