import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowLeft, ThumbsUp, ThumbsDown, Share2, MoreHorizontal, Heart, Bookmark,
  Play, Volume2, VolumeX, Maximize, Settings, ChevronDown, BadgeCheck, Send,
  Cast, Coins, MoreVertical,
} from 'lucide-react';
import BookmarkVideoButton from '@/components/BookmarkVideoButton';
import Hls from 'hls.js';

interface Video {
  id: string;
  user_id: string;
  video_url: string;
  thumbnail_url: string | null;
  title: string | null;
  description: string | null;
  caption: string | null;
  duration: number | null;
  view_count: number;
  like_count: number;
  dislike_count: number;
  gift_count: number;
  coins_earned: number;
  created_at: string;
  profiles?: { id: string; username: string | null; full_name: string | null; avatar_url: string | null; is_verified: boolean | null } | null;
}

interface Comment {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  profiles?: { username: string | null; full_name: string | null; avatar_url: string | null } | null;
}

const fmtTime = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
};
const fmtCount = (n: number) => {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return `${n || 0}`;
};

export default function LibTubeVideo() {
  const { videoId } = useParams<{ videoId: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const [video, setVideo] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [recommended, setRecommended] = useState<Video[]>([]);
  const [subscribers, setSubscribers] = useState<number>(0);
  const [subscribed, setSubscribed] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  // Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [showControls, setShowControls] = useState(true);

  useEffect(() => {
    if (!videoId) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  // Count view after 30s + reward creator
  useEffect(() => {
    const el = videoElRef.current;
    if (!el || !videoId) return;
    let watched = 0;
    let last = 0;
    let counted = false;
    const onTime = () => {
      const now = el.currentTime;
      const dt = now - last;
      last = now;
      setCurrentTime(now);
      if (!el.paused && dt > 0 && dt < 1.5) watched += dt;
      if (!counted && watched >= 30) {
        counted = true;
        supabase.rpc('increment_video_view' as any, { p_video_id: videoId }).then(() => {});
        supabase.rpc('reward_video_play' as any, { p_video_id: videoId }).then(() => {});
      }
    };
    const onPlay = () => { last = el.currentTime; setIsPlaying(true); };
    const onPause = () => setIsPlaying(false);
    const onLoaded = () => setDur(el.duration || 0);
    el.addEventListener('timeupdate', onTime);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('loadedmetadata', onLoaded);
    el.addEventListener('seeking', onPlay);
    return () => {
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('loadedmetadata', onLoaded);
      el.removeEventListener('seeking', onPlay);
    };
  }, [videoId, video?.video_url]);

  useEffect(() => {
    const el = videoElRef.current;
    const src = video?.video_url;
    if (!el || !src) return;
    const isHls = src.includes('.m3u8') || src.includes('format=m3u8');
    let hls: Hls | null = null;
    el.preload = 'metadata';
    el.src = '';
    if (isHls && Hls.isSupported()) {
      hls = new Hls({ enableWorker: true, maxBufferLength: 30, maxMaxBufferLength: 60 });
      hls.loadSource(src);
      hls.attachMedia(el);
    } else {
      el.src = src;
    }
    return () => {
      hls?.destroy();
      el.removeAttribute('src');
      el.load();
    };
  }, [video?.video_url]);

  const load = async () => {
    if (!videoId) return;
    setLoading(true);
    const [vRes, cRes, lkRes, dkRes] = await Promise.all([
      supabase.from('video_posts')
        .select('id, user_id, video_url, thumbnail_url, title, description, caption, duration, view_count, like_count, dislike_count, gift_count, coins_earned, created_at')
        .eq('id', videoId).maybeSingle(),
      supabase.from('video_comments' as any)
        .select('id, user_id, content, created_at')
        .eq('video_id', videoId).order('created_at', { ascending: false }).limit(50),
      user ? supabase.from('video_likes' as any).select('id').eq('video_id', videoId).eq('user_id', user.id).maybeSingle() : Promise.resolve({ data: null } as any),
      user ? supabase.from('video_dislikes' as any).select('id').eq('video_id', videoId).eq('user_id', user.id).maybeSingle() : Promise.resolve({ data: null } as any),
    ]);
    const vid: any = vRes.data;
    if (vid) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url, is_verified')
        .eq('id', vid.user_id).maybeSingle();
      vid.profiles = prof;
      const { count } = await (supabase as any).from('followers').select('*', { count: 'exact', head: true }).eq('followed_id', vid.user_id);
      setSubscribers(count || 0);
      if (user) {
        const { data: sub } = await (supabase as any).from('followers').select('id').eq('follower_id', user.id).eq('followed_id', vid.user_id).maybeSingle();
        setSubscribed(!!sub);
      }
    }
    const commentList: any[] = (cRes.data as any) || [];
    const commentUserIds = Array.from(new Set(commentList.map((c) => c.user_id)));
    const { data: cProfs } = commentUserIds.length
      ? await supabase.from('profiles').select('id, username, full_name, avatar_url').in('id', commentUserIds)
      : { data: [] };
    const pMap = new Map((cProfs as any[] || []).map((p) => [p.id, p]));
    setVideo(vid);
    setComments(commentList.map((c) => ({ ...c, profiles: pMap.get(c.user_id) || null })));
    setLiked(!!lkRes.data);
    setDisliked(!!dkRes.data);
    setLoading(false);

    const { data: recs } = await supabase
      .from('video_posts')
      .select('id, user_id, video_url, thumbnail_url, title, caption, duration, view_count, like_count, dislike_count, gift_count, coins_earned, created_at')
      .eq('is_libtube', true)
      .neq('id', videoId)
      .order('view_count', { ascending: false })
      .limit(12);
    const recList = (recs as any[]) || [];
    if (recList.length) {
      const uids = Array.from(new Set(recList.map((r) => r.user_id)));
      const { data: rProfs } = await supabase
        .from('profiles').select('id, username, full_name, avatar_url, is_verified').in('id', uids);
      const rMap = new Map((rProfs as any[] || []).map((p) => [p.id, p]));
      setRecommended(recList.map((r) => ({ ...r, profiles: rMap.get(r.user_id) || null })));
    } else {
      setRecommended([]);
    }
  };

  const requireAuth = () => {
    if (!user) { navigate('/login'); return false; }
    return true;
  };

  const toggleLike = async () => {
    if (!requireAuth() || !videoId) return;
    if (disliked) await toggleDislike();
    if (liked) {
      await supabase.from('video_likes' as any).delete().eq('video_id', videoId).eq('user_id', user!.id);
      setLiked(false);
      setVideo((v) => v ? { ...v, like_count: Math.max(0, v.like_count - 1) } : v);
    } else {
      await supabase.from('video_likes' as any).insert({ video_id: videoId, user_id: user!.id });
      setLiked(true);
      setVideo((v) => v ? { ...v, like_count: v.like_count + 1 } : v);
    }
  };

  const toggleDislike = async () => {
    if (!requireAuth() || !videoId) return;
    if (liked) {
      await supabase.from('video_likes' as any).delete().eq('video_id', videoId).eq('user_id', user!.id);
      setLiked(false);
      setVideo((v) => v ? { ...v, like_count: Math.max(0, v.like_count - 1) } : v);
    }
    if (disliked) {
      await supabase.from('video_dislikes' as any).delete().eq('video_id', videoId).eq('user_id', user!.id);
      setDisliked(false);
      setVideo((v) => v ? { ...v, dislike_count: Math.max(0, v.dislike_count - 1) } : v);
    } else {
      await supabase.from('video_dislikes' as any).insert({ video_id: videoId, user_id: user!.id });
      setDisliked(true);
      setVideo((v) => v ? { ...v, dislike_count: v.dislike_count + 1 } : v);
    }
  };

  const toggleSubscribe = async () => {
    if (!requireAuth() || !video?.user_id) return;
    if (subscribed) {
      await (supabase as any).from('followers').delete().eq('follower_id', user!.id).eq('followed_id', video.user_id);
      setSubscribed(false);
      setSubscribers(s => Math.max(0, s - 1));
    } else {
      await (supabase as any).from('followers').insert({ follower_id: user!.id, followed_id: video.user_id });
      setSubscribed(true);
      setSubscribers(s => s + 1);
    }
  };

  const support = async () => {
    if (!requireAuth() || !videoId) return;
    const { data: gifts } = await supabase.from('gift_catalog' as any).select('id, price').eq('is_active', true).order('price', { ascending: true }).limit(1);
    const giftId = (gifts as any)?.[0]?.id;
    if (!giftId) { toast({ title: 'No gifts available', variant: 'destructive' }); return; }
    const { error } = await supabase.rpc('send_video_gift', { p_video_id: videoId, p_gift_id: giftId, p_message: null });
    if (error) { toast({ title: 'Support failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Support sent!' });
    load();
  };

  const postComment = async () => {
    if (!requireAuth() || !videoId || !commentText.trim()) return;
    const { error } = await supabase.from('video_comments' as any).insert({
      video_id: videoId, user_id: user!.id, content: commentText.trim(),
    });
    if (error) { toast({ title: 'Comment failed', description: error.message, variant: 'destructive' }); return; }
    setCommentText('');
    load();
  };

  const togglePlay = () => {
    const el = videoElRef.current;
    if (!el) return;
    if (el.paused) el.play(); else el.pause();
  };
  const toggleMute = () => {
    const el = videoElRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
  };
  const enterFullscreen = () => {
    const el = videoElRef.current as any;
    if (!el) return;
    (el.requestFullscreen || el.webkitEnterFullscreen)?.call(el);
  };
  const seekTo = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = videoElRef.current;
    if (!el || !dur) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    el.currentTime = pct * dur;
  };

  if (loading) return (
    <div className="min-h-screen bg-background p-4 space-y-3">
      <Skeleton className="aspect-video w-full rounded-xl" />
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
  if (!video) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Video not found</div>;

  const name = video.profiles?.full_name || video.profiles?.username || 'Creator';
  const progressPct = dur ? (currentTime / dur) * 100 : 0;

  return (
    <div className="min-h-screen bg-background pb-24 text-foreground">
      {/* Top bar */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border/20 px-2 h-11 flex items-center gap-1">
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center active:scale-95 flex-shrink-0"
          aria-label="Back"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
        </button>
        <div className="flex-1 min-w-0 flex items-baseline gap-1.5">
          <h1 className="text-[15px] font-extrabold leading-none truncate">Lib-Tube</h1>
          <p className="text-[9px] text-primary font-medium leading-none truncate">by L-Music</p>
        </div>
        <button className="w-9 h-9 rounded-full flex items-center justify-center active:scale-95 flex-shrink-0" aria-label="Cast">
          <Cast className="h-[18px] w-[18px]" />
        </button>
        <button className="w-9 h-9 -mr-1 rounded-full flex items-center justify-center active:scale-95 flex-shrink-0" aria-label="More">
          <MoreVertical className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* Video player */}
      <div className="relative bg-black aspect-video" onClick={() => setShowControls(s => !s)}>
        <video
          ref={videoElRef}
          poster={video.thumbnail_url || undefined}
          playsInline
          preload="metadata"
          className="w-full h-full object-contain bg-black"
        />
        {/* Quality pill top-left */}
        <div className="absolute top-3 left-3 flex items-center gap-1 h-8 px-3 rounded-full bg-black/60 text-white text-xs font-semibold">
          1080p <ChevronDown className="h-3 w-3" />
        </div>
        {/* Like + Save top-right */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); toggleLike(); }}
            className="w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center flex-col"
            aria-label="Like"
          >
            <Heart className={`h-4 w-4 ${liked ? 'fill-primary text-primary' : ''}`} />
          </button>
          <button
            onClick={(e) => e.stopPropagation()}
            className="w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center"
            aria-label="Save"
          >
            <Bookmark className="h-4 w-4" />
          </button>
        </div>
        {/* Center play/pause */}
        {(!isPlaying || showControls) && (
          <button
            onClick={(e) => { e.stopPropagation(); togglePlay(); }}
            className="absolute inset-0 m-auto h-16 w-16 rounded-full bg-black/50 ring-2 ring-primary text-white flex items-center justify-center active:scale-95"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            <Play className="h-7 w-7 fill-current ml-0.5" />
          </button>
        )}
        {/* Bottom controls */}
        <div className="absolute bottom-0 left-0 right-0 px-3 pb-3 pt-8 bg-gradient-to-t from-black/80 to-transparent">
          <div className="flex items-center justify-between text-white text-xs mb-2">
            <span className="font-mono">{fmtTime(currentTime)} / {fmtTime(dur)}</span>
            <div className="flex items-center gap-3">
              <button onClick={(e) => { e.stopPropagation(); toggleMute(); }} aria-label="Mute">
                {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <button onClick={(e) => { e.stopPropagation(); enterFullscreen(); }} aria-label="Fullscreen">
                <Maximize className="h-5 w-5" />
              </button>
              <button onClick={(e) => e.stopPropagation()} aria-label="Settings">
                <Settings className="h-5 w-5" />
              </button>
            </div>
          </div>
          {/* Progress bar */}
          <div
            onClick={(e) => { e.stopPropagation(); seekTo(e); }}
            className="relative h-1 rounded-full bg-white/25 cursor-pointer"
          >
            <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${progressPct}%` }} />
            <div
              className="absolute top-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-primary shadow"
              style={{ left: `calc(${progressPct}% - 6px)` }}
            />
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* Title + meta */}
        <div className="space-y-1">
          <h1 className="text-base font-extrabold leading-tight">{video.title || video.caption}</h1>
          <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span>{fmtCount(video.view_count)} views</span>
            <span>·</span>
            <span>{new Date(video.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            {video.description && (
              <>
                <span>·</span>
                {video.description.match(/#\w+/g)?.slice(0, 4).map(tag => (
                  <span key={tag} className="text-primary font-medium">{tag}</span>
                ))}
              </>
            )}
          </div>
        </div>

        {/* Channel row */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => video.profiles?.id && navigate(`/profile/${video.profiles.id}`)}
            className="flex items-center gap-2 flex-1 min-w-0"
          >
            <div className="w-9 h-9 rounded-full bg-muted overflow-hidden flex-shrink-0">
              {video.profiles?.avatar_url && <img src={video.profiles.avatar_url} alt="" className="w-full h-full object-cover" />}
            </div>
            <div className="text-left min-w-0 leading-tight">
              <p className="text-xs font-bold flex items-center gap-1 truncate">
                {name}
                {video.profiles?.is_verified && <BadgeCheck className="h-3 w-3 text-primary flex-shrink-0" />}
              </p>
              <p className="text-[10px] text-muted-foreground">{fmtCount(subscribers)} subscribers</p>
            </div>
          </button>
          <button
            onClick={toggleSubscribe}
            className={`h-8 px-4 rounded-full font-bold text-xs ${
              subscribed
                ? 'bg-card border border-border/60 text-foreground'
                : 'bg-primary text-primary-foreground'
            }`}
          >
            {subscribed ? 'Subscribed' : 'Subscribe'}
          </button>
        </div>

        {/* Action pill row */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <button
            onClick={toggleLike}
            className={`flex items-center gap-1 px-3 h-8 rounded-full bg-card border border-border/40 text-xs font-semibold ${liked ? 'text-primary' : ''}`}
          >
            <ThumbsUp className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} /> {video.like_count || 0}
          </button>
          <button
            onClick={toggleDislike}
            className={`flex items-center justify-center w-9 h-8 rounded-full bg-card border border-border/40 ${disliked ? 'text-primary' : ''}`}
            aria-label="Dislike"
          >
            <ThumbsDown className={`h-3.5 w-3.5 ${disliked ? 'fill-current' : ''}`} />
          </button>
          <button className="flex items-center gap-1 px-3 h-8 rounded-full bg-card border border-border/40 text-xs font-semibold">
            <Share2 className="h-3.5 w-3.5" /> Share
          </button>
          <button
            onClick={support}
            className="flex items-center gap-1 px-3 h-8 rounded-full bg-transparent border border-primary text-primary text-xs font-semibold"
          >
            <Coins className="h-3.5 w-3.5" /> Support
          </button>
          <button className="flex items-center gap-1 px-3 h-8 rounded-full bg-card border border-border/40 text-xs font-semibold">
            <MoreHorizontal className="h-3.5 w-3.5" />
          </button>
          <div className="flex-shrink-0"><BookmarkVideoButton videoId={video.id} /></div>
        </div>


        {/* Description card */}
        {video.description && (
          <div className="p-3 rounded-2xl bg-card border border-border/30">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-muted-foreground mb-1">{name.split(' ')[0] || 'You'}</p>
                <p className="text-sm line-clamp-2">
                  <span className="text-primary mr-1">▎</span>{video.description}
                </p>
              </div>
              <button className="text-xs font-bold text-primary flex items-center gap-1 flex-shrink-0">
                Show more <ChevronDown className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {/* Comments header */}
        <div className="pt-1 flex items-center justify-between">
          <h3 className="text-base font-extrabold flex items-center gap-2">
            Comments <span className="text-sm font-normal text-muted-foreground">{comments.length}</span>
          </h3>
          <button className="text-sm text-muted-foreground flex items-center gap-1">
            Latest <ChevronDown className="h-3 w-3" />
          </button>
        </div>

        {/* Empty state / first-comment card */}
        {comments.length === 0 ? (
          <div className="p-4 rounded-2xl bg-card border border-border/30 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center text-primary">
              💬
            </div>
            <div>
              <p className="text-sm font-bold">Be the first to comment</p>
              <p className="text-xs text-muted-foreground">Share your thoughts about this video.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {comments.slice(0, 5).map((c) => (
              <div key={c.id} className="flex gap-3">
                <div className="w-9 h-9 rounded-full bg-muted overflow-hidden flex-shrink-0">
                  {c.profiles?.avatar_url && <img src={c.profiles.avatar_url} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold">{c.profiles?.username || c.profiles?.full_name || 'User'}</p>
                  <p className="text-sm">{c.content}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* All comments input */}
        <div>
          <h4 className="text-sm font-extrabold mb-2">All comments</h4>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-muted overflow-hidden flex-shrink-0">
              {profile?.avatar_url && <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />}
            </div>
            <div className="flex-1 flex items-center gap-2 h-11 px-4 rounded-full bg-card border border-border/40">
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') postComment(); }}
                placeholder="Add a comment..."
                className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground"
                maxLength={500}
              />
            </div>
            <button
              onClick={postComment}
              disabled={!commentText.trim()}
              className="h-11 w-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50"
              aria-label="Send"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Up next */}
        {recommended.length > 0 && (
          <div className="pt-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold">Up next</h3>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Autoplay</span>
                <Switch checked={autoplay} onCheckedChange={setAutoplay} />
              </div>
            </div>
            <div className="space-y-3">
              {recommended.map((r) => {
                const rname = r.profiles?.full_name || r.profiles?.username || 'Creator';
                return (
                  <button
                    key={r.id}
                    onClick={() => navigate(`/libtube/${r.id}`)}
                    className="w-full flex gap-3 text-left active:scale-[0.99] transition"
                  >
                    <div className="relative w-36 aspect-video rounded-xl overflow-hidden bg-card flex-shrink-0">
                      {r.thumbnail_url ? (
                        <img src={r.thumbnail_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <video src={r.video_url} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                      )}
                      <Play className="absolute inset-0 m-auto h-6 w-6 text-white/80 drop-shadow" />
                      {r.duration ? (
                        <span className="absolute bottom-1 right-1 text-[10px] font-semibold bg-black/70 text-white px-1.5 py-0.5 rounded">
                          {fmtTime(r.duration)}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold line-clamp-2 leading-snug">{r.title || r.caption || 'Untitled'}</p>
                      <p className="text-xs text-muted-foreground mt-1">{rname}</p>
                      <p className="text-[11px] text-muted-foreground">{fmtCount(r.view_count)} views · {new Date(r.created_at).toLocaleDateString()}</p>
                    </div>
                    <button className="w-6 h-6 flex items-center justify-center text-muted-foreground flex-shrink-0" aria-label="More">
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
