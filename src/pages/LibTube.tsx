import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search, Bell, Play, BadgeCheck, Flame, Bookmark, MoreVertical, Plus,
} from 'lucide-react';
import MobileBottomNav from '@/components/MobileBottomNav';
import Logo from '@/components/Logo';

interface Video {
  id: string;
  user_id: string;
  video_url: string;
  thumbnail_url: string | null;
  title: string | null;
  caption: string | null;
  description?: string | null;
  duration: number | null;
  view_count: number;
  like_count: number;
  created_at: string;
  is_libtube?: boolean;
  profiles?: { username: string | null; full_name: string | null; avatar_url: string | null; is_verified: boolean | null } | null;
}

const CATEGORIES = ['For You', 'Trending', 'Subscriptions', 'Newest', 'Shorts'];

const fmtDuration = (s: number | null) => {
  if (!s) return '';
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
};
const fmtViews = (n: number) => {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return `${n}`;
};

export default function LibTube() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [videos, setVideos] = useState<Video[]>([]);
  const [shorts, setShorts] = useState<Video[]>([]);
  const [featured, setFeatured] = useState<Video[]>([]);
  const [continueWatching, setContinueWatching] = useState<Video[]>([]);
  const [category, setCategory] = useState('For You');
  const [featuredIdx, setFeaturedIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: longs }, { data: shortVids }] = await Promise.all([
        (supabase as any).from('video_posts')
          .select('id, user_id, video_url, thumbnail_url, title, caption, description, duration, view_count, like_count, created_at, is_libtube')
          .eq('is_libtube', true)
          .eq('is_short', false)
          .order('created_at', { ascending: false })
          .limit(50),
        (supabase as any).from('video_posts')
          .select('id, user_id, video_url, thumbnail_url, title, caption, duration, view_count, like_count, created_at')
          .eq('is_short', true)
          .order('created_at', { ascending: false })
          .limit(12),
      ]);
      const list: any[] = longs || [];
      const shortList: any[] = shortVids || [];
      const uids = Array.from(new Set([...list, ...shortList].map(v => v.user_id)));
      const { data: profs } = uids.length
        ? await supabase.from('profiles').select('id, username, full_name, avatar_url, is_verified').in('id', uids)
        : { data: [] };
      const pMap = new Map((profs as any[] || []).map(p => [p.id, p]));
      const attach = (v: any) => ({ ...v, profiles: pMap.get(v.user_id) || null });
      setVideos(list.map(attach));
      setShorts(shortList.map(attach));
      setFeatured(list.slice(0, 3).map(attach));
      setContinueWatching(list.slice(0, 3).map(attach));
      setLoading(false);
    })();
  }, []);

  // Filter by category (visual only for now)
  const trending = [...videos].sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
  const displayList = category === 'Newest'
    ? [...videos].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    : trending;

  const feat = featured[featuredIdx];

  return (
    <div className="min-h-screen bg-background pb-40 text-foreground">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border/20 px-2 h-10 flex items-center gap-0.5">
        <div className="flex items-center gap-1 flex-1 min-w-0 pl-0.5">
          <Logo className="h-5 w-5" />
          <div className="min-w-0 flex items-baseline gap-1">
            <h1 className="text-[13px] font-extrabold leading-none truncate">Lib-Tube</h1>
            <p className="text-[8px] text-primary font-medium leading-none truncate">by L-Music</p>
          </div>
        </div>
        <button className="w-7 h-7 rounded-full flex items-center justify-center active:scale-95 flex-shrink-0" aria-label="Search">
          <Search className="h-4 w-4" />
        </button>
        <button className="relative w-7 h-7 rounded-full flex items-center justify-center active:scale-95 flex-shrink-0" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1 right-1 w-1 h-1 rounded-full bg-primary ring-1 ring-background" />
        </button>
        <button
          onClick={() => navigate('/profile')}
          className="w-6 h-6 ml-0.5 rounded-full overflow-hidden ring-1 ring-primary bg-muted flex-shrink-0 active:scale-95"
          aria-label="Profile"
        >
          {profile?.avatar_url && <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />}
        </button>
      </div>

      {/* Category chips */}
      <div className="sticky top-10 z-30 bg-background/95 backdrop-blur-md border-b border-border/10 px-3 py-2 flex gap-2.5 overflow-x-auto scrollbar-none">

        {CATEGORIES.map(c => {
          const active = c === category;
          const hasDot = c === 'Subscriptions';
          return (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`relative px-3.5 h-7 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                active
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-transparent text-foreground border-border/60'
              }`}
            >
              {c}
              {hasDot && !active && <span className="absolute top-1.5 right-2 w-1 h-1 rounded-full bg-primary" />}
            </button>
          );
        })}
      </div>


      {loading ? (
        <div className="px-4 space-y-4">
          <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : (
        <>
          {/* Featured hero */}
          {feat && (
            <div className="px-3 pb-1.5">
              <button
                onClick={() => navigate(`/libtube/${feat.id}`)}
                className="relative w-full aspect-video rounded-xl overflow-hidden text-left border border-border/30 bg-card group"
              >
                {feat.thumbnail_url ? (
                  <img src={feat.thumbnail_url} alt="" className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <video src={feat.video_url} muted playsInline preload="metadata" className="absolute inset-0 w-full h-full object-cover" />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
                <div className="relative h-full flex flex-col justify-between p-2.5">
                  <div className="max-w-[62%] space-y-1">
                    <p className="text-[8px] font-bold uppercase tracking-widest text-primary">Featured</p>
                    <h2 className="text-xs font-extrabold leading-tight line-clamp-2">
                      {feat.title || 'New Music Video'} <span>🔥</span>
                    </h2>
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <div className="w-5 h-5 rounded-full overflow-hidden bg-muted flex-shrink-0">
                        {feat.profiles?.avatar_url && <img src={feat.profiles.avatar_url} alt="" className="w-full h-full object-cover" />}
                      </div>
                      <div className="text-[9px] leading-tight min-w-0">
                        <p className="font-semibold flex items-center gap-1 truncate">
                          {feat.profiles?.full_name || feat.profiles?.username || 'Creator'}
                          {feat.profiles?.is_verified && <BadgeCheck className="h-2.5 w-2.5 text-primary flex-shrink-0" />}
                        </p>
                        <p className="text-muted-foreground truncate">
                          {fmtViews(feat.view_count || 0)} views
                        </p>
                      </div>
                    </div>
                    <div className="pt-1">
                      <span className="inline-flex items-center gap-1 h-6 px-3 rounded-full bg-gradient-to-r from-primary to-primary/80 text-primary-foreground text-[10px] font-bold shadow-primary">
                        <Play className="h-3 w-3 fill-current" /> Watch Now
                      </span>
                    </div>
                  </div>
                </div>
                {feat.duration && (
                  <span className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[9px] font-mono px-1 py-0.5 rounded">
                    {fmtDuration(feat.duration)}
                  </span>
                )}
              </button>
              {/* Dots */}
              <div className="flex justify-center gap-1 mt-1.5">
                {featured.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setFeaturedIdx(i)}
                    className={`h-0.5 rounded-full transition-all ${i === featuredIdx ? 'w-4 bg-primary' : 'w-1 bg-muted-foreground/40'}`}
                    aria-label={`Slide ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Shorts */}
          {shorts.length > 0 && (
            <div className="pt-3">
              <div className="px-3 flex items-center justify-between mb-2">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                  <span className="text-primary">🎬</span> Shorts
                </h3>
                <button onClick={() => navigate('/libtube/shorts')} className="text-[11px] font-semibold text-primary">View all</button>
              </div>
              <div className="flex gap-2 px-3 overflow-x-auto scrollbar-none pb-1">
                {shorts.map(s => (
                  <button
                    key={s.id}
                    onClick={() => navigate(`/libtube/shorts?start=${s.id}`)}
                    className="flex-shrink-0 w-20 text-left"
                  >
                    <div className="relative w-20 aspect-[9/14] rounded-lg overflow-hidden bg-card">
                      {s.thumbnail_url ? (
                        <img src={s.thumbnail_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <video src={s.video_url} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                      )}
                      {s.duration && (
                        <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[8px] font-mono px-1 py-0.5 rounded">
                          {fmtDuration(s.duration)}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] font-semibold mt-1 line-clamp-1">{s.title || s.caption || 'Short'}</p>
                    <p className="text-[9px] text-muted-foreground">{fmtViews(s.view_count || 0)} views</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Trending Videos */}
          <div className="pt-4">
            <div className="px-3 flex items-center justify-between mb-2">
              <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-primary" /> Trending Videos
              </h3>
              <button className="text-[11px] font-semibold text-primary">View all</button>
            </div>
            <div className="px-3 space-y-2.5">
              {displayList.slice(0, 5).map(v => {
                const name = v.profiles?.full_name || v.profiles?.username || 'Creator';
                return (
                  <button
                    key={v.id}
                    onClick={() => navigate(`/libtube/${v.id}`)}
                    className="w-full flex gap-2.5 text-left active:scale-[0.99] transition"
                  >
                    <div className="relative w-24 aspect-video rounded-lg overflow-hidden bg-card flex-shrink-0">
                      {v.thumbnail_url ? (
                        <img src={v.thumbnail_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <video src={v.video_url} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                      )}
                      <Play className="absolute inset-0 m-auto h-5 w-5 text-white/80 drop-shadow-lg" />
                      {v.duration && (
                        <span className="absolute bottom-0.5 right-0.5 bg-black/80 text-white text-[9px] font-mono px-1 py-0.5 rounded">
                          {fmtDuration(v.duration)}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                      <p className="font-semibold text-[11px] line-clamp-2 leading-snug">{v.title || v.caption || 'Untitled'}</p>
                      <div>
                        <p className="text-[10px] font-medium flex items-center gap-1 text-primary">
                          {name}
                          {v.profiles?.is_verified && <BadgeCheck className="h-2.5 w-2.5" />}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {v.view_count || 0} views · {new Date(v.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <button className="w-5 h-5 flex items-center justify-center text-muted-foreground flex-shrink-0" aria-label="More">
                      <MoreVertical className="h-3.5 w-3.5" />
                    </button>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Continue Watching */}
          {continueWatching.length > 0 && (
            <div className="pt-4">
              <div className="px-3 flex items-center justify-between mb-2">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                  <Bookmark className="h-4 w-4 text-primary" /> Continue Watching
                </h3>
                <button onClick={() => navigate('/watch-later')} className="text-[11px] font-semibold text-primary">View all</button>
              </div>
              <div className="px-3 grid grid-cols-3 gap-1.5">
                {continueWatching.map(v => (
                  <button
                    key={v.id}
                    onClick={() => navigate(`/libtube/${v.id}`)}
                    className="text-left"
                  >
                    <div className="relative aspect-video rounded-md overflow-hidden bg-card">
                      {v.thumbnail_url ? (
                        <img src={v.thumbnail_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <video src={v.video_url} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                      )}
                      <Play className="absolute inset-0 m-auto h-5 w-5 text-white/80 drop-shadow" />
                      {v.duration && (
                        <span className="absolute bottom-0.5 right-0.5 bg-black/80 text-white text-[8px] font-mono px-1 rounded">
                          {fmtDuration(v.duration)}
                        </span>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/20">
                        <div className="h-full bg-primary" style={{ width: `${30 + ((v.view_count || 0) % 60)}%` }} />
                      </div>
                    </div>
                    <p className="text-[10px] font-semibold mt-1 line-clamp-1">{v.title || v.caption}</p>
                    <p className="text-[9px] text-muted-foreground line-clamp-1">
                      {v.profiles?.full_name || v.profiles?.username || 'Creator'}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Floating upload FAB for verified creators */}
      {profile?.is_verified && (
        <button
          onClick={() => navigate('/libtube/upload')}
          className="fixed bottom-24 right-3 z-40 h-12 w-12 rounded-full bg-primary text-primary-foreground shadow-primary flex items-center justify-center active:scale-95"
          aria-label="Upload"
        >
          <Plus className="h-5 w-5" />
        </button>
      )}


      <MobileBottomNav />
    </div>
  );
}
