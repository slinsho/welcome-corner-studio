import { Button } from "@/components/ui/button";
import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ChevronRight, ChevronLeft, Sparkles, ListMusic, Clock, Users, Album as AlbumIcon, Star, Shuffle, Play, Pause, BadgeCheck, Heart, MoreVertical, Share2, Plus, Search, TrendingUp } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import UploadModal from "./UploadModal";
import { Badge } from "@/components/ui/badge";
import { useAudio } from "@/contexts/AudioContext";
import StoriesStrip from "./StoriesStrip";
import DailyRewardCard from "./DailyRewardCard";
import MadeInLiberiaChart from "./MadeInLiberiaChart";
import { optimizedImage } from "@/lib/imageOptimization";
import { useUnifiedSearch } from "@/hooks/useUnifiedSearch";

interface Song {
  id: string;
  title: string;
  artist?: string;
  cover_url?: string;
  audio_url?: string;
  play_count: number;
  duration?: number;
  genre?: string;
}

interface Album {
  id: string;
  title: string;
  cover_url?: string;
  user_id: string;
  genre?: string;
  play_count: number;
}

interface Playlist {
  id: string;
  name: string;
  cover_url?: string;
  user_id: string;
}

interface Profile {
  id: string;
  artist_name?: string;
  full_name?: string;
  avatar_url?: string;
  total_plays: number;
  is_verified?: boolean;
}

interface Promotion {
  id: string;
  content_id: string;
}

const trackPromotionViews = async (promotions: Promotion[]) => {
  if (promotions.length === 0) return;
  for (const promotion of promotions) {
    await supabase.rpc('increment_promotion_views' as any, { promotion_id: promotion.id });
  }
};

const trackPromotionClick = async (promotionId: string) => {
  await supabase.rpc('increment_promotion_clicks' as any, { promotion_id: promotionId });
};

const MainContent = () => {
  const [songsForYou, setSongsForYou] = useState<Song[]>([]);
  const [albumsForYou, setAlbumsForYou] = useState<Album[]>([]);
  const [playlistsForYou, setPlaylistsForYou] = useState<Playlist[]>([]);
  const [newlyAdded, setNewlyAdded] = useState<Song[]>([]);
  const [accountsForYou, setAccountsForYou] = useState<Profile[]>([]);
  const [trendingSongs, setTrendingSongs] = useState<Song[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<Song[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [promotedSongIds, setPromotedSongIds] = useState<Set<string>>(new Set());
  const [likedSongs, setLikedSongs] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [viewsTracked, setViewsTracked] = useState(false);
  const [heroBanners, setHeroBanners] = useState<string[]>([]);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [discoverCards, setDiscoverCards] = useState<{ id: string; title: string; emoji: string; link_path: string; description: string | null }[]>([]);
  const [trendingPage, setTrendingPage] = useState(0);
  const trendingScrollerRef = useRef<HTMLDivElement>(null);
  const { query: searchQuery, setQuery: setSearchQuery } = useUnifiedSearch();
  const [swipeHintDismissed, setSwipeHintDismissed] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { playSong, currentSong, isPlaying, togglePlay, addToQueue } = useAudio();

  useEffect(() => {
    // Load all hero banners from storage (admin-managed)
    supabase.storage.from('song-covers').list('hero-banners', { limit: 20 }).then(({ data }) => {
      const urls = (data || [])
        .filter(f => f.name !== '.emptyFolderPlaceholder')
        .map(f => supabase.storage.from('song-covers').getPublicUrl(`hero-banners/${f.name}`).data.publicUrl);
      if (urls.length > 0) setHeroBanners(urls);
      else {
        const saved = localStorage.getItem('hero_banner_url');
        if (saved) setHeroBanners([saved]);
      }
    });
    supabase.from('discover_cards').select('*').eq('is_active', true).order('position').then(({ data }) => {
      setDiscoverCards((data as any[]) || []);
    });
  }, []);

  // Rotate banners with fade
  useEffect(() => {
    if (heroBanners.length < 2) return;
    const t = setInterval(() => setBannerIndex(i => (i + 1) % heroBanners.length), 5000);
    return () => clearInterval(t);
  }, [heroBanners]);

  useEffect(() => { loadAllSections(); }, [user, selectedGenre]);

  useEffect(() => {
    if (!viewsTracked && promotions.length > 0 && !loading) {
      trackPromotionViews(promotions);
      setViewsTracked(true);
    }
  }, [promotions, loading, viewsTracked]);

  const getPromotionId = (songId: string): string | null => {
    const promo = promotions.find(p => p.content_id === songId);
    return promo ? promo.id : null;
  };

  const handleSongClick = async (songId: string) => {
    const promotionId = getPromotionId(songId);
    if (promotionId) trackPromotionClick(promotionId);
    navigate(`/song/${songId}`);
  };

  const handlePlaySong = (song: Song, e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentSong?.id === song.id) {
      togglePlay();
    } else if (song.audio_url) {
      playSong({ id: song.id, title: song.title, artist: song.artist, cover_url: song.cover_url, audio_url: song.audio_url });
    }
  };

  const shuffleArray = <T,>(array: T[]): T[] => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  const loadAllSections = async () => {
    try {
      setLoading(true);
      const [promotionsResult, userGenresResult, historyResult] = await Promise.all([
        supabase.from('promotions').select('id, content_id').eq('content_type', 'song').eq('status', 'active').gt('end_date', new Date().toISOString()),
        user ? supabase.from('likes').select('song_id').eq('user_id', user.id) : Promise.resolve({ data: null }),
        user ? supabase.from('listen_history').select('song_id').eq('user_id', user.id).order('listened_at', { ascending: false }).limit(10) : Promise.resolve({ data: null }),
      ]);

      const promoList = promotionsResult.data || [];
      setPromotions(promoList);
      const promotedIds = new Set(promoList.map(p => p.content_id));
      setPromotedSongIds(promotedIds);
      if (userGenresResult.data) {
        setLikedSongs(new Set((userGenresResult.data as any[]).map(l => l.song_id)));
      }

      let userGenres: string[] = [];
      if (userGenresResult.data && userGenresResult.data.length > 0) {
        const songIds = userGenresResult.data.map(l => l.song_id);
        const { data: songs } = await supabase.from('songs').select('genre').in('id', songIds);
        userGenres = [...new Set(songs?.map(s => s.genre).filter(Boolean) as string[])];
      }

      const thirtyDaysAgoIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      let songsQuery = supabase.from('songs').select('id, title, artist, cover_url, audio_url, play_count, duration, genre, user_id').is('album_id', null).order('play_count', { ascending: false }).limit(20);
      let newQuery: any = (supabase.from('songs') as any).select('id, title, artist, cover_url, audio_url, play_count, duration, genre, user_id').is('album_id', null).eq('is_published', true).gte('created_at', thirtyDaysAgoIso).order('created_at', { ascending: false }).limit(20);

      if (selectedGenre !== 'all') {
        songsQuery = songsQuery.ilike('genre', `%${selectedGenre}%`);
        newQuery = newQuery.ilike('genre', `%${selectedGenre}%`);
      } else if (userGenres.length > 0) {
        songsQuery = songsQuery.in('genre', userGenres);
        // New Releases should always show every new upload regardless of taste profile
      }

      const [recommendedResult, albumsResult, playlistsResult, newSongsResult, profilesResult, trendingResult] = await Promise.all([
        songsQuery,
        supabase.from('albums').select('id, title, cover_url, user_id, genre, play_count').order('play_count', { ascending: false }).limit(20),
        supabase.from('playlists').select('id, name, cover_url, user_id').eq('is_public', true).order('created_at', { ascending: false }).limit(20),
        newQuery,
        supabase.from('profiles').select('id, artist_name, full_name, avatar_url, total_plays, is_verified').order('total_plays', { ascending: false }).limit(20),
        selectedGenre !== 'all'
          ? supabase.from('songs').select('id, title, artist, cover_url, audio_url, play_count, duration, user_id').is('album_id', null).ilike('genre', `%${selectedGenre}%`).order('play_count', { ascending: false }).limit(30)
          : supabase.from('songs').select('id, title, artist, cover_url, audio_url, play_count, duration, user_id').is('album_id', null).order('play_count', { ascending: false }).limit(30),
      ]);

      // Songs For You — keep ranked by play_count (popularity-first); promoted entries pinned to the top
      const promoted = (recommendedResult.data || []).filter(s => promotedIds.has(s.id));
      const nonPromoted = (recommendedResult.data || []).filter(s => !promotedIds.has(s.id));
      setSongsForYou([...promoted, ...nonPromoted].slice(0, 8));
      setAlbumsForYou((albumsResult.data || []).slice(0, 8));
      setPlaylistsForYou((playlistsResult.data || []).slice(0, 8));
      // New Releases — strictly newest first, never shuffled
      const promotedNew = (newSongsResult.data || []).filter(s => promotedIds.has(s.id));
      const nonPromotedNew = (newSongsResult.data || []).filter(s => !promotedIds.has(s.id));
      setNewlyAdded([...promotedNew, ...nonPromotedNew].slice(0, 8));
      setAccountsForYou((profilesResult.data || []).slice(0, 8));
      // Trending — strictly ranked by play_count desc; promoted songs pinned on top
      const promotedTrending = (trendingResult.data || []).filter(s => promotedIds.has(s.id));
      const nonPromotedTrending = (trendingResult.data || []).filter(s => !promotedIds.has(s.id));
      setTrendingSongs([...promotedTrending, ...nonPromotedTrending].slice(0, 24));

      if (historyResult.data && historyResult.data.length > 0) {
        const historySongIds = historyResult.data.map(h => h.song_id);
        const { data: historySongs } = await supabase.from('songs').select('id, title, artist, cover_url, audio_url, play_count, duration, genre, user_id').in('id', historySongIds);
        if (historySongs) {
          const songMap = new Map(historySongs.map(s => [s.id, s]));
          const ordered = historySongIds.map(id => songMap.get(id)).filter(Boolean) as Song[];
          setRecentlyPlayed(ordered);
        }
      }
    } catch (error) {
      console.error('Error loading sections:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPlays = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const SongRow = ({ song, index }: { song: Song; index: number }) => {
    const isPromoted = promotedSongIds.has(song.id);
    const isCurrent = currentSong?.id === song.id;
    return (
      <div 
        className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-muted/40 active:bg-muted/60 transition-smooth touch-feedback"
        onClick={() => handleSongClick(song.id)}
      >
        <span className="text-xs text-muted-foreground w-5 text-center font-bold tabular-nums">{index + 1}</span>
        <img src={optimizedImage(song.cover_url, 96)} alt={song.title} width={44} height={44} loading="lazy" decoding="async" className="w-11 h-11 rounded-lg object-cover flex-shrink-0 shadow-card" />
        <div className="flex-1 min-w-0">
          <h4 className={`text-sm font-semibold truncate ${isCurrent ? 'text-primary' : 'text-foreground'}`}>{song.title}</h4>
          <p className="text-xs text-muted-foreground truncate">{song.artist || "Unknown"} · {formatPlays(song.play_count)}</p>
        </div>
        {isPromoted && (
          <Badge className="bg-primary/15 text-primary text-[9px] px-1.5 py-0 border-0">
            <Star className="h-2.5 w-2.5 mr-0.5 fill-current" /> Ad
          </Badge>
        )}
        <button onClick={(e) => handlePlaySong(song, e)} className="h-9 w-9 rounded-full flex items-center justify-center bg-primary/10 hover:bg-primary/20 transition-smooth flex-shrink-0">
          {isCurrent && isPlaying ? (
            <Pause className="h-3.5 w-3.5 text-primary" />
          ) : (
            <Play className="h-3.5 w-3.5 text-primary ml-0.5" />
          )}
        </button>
      </div>
    );
  };

  const AlbumRow = ({ album, index }: { album: Album; index: number }) => (
    <div 
      className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-muted/40 active:bg-muted/60 transition-smooth touch-feedback"
      onClick={() => navigate(`/album/${album.id}`)}
    >
      <span className="text-xs text-muted-foreground w-5 text-center font-bold tabular-nums">{index + 1}</span>
      <img src={optimizedImage(album.cover_url, 96)} alt={album.title} width={44} height={44} loading="lazy" decoding="async" className="w-11 h-11 rounded-lg object-cover flex-shrink-0 shadow-card" />
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-semibold text-foreground truncate">{album.title}</h4>
        <p className="text-xs text-muted-foreground truncate">{album.genre || 'Album'} · {formatPlays(album.play_count)} plays</p>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground/50 flex-shrink-0" />
    </div>
  );

  const PlaylistRow = ({ playlist }: { playlist: Playlist }) => (
    <div 
      className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-muted/40 active:bg-muted/60 transition-smooth touch-feedback"
      onClick={() => navigate(`/playlist/${playlist.id}`)}
    >
      <img src={optimizedImage(playlist.cover_url, 96)} alt={playlist.name} width={44} height={44} loading="lazy" decoding="async" className="w-11 h-11 rounded-lg object-cover flex-shrink-0 shadow-card" />
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-semibold text-foreground truncate">{playlist.name}</h4>
        <p className="text-xs text-muted-foreground truncate">Playlist</p>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground/50 flex-shrink-0" />
    </div>
  );

  const SectionHeader = ({ title, onViewAll }: { title: string; onViewAll: () => void }) => (
    <div className="flex items-center justify-between px-4 mb-1 mt-5">
      <h2 className="text-base font-bold text-foreground">{title}</h2>
      <button onClick={onViewAll} className="text-xs text-primary font-semibold flex items-center gap-0.5">
        See all <ChevronRight className="h-3 w-3" />
      </button>
    </div>
  );

  const SkeletonRows = ({ count = 4 }: { count?: number }) => (
    <div className="px-4 space-y-2">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="flex items-center gap-3 animate-pulse py-2.5">
          <div className="w-5 h-3 bg-muted rounded" />
          <div className="w-11 h-11 bg-muted rounded-lg" />
          <div className="flex-1"><div className="h-3.5 bg-muted rounded w-2/3 mb-1.5" /><div className="h-3 bg-muted rounded w-1/3" /></div>
        </div>
      ))}
    </div>
  );



  return (
    <div className="flex-1 w-full pb-4">
      {/* Hero Banner with cross-fade */}
      <div className="relative w-full h-[26vh] min-h-[170px] max-h-[200px] overflow-hidden bg-muted">
        {heroBanners.length === 0 ? (
          <img src="/placeholder.svg" alt="L-Music" className="w-full h-full object-cover" loading="eager" />
        ) : (
          heroBanners.map((url, i) => (
            <img
              key={url}
              src={optimizedImage(url, 480, 70)}
              alt="L-Music"
              width={480}
              height={240}
              {...({ fetchpriority: i === 0 ? 'high' : 'low' } as any)}
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover transition-opacity duration-1000"
              style={{ opacity: i === bannerIndex ? 1 : 0 }}
              loading={i === 0 ? 'eager' : 'lazy'}
            />
          ))
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4">
          <h2 className="text-xl font-extrabold text-foreground mb-0.5 leading-tight">Good vibes <span className="text-primary">today</span></h2>
          <p className="text-xs text-muted-foreground mb-2">Discover your next favorite song</p>
          <button
            onClick={() => navigate('/browse')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-bold shadow-primary active:scale-95 transition-transform"
          >
            <Play className="h-3.5 w-3.5 fill-current" /> LISTEN NOW
          </button>
        </div>
      </div>

      {/* Search bar */}
      <form
        onSubmit={(e) => { e.preventDefault(); if (searchQuery.trim()) navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`); }}
        className="px-4 mt-3"
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search — filters Trending, Charts & Feed"
            className="w-full bg-card border border-border/40 rounded-full pl-10 pr-9 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60"
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground">
              ✕
            </button>
          )}
        </div>
      </form>

      {/* Daily reward + Lib-Tube tiles row (compact) */}
      <div className="grid grid-cols-2 gap-2 px-4 mt-3">
        <DailyRewardCard />
        <button
          onClick={() => navigate('/libtube')}
          className="flex flex-col justify-between p-2.5 rounded-2xl bg-primary text-primary-foreground active:scale-[0.98] transition-transform text-left min-h-[72px]"
        >
          <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
            <Play className="h-3 w-3 text-white fill-white" />
          </div>
          <div>
            <p className="font-bold text-[11px] leading-tight">Lib-Tube</p>
            <p className="text-[9px] opacity-90 leading-tight truncate">Videos from Liberia</p>
          </div>
        </button>
      </div>


      {/* Discover - merged Featured Services + Discover (no descriptions) */}
      <section className="px-4 mt-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-base font-bold text-foreground">Discover</h2>
          <button onClick={() => navigate('/browse')} className="text-xs text-primary font-semibold">See all</button>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {[
            { icon: '🏆', title: 'Top Charts', path: '/leaderboard' },
            { icon: '⚔️', title: 'Battles', path: '/battles' },
            { icon: '📻', title: 'Rooms', path: '/rooms' },
            { icon: '🔖', title: 'Saved', path: '/watch-later' },
            { icon: '📰', title: 'Feed', path: '/feed' },
          ].map((s) => (
            <button
              key={s.title}
              onClick={() => navigate(s.path)}
              className="flex flex-col items-center justify-center gap-1 py-3 rounded-xl bg-card border border-border/30 active:scale-[0.97] transition-transform"
            >
              <span className="text-xl leading-none">{s.icon}</span>
              <span className="text-[10px] font-semibold text-foreground">{s.title}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Stories */}
      <StoriesStrip />

      {/* Quick Action Chips */}
      <div className="flex gap-2 px-4 py-3 overflow-x-auto scrollbar-hide">
        {['All', 'Hipco', 'Gbema', 'Afrobeats', 'Gospel', 'R&B', 'Trapco', 'Reggae', 'Dancehall', 'Hip-Hop', 'Drill', 'Amapiano', 'Soul'].map((tag) => (
          <button 
            key={tag} 
            onClick={() => setSelectedGenre(tag === 'All' ? 'all' : tag)}
            className={`flex-none px-3.5 py-1.5 rounded-full text-xs font-semibold transition-smooth whitespace-nowrap border ${
              (selectedGenre === 'all' && tag === 'All') || selectedGenre === tag
                ? 'bg-primary text-primary-foreground border-primary shadow-primary'
                : 'bg-secondary text-secondary-foreground border-border/30'
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Made in Liberia This Week */}
      <MadeInLiberiaChart />

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <section>
          <SectionHeader title="Recently Played" onViewAll={() => navigate('/history')} />
          <div className="bg-card/50 rounded-xl mx-3 overflow-hidden divide-y divide-border/10">
            {recentlyPlayed.slice(0, 4).map((song, i) => <SongRow key={song.id} song={song} index={i} />)}
          </div>
        </section>
      )}

      {/* Discover section removed — merged with Featured Services above */}

      {/* Daily Mixes */}
      <section className="px-4 mt-5">
        <div className="bg-gradient-to-r from-primary/15 to-accent/10 rounded-2xl p-4 cursor-pointer touch-feedback border border-primary/10" onClick={() => navigate('/daily-mixes')}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                <Shuffle className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Daily Mixes</h3>
                <p className="text-[11px] text-muted-foreground">Personalized for you</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>
      </section>

      {/* Trending Songs - horizontally swipeable pages of 6 with pagination */}
      <section>
        <SectionHeader title="Trending Songs" onViewAll={() => navigate('/charts/songs')} />
        {loading ? <SkeletonRows /> : (() => {
          const q = searchQuery.trim().toLowerCase();
          const filtered = q
            ? trendingSongs.filter(s =>
                s.title.toLowerCase().includes(q) ||
                (s.artist || '').toLowerCase().includes(q))
            : trendingSongs;
          const PAGE_SIZE = 3;
          const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
          const scrollToPage = (idx: number) => {
            const el = trendingScrollerRef.current;
            if (!el) return;
            const clamped = Math.max(0, Math.min(pageCount - 1, idx));
            el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
            setTrendingPage(clamped);
          };
          if (filtered.length === 0) {
            return <p className="px-6 py-6 text-sm text-muted-foreground text-center">No trending songs match “{searchQuery}”.</p>;
          }
          return (
            <>
              {pageCount > 1 && !swipeHintDismissed && (
                <div className="md:hidden px-4 mb-1 flex items-center justify-end">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary/80 bg-primary/10 rounded-full px-2 py-0.5 animate-pulse">
                    Swipe <ChevronRight className="h-3 w-3" />
                  </span>
                </div>
              )}
              <div className="relative">
                {pageCount > 1 && (
                  <>
                    <button
                      onClick={() => scrollToPage(trendingPage - 1)}
                      disabled={trendingPage === 0}
                      className="hidden sm:flex absolute left-1 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-card border border-border/40 items-center justify-center disabled:opacity-30 shadow-card"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => scrollToPage(trendingPage + 1)}
                      disabled={trendingPage >= pageCount - 1}
                      className="hidden sm:flex absolute right-1 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-card border border-border/40 items-center justify-center disabled:opacity-30 shadow-card"
                      aria-label="Next page"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
                <div
                  ref={trendingScrollerRef}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    const idx = Math.round(el.scrollLeft / el.clientWidth);
                    if (idx !== trendingPage) setTrendingPage(idx);
                    if (!swipeHintDismissed) setSwipeHintDismissed(true);
                  }}
                  className="overflow-x-auto snap-x snap-mandatory scrollbar-hide"
                >
                  <div className="flex">
                    {Array.from({ length: pageCount }).map((_, pageIdx) => {
                      const page = filtered.slice(pageIdx * PAGE_SIZE, pageIdx * PAGE_SIZE + PAGE_SIZE);
                      return (
                        <div key={pageIdx} className="snap-start shrink-0 w-full px-2 grid grid-cols-1 gap-1">
                          {page.map((song, j) => {
                            const i = pageIdx * PAGE_SIZE + j;
                            const liked = likedSongs.has(song.id);
                            const toggleLike = async (e: React.MouseEvent) => {
                              e.stopPropagation();
                              if (!user) { toast.error('Log in to like songs'); return; }
                              if (liked) {
                                await supabase.from('likes').delete().eq('song_id', song.id).eq('user_id', user.id);
                                setLikedSongs(prev => { const n = new Set(prev); n.delete(song.id); return n; });
                              } else {
                                await supabase.from('likes').insert({ song_id: song.id, user_id: user.id });
                                setLikedSongs(prev => new Set(prev).add(song.id));
                              }
                            };
                            const shareSong = async (e: React.MouseEvent) => {
                              e.stopPropagation();
                              const url = `${window.location.origin}/song/${song.id}`;
                              try {
                                if (navigator.share) await navigator.share({ title: song.title, url });
                                else { await navigator.clipboard.writeText(url); toast.success('Link copied'); }
                              } catch {}
                            };
                            return (
                              <div
                                key={song.id}
                                onClick={() => handleSongClick(song.id)}
                                className="flex items-center gap-3 p-2 rounded-xl cursor-pointer hover:bg-muted/40 active:bg-muted/60 transition-smooth"
                              >
                                <span className="text-base font-bold text-primary w-5 text-center shrink-0">{i + 1}</span>
                                <div className="relative flex-shrink-0">
                                  <img src={optimizedImage(song.cover_url, 160)} alt={song.title} className="w-16 h-16 rounded-lg object-cover" loading="lazy" />
                                  <button onClick={(e) => handlePlaySong(song, e)} className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-lg">
                                    <Play className="h-5 w-5 text-white fill-white" />
                                  </button>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="text-xl font-extrabold text-foreground truncate leading-tight">{song.title}</h4>
                                  <p className="text-sm text-muted-foreground truncate">{song.artist || 'Unknown'}</p>
                                  <span className="inline-flex items-center gap-0.5 text-[11px] text-primary font-bold mt-0.5">
                                    <TrendingUp className="h-3 w-3" /> TRENDING
                                  </span>
                                </div>
                                <div className="flex flex-col items-center gap-1 shrink-0">
                                  <button onClick={toggleLike} aria-label="Like" className="p-1.5 active:scale-90 transition-transform">
                                    <Heart className={`h-5 w-5 ${liked ? 'fill-red-500 text-red-500' : 'text-muted-foreground'}`} />
                                  </button>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                      <button className="p-1.5 active:scale-90 transition-transform" aria-label="More">
                                        <MoreVertical className="h-5 w-5 text-muted-foreground" />
                                      </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handlePlaySong(song, e as any); }}>
                                        <Play className="h-4 w-4 mr-2" /> Play
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); addToQueue(song as any); toast.success('Added to queue'); }}>
                                        <ListMusic className="h-4 w-4 mr-2" /> Add to queue
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onClick={toggleLike}>
                                        <Heart className={`h-4 w-4 mr-2 ${liked ? 'fill-red-500 text-red-500' : ''}`} /> {liked ? 'Unlike' : 'Like'}
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onClick={shareSong}>
                                        <Share2 className="h-4 w-4 mr-2" /> Share
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(`/song/${song.id}`); }}>
                                        <ChevronRight className="h-4 w-4 mr-2" /> Open
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              {pageCount > 1 && (
                <div className="flex items-center justify-center gap-1.5 mt-2">
                  {Array.from({ length: pageCount }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => scrollToPage(i)}
                      aria-label={`Page ${i + 1}`}
                      className={`transition-all rounded-full ${
                        i === trendingPage ? 'w-5 h-1.5 bg-primary' : 'w-1.5 h-1.5 bg-muted-foreground/40'
                      }`}
                    />
                  ))}
                </div>
              )}
            </>
          );
        })()}
      </section>


      {/* Songs For You */}
      <section>
        <SectionHeader title="Songs For You" onViewAll={() => navigate('/browse')} />
        {loading ? <SkeletonRows /> : (
          <div className="bg-card/50 rounded-xl mx-3 overflow-hidden divide-y divide-border/10">
            {songsForYou.slice(0, 6).map((song, i) => <SongRow key={song.id} song={song} index={i} />)}
          </div>
        )}
      </section>


      {/* Best Albums - 2 Column Grid */}
      <section>
        <SectionHeader title="Best Albums" onViewAll={() => navigate('/charts/albums')} />
        {loading ? <SkeletonRows count={3} /> : (
          <div className="grid grid-cols-2 gap-3 px-4">
            {albumsForYou.slice(0, 4).map((album) => (
              <div 
                key={album.id}
                className="bg-card rounded-xl overflow-hidden cursor-pointer hover:bg-muted/40 active:bg-muted/60 transition-smooth touch-feedback shadow-card border border-border/20"
                onClick={() => navigate(`/album/${album.id}`)}
              >
                <img src={optimizedImage(album.cover_url, 400)} alt={album.title} loading="lazy" decoding="async" className="w-full aspect-square object-cover" />
                <div className="p-2.5">
                  <h4 className="text-sm font-semibold text-foreground truncate">{album.title}</h4>
                  <p className="text-[11px] text-muted-foreground truncate">{album.genre || 'Album'} · {formatPlays(album.play_count)} plays</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Popular Playlists - 2 Column Grid */}
      <section>
        <SectionHeader title="Popular Playlists" onViewAll={() => navigate('/charts/playlists')} />
        {loading ? <SkeletonRows count={3} /> : (
          <div className="grid grid-cols-2 gap-3 px-4">
            {playlistsForYou.slice(0, 4).map((playlist) => (
              <div 
                key={playlist.id}
                className="bg-card rounded-xl overflow-hidden cursor-pointer hover:bg-muted/40 active:bg-muted/60 transition-smooth touch-feedback shadow-card border border-border/20"
                onClick={() => navigate(`/playlist/${playlist.id}`)}
              >
                <img src={optimizedImage(playlist.cover_url, 400)} alt={playlist.name} loading="lazy" decoding="async" className="w-full aspect-square object-cover" />
                <div className="p-2.5">
                  <h4 className="text-sm font-semibold text-foreground truncate">{playlist.name}</h4>
                  <p className="text-[11px] text-muted-foreground truncate">Playlist</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>


      {/* New Releases - horizontal carousel */}
      <section>
        <SectionHeader title="New Releases" onViewAll={() => navigate('/new-releases')} />
        {loading ? <SkeletonRows /> : (
          <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-1">
            {newlyAdded.slice(0, 10).map((song) => (
              <div
                key={song.id}
                onClick={() => handleSongClick(song.id)}
                className="flex-none w-28 cursor-pointer touch-feedback"
              >
                <div className="relative w-28 h-28 rounded-xl overflow-hidden mb-1.5">
                  <img src={optimizedImage(song.cover_url, 224)} alt={song.title} className="w-full h-full object-cover" loading="lazy" />
                  <button onClick={(e) => handlePlaySong(song, e)} className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <Play className="h-7 w-7 text-white fill-white" />
                  </button>
                </div>
                <h4 className="text-xs font-semibold text-foreground truncate">{song.title}</h4>
                <p className="text-[10px] text-muted-foreground truncate">{song.artist || 'Unknown'}</p>
              </div>
            ))}
          </div>
        )}
      </section>


      {/* Top Artists */}
      <section className="mt-5">
        <SectionHeader title="Top Artists" onViewAll={() => navigate('/charts/artists')} />
        <div className="flex gap-3 px-4 overflow-x-auto scrollbar-hide pb-2">
          {accountsForYou.slice(0, 8).map((profile) => (
            <div 
              key={profile.id}
              className="flex-none flex flex-col items-center gap-1.5 cursor-pointer touch-feedback w-16"
              onClick={() => navigate(`/profile/${profile.id}`)}
            >
              <img 
                src={optimizedImage(profile.avatar_url, 112)} 
                alt={profile.artist_name || profile.full_name || 'Artist'} 
                width={56}
                height={56}
                loading="lazy"
                decoding="async"
                className="w-14 h-14 rounded-full object-cover border-2 border-primary/20" 
              />
              <p className="text-[10px] text-foreground font-medium text-center truncate w-full flex items-center justify-center gap-0.5">
                <span className="truncate">{profile.artist_name || profile.full_name || 'Artist'}</span>
                {profile.is_verified && <BadgeCheck className="h-2.5 w-2.5 text-primary flex-shrink-0 fill-primary/20" />}
              </p>
            </div>
          ))}
        </div>
      </section>

      <UploadModal isOpen={showUploadModal} onClose={() => setShowUploadModal(false)} />
    </div>
  );
};

export default MainContent;
