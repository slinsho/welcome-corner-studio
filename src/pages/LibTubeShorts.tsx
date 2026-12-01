import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, Heart, MessageCircle, Share2, Music2, BadgeCheck, Play, Pause, Volume2, VolumeX } from 'lucide-react';
import MobileBottomNav from '@/components/MobileBottomNav';
import { toast } from 'sonner';
import { shareContent } from '@/lib/shareUtils';

interface Short {
  id: string;
  user_id: string;
  video_url: string;
  thumbnail_url: string | null;
  title: string | null;
  caption: string | null;
  duration: number | null;
  view_count: number;
  like_count: number;
  created_at: string;
  profiles?: { username: string | null; full_name: string | null; avatar_url: string | null; is_verified: boolean | null } | null;
}

const fmt = (n: number) => n >= 1_000_000 ? `${(n/1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n/1000).toFixed(1)}K` : `${n}`;

export default function LibTubeShorts() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [shorts, setShorts] = useState<Short[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const startId = params.get('start');

  useEffect(() => {
    (async () => {
      const { data } = await (supabase as any).from('video_posts')
        .select('id, user_id, video_url, thumbnail_url, title, caption, duration, view_count, like_count, created_at')
        .eq('is_short', true)
        .order('created_at', { ascending: false })
        .limit(50);
      const list: any[] = data || [];
      const uids = Array.from(new Set(list.map(v => v.user_id)));
      const { data: profs } = uids.length
        ? await supabase.from('profiles').select('id, username, full_name, avatar_url, is_verified').in('id', uids)
        : { data: [] };
      const pMap = new Map((profs as any[] || []).map(p => [p.id, p]));
      let ordered = list.map(v => ({ ...v, profiles: pMap.get(v.user_id) || null }));
      if (startId) {
        const idx = ordered.findIndex(v => v.id === startId);
        if (idx > 0) ordered = [ordered[idx], ...ordered.slice(0, idx), ...ordered.slice(idx + 1)];
      }
      setShorts(ordered);
      setLoading(false);
    })();
  }, [startId]);

  // Snap-scroll intersection observer to detect active video
  useEffect(() => {
    if (!containerRef.current || shorts.length === 0) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        const idx = Number((e.target as HTMLElement).dataset.idx);
        if (e.isIntersecting && e.intersectionRatio > 0.6) {
          setActiveIdx(idx);
        }
      });
    }, { threshold: [0, 0.6, 1], root: containerRef.current });
    containerRef.current.querySelectorAll('[data-idx]').forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [shorts]);

  // Play/pause videos based on active index
  useEffect(() => {
    videoRefs.current.forEach((v, i) => {
      if (!v) return;
      if (i === activeIdx && !paused) {
        v.muted = muted;
        v.play().catch(() => {});
      } else {
        v.pause();
        if (i !== activeIdx) v.currentTime = 0;
      }
    });
  }, [activeIdx, paused, muted, shorts]);

  const toggleLike = async (s: Short) => {
    if (!user) return toast.error('Log in to like');
    const { data: existing } = await supabase.from('video_likes').select('id').eq('video_id', s.id).eq('user_id', user.id).maybeSingle();
    if (existing) {
      await supabase.from('video_likes').delete().eq('id', existing.id);
    } else {
      await supabase.from('video_likes').insert({ video_id: s.id, user_id: user.id });
    }
    toast.success(existing ? 'Unliked' : 'Liked');
  };

  const share = (s: Short) => {
    shareContent({
      title: s.title || 'Lib-Tube Short',
      text: (s.title || 'Check out this Short') + ' on L-Music',
      url: `${window.location.origin}/libtube/shorts?start=${s.id}`,
    });
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (shorts.length === 0) {
    return (
      <div className="fixed inset-0 bg-black text-white flex flex-col items-center justify-center gap-3 px-6 text-center">
        <Music2 className="h-10 w-10 text-primary" />
        <p className="text-lg font-bold">No Shorts yet</p>
        <p className="text-xs text-white/60">Be the first to post a Lib-Tube Short.</p>
        <button onClick={() => navigate('/libtube/upload')} className="mt-2 h-10 px-5 rounded-full bg-primary text-primary-foreground text-sm font-bold">Upload a Short</button>
        <button onClick={() => navigate('/libtube')} className="text-xs text-white/60 mt-1">← Back to Lib-Tube</button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black text-white overflow-hidden">
      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-3 h-12 bg-gradient-to-b from-black/70 to-transparent">
        <button onClick={() => navigate('/libtube')} className="w-9 h-9 rounded-full flex items-center justify-center bg-black/40 backdrop-blur active:scale-95" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <p className="text-sm font-extrabold">Shorts</p>
        <button onClick={() => setMuted(m => !m)} className="w-9 h-9 rounded-full flex items-center justify-center bg-black/40 backdrop-blur active:scale-95" aria-label="Toggle sound">
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Vertical snap feed */}
      <div
        ref={containerRef}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory scrollbar-none pb-16"
      >
        {shorts.map((s, i) => (
          <div
            key={s.id}
            data-idx={i}
            className="relative h-[calc(100vh-4rem)] w-full snap-start flex items-center justify-center"
          >
            <video
              ref={el => (videoRefs.current[i] = el)}
              src={s.video_url}
              poster={s.thumbnail_url || undefined}
              className="w-full h-full object-contain bg-black"
              playsInline
              loop
              muted={muted}
              onClick={() => setPaused(p => !p)}
              preload={Math.abs(i - activeIdx) <= 1 ? 'auto' : 'none'}
            />

            {paused && i === activeIdx && (
              <button
                onClick={() => setPaused(false)}
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <div className="w-16 h-16 rounded-full bg-black/60 backdrop-blur flex items-center justify-center pointer-events-auto">
                  <Play className="h-8 w-8 text-white fill-current" />
                </div>
              </button>
            )}

            {/* Right actions */}
            <div className="absolute right-2 bottom-24 flex flex-col items-center gap-4 z-20">
              <button onClick={() => toggleLike(s)} className="flex flex-col items-center gap-1 active:scale-95">
                <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur flex items-center justify-center">
                  <Heart className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-bold">{fmt(s.like_count || 0)}</span>
              </button>
              <button onClick={() => navigate(`/libtube/${s.id}`)} className="flex flex-col items-center gap-1 active:scale-95">
                <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur flex items-center justify-center">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-bold">Comments</span>
              </button>
              <button onClick={() => share(s)} className="flex flex-col items-center gap-1 active:scale-95">
                <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur flex items-center justify-center">
                  <Share2 className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-bold">Share</span>
              </button>
              <button
                onClick={() => navigate(`/profile/${s.user_id}`)}
                className="w-11 h-11 rounded-full overflow-hidden border-2 border-white bg-muted active:scale-95"
                aria-label="Creator"
              >
                {s.profiles?.avatar_url && <img src={s.profiles.avatar_url} alt="" className="w-full h-full object-cover" />}
              </button>
            </div>

            {/* Bottom info */}
            <div className="absolute bottom-4 left-3 right-16 z-20 space-y-1.5">
              <button
                onClick={() => navigate(`/profile/${s.user_id}`)}
                className="inline-flex items-center gap-1.5 text-sm font-extrabold"
              >
                @{s.profiles?.username || s.profiles?.full_name || 'creator'}
                {s.profiles?.is_verified && <BadgeCheck className="h-3.5 w-3.5 text-primary" />}
              </button>
              <p className="text-xs leading-snug line-clamp-2 text-white/90">{s.title || s.caption}</p>
              <p className="text-[10px] text-white/60">{fmt(s.view_count || 0)} views</p>
            </div>
          </div>
        ))}
      </div>

      <MobileBottomNav />
    </div>
  );
}
