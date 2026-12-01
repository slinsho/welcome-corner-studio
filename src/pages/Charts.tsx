import { useState, useEffect, useMemo } from 'react';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { supabase } from '@/integrations/supabase/client';
import { Search, Play, ChevronRight, Music2, Disc3, ListMusic, User, Video, Film, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useUnifiedSearch } from '@/hooks/useUnifiedSearch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Song { id: string; title: string; artist?: string; cover_url?: string; play_count: number; duration?: number; genre?: string; }
interface Playlist { id: string; name: string; cover_url?: string; song_count?: number; user_id: string; }
interface Artist { id: string; artist_name?: string; full_name?: string; avatar_url?: string; total_plays: number; }
interface Album { id: string; title: string; cover_url?: string; play_count: number; genre?: string; user_id: string; }
interface VideoItem { id: string; title?: string; caption?: string; thumbnail_url?: string | null; video_url?: string; view_count?: number; is_libtube?: boolean; }

const genres = ['All', 'Hip Hop', 'Pop', 'Rock', 'Jazz', 'Electronic', 'R&B', 'Gospel', 'Afrobeat', 'Amapiano'];
type View = 'trending' | 'reels' | 'libtube';

const Charts = () => {
  const [topSongs, setTopSongs] = useState<Song[]>([]);
  const [topAlbums, setTopAlbums] = useState<Album[]>([]);
  const [topPlaylists, setTopPlaylists] = useState<Playlist[]>([]);
  const [topArtists, setTopArtists] = useState<Artist[]>([]);
  const [reels, setReels] = useState<VideoItem[]>([]);
  const [libtube, setLibtube] = useState<VideoItem[]>([]);
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [view, setView] = useState<View>('trending');
  const [loading, setLoading] = useState(true);
  const { query, setQuery } = useUnifiedSearch();
  const navigate = useNavigate();

  useEffect(() => { loadAll(); /* eslint-disable-next-line */ }, [selectedGenre, view]);

  const loadAll = async () => {
    setLoading(true);
    try {
      if (view === 'trending') {
        let songsQuery = supabase.from('songs').select('id, title, artist, cover_url, play_count, duration, genre').order('play_count', { ascending: false });
        if (selectedGenre !== 'All') songsQuery = songsQuery.ilike('genre', selectedGenre);
        const { data: songs } = await songsQuery.limit(20);
        setTopSongs(songs || []);

        let albumsQuery = supabase.from('albums').select('id, title, cover_url, play_count, genre, user_id').order('play_count', { ascending: false });
        if (selectedGenre !== 'All') albumsQuery = albumsQuery.ilike('genre', selectedGenre);
        const { data: albums } = await albumsQuery.limit(10);
        setTopAlbums(albums || []);

        const { data: playlists } = await supabase.from('playlists').select('id, name, cover_url, user_id').eq('is_public', true).order('created_at', { ascending: false }).limit(10);
        if (playlists) {
          const playlistsWithCounts = await Promise.all(
            playlists.map(async (p) => {
              const { count } = await supabase.from('playlist_songs').select('*', { count: 'exact', head: true }).eq('playlist_id', p.id);
              return { ...p, song_count: count || 0 };
            })
          );
          setTopPlaylists(playlistsWithCounts);
        }

        const { data: artists } = await supabase.from('profiles').select('id, artist_name, full_name, avatar_url, total_plays').order('total_plays', { ascending: false }).limit(10);
        setTopArtists(artists || []);
      } else {
        const isLib = view === 'libtube';
        let q = (supabase as any).from('video_posts')
          .select('id, title, caption, thumbnail_url, video_url, view_count, is_libtube, created_at')
          .eq('is_libtube', isLib)
          .order('view_count', { ascending: false })
          .limit(30);
        if (!isLib) {
          // Only active reels (created within last 24h) — expired reels excluded
          const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
          q = q.gte('created_at', cutoff);
        }
        const { data } = await q;
        if (isLib) setLibtube(data || []); else setReels(data || []);
      }
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const formatPlays = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const q = query.trim().toLowerCase();
  const match = (s?: string | null) => !q || (s || '').toLowerCase().includes(q);

  const fSongs = useMemo(() => topSongs.filter(s => match(s.title) || match(s.artist)), [topSongs, q]);
  const fAlbums = useMemo(() => topAlbums.filter(a => match(a.title) || match(a.genre)), [topAlbums, q]);
  const fPlaylists = useMemo(() => topPlaylists.filter(p => match(p.name)), [topPlaylists, q]);
  const fArtists = useMemo(() => topArtists.filter(a => match(a.artist_name) || match(a.full_name)), [topArtists, q]);
  const fReels = useMemo(() => reels.filter(v => match(v.title) || match(v.caption)), [reels, q]);
  const fLib = useMemo(() => libtube.filter(v => match(v.title) || match(v.caption)), [libtube, q]);

  const SectionHeader = ({ icon: Icon, title, onViewAll }: { icon: any; title: string; onViewAll: () => void }) => (
    <div className="flex items-center justify-between px-4 mb-1 mt-5">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        <h2 className="text-base font-bold text-foreground">{title}</h2>
      </div>
      <button onClick={onViewAll} className="text-xs text-primary font-semibold flex items-center gap-0.5">
        View All <ChevronRight className="h-3 w-3" />
      </button>
    </div>
  );

  const VideoThumb = ({ v }: { v: VideoItem }) => {
    if (v.thumbnail_url) return <img src={v.thumbnail_url} alt="" className="w-11 h-11 rounded-lg object-cover" />;
    if (v.video_url) return <video src={`${v.video_url}#t=0.1`} muted playsInline preload="metadata" className="w-11 h-11 rounded-lg object-cover bg-muted" />;
    return <div className="w-11 h-11 rounded-lg bg-muted flex items-center justify-center"><Video className="h-5 w-5 text-muted-foreground" /></div>;
  };

  return (
    <div className="min-h-screen bg-background pb-40">
      <Navigation />

      <div className="px-4 pt-4 pb-2">
        <h1 className="text-xl font-bold text-foreground tracking-tight">Top Charts</h1>
        <p className="text-xs text-muted-foreground">Discover what's trending</p>
      </div>

      {/* Unified search */}
      <div className="px-4 mb-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter charts, reels & feed…"
            className="w-full bg-card border border-border/40 rounded-full pl-10 pr-9 py-2.5 text-sm focus:outline-none focus:border-primary/60"
          />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Clear" className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground">✕</button>
          )}
        </div>
      </div>

      {/* View toggle */}
      <div className="px-4 mb-3">
        <Tabs value={view} onValueChange={(v) => setView(v as View)}>
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="trending" className="text-xs gap-1"><Sparkles className="h-3.5 w-3.5" /> Trending</TabsTrigger>
            <TabsTrigger value="reels" className="text-xs gap-1"><Video className="h-3.5 w-3.5" /> Reels</TabsTrigger>
            <TabsTrigger value="libtube" className="text-xs gap-1"><Film className="h-3.5 w-3.5" /> Lib-Tube</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Genre filter only for trending */}
      {view === 'trending' && (
        <div className="px-4 pb-3">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {genres.map((genre) => (
              <button
                key={genre}
                onClick={() => setSelectedGenre(genre)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-smooth touch-feedback border ${
                  selectedGenre === genre
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-secondary text-secondary-foreground border-border/30'
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="px-4 space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 animate-pulse py-2.5">
              <div className="w-5 h-4 bg-muted rounded" />
              <div className="w-11 h-11 bg-muted rounded-lg" />
              <div className="flex-1"><div className="h-3.5 bg-muted rounded w-2/3 mb-1.5" /><div className="h-3 bg-muted rounded w-1/3" /></div>
            </div>
          ))}
        </div>
      ) : view === 'trending' ? (
        <div>
          <SectionHeader icon={Music2} title="Top Songs" onViewAll={() => navigate('/charts/songs')} />
          <div className="bg-card/50 rounded-xl mx-3 overflow-hidden divide-y divide-border/10">
            {fSongs.length === 0 && <p className="text-xs text-muted-foreground px-4 py-4">No matches.</p>}
            {fSongs.slice(0, 5).map((song, i) => (
              <div key={song.id} className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-muted/40" onClick={() => navigate(`/song/${song.id}`)}>
                <span className="text-xs text-primary font-bold w-5 text-center tabular-nums">{i + 1}</span>
                <img src={song.cover_url || '/placeholder.svg'} alt={song.title} className="w-11 h-11 rounded-lg object-cover shadow-card" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm truncate">{song.title}</h3>
                  <p className="text-xs text-muted-foreground truncate">{song.artist || 'Unknown'}</p>
                </div>
                <span className="text-xs text-primary font-medium">{formatPlays(song.play_count)}</span>
              </div>
            ))}
          </div>

          <SectionHeader icon={Disc3} title="Top Albums" onViewAll={() => navigate('/charts/albums')} />
          <div className="bg-card/50 rounded-xl mx-3 overflow-hidden divide-y divide-border/10">
            {fAlbums.length === 0 && <p className="text-xs text-muted-foreground px-4 py-4">No matches.</p>}
            {fAlbums.slice(0, 5).map((album, i) => (
              <div key={album.id} className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-muted/40" onClick={() => navigate(`/album/${album.id}`)}>
                <span className="text-xs text-primary font-bold w-5 text-center tabular-nums">{i + 1}</span>
                <img src={album.cover_url || '/placeholder.svg'} alt={album.title} className="w-11 h-11 rounded-lg object-cover shadow-card" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm truncate">{album.title}</h3>
                  <p className="text-xs text-muted-foreground truncate">{album.genre || 'Album'}</p>
                </div>
                <span className="text-xs text-muted-foreground">{formatPlays(album.play_count)}</span>
              </div>
            ))}
          </div>

          <SectionHeader icon={ListMusic} title="Top Playlists" onViewAll={() => navigate('/charts/playlists')} />
          <div className="bg-card/50 rounded-xl mx-3 overflow-hidden divide-y divide-border/10">
            {fPlaylists.length === 0 && <p className="text-xs text-muted-foreground px-4 py-4">No matches.</p>}
            {fPlaylists.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-muted/40" onClick={() => navigate(`/playlist/${p.id}`)}>
                <img src={p.cover_url || '/placeholder.svg'} alt={p.name} className="w-11 h-11 rounded-lg object-cover shadow-card" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm truncate">{p.name}</h3>
                  <p className="text-xs text-muted-foreground">{p.song_count} songs</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
              </div>
            ))}
          </div>

          <SectionHeader icon={User} title="Top Artists" onViewAll={() => navigate('/charts/artists')} />
          <div className="bg-card/50 rounded-xl mx-3 overflow-hidden divide-y divide-border/10 mb-4">
            {fArtists.length === 0 && <p className="text-xs text-muted-foreground px-4 py-4">No matches.</p>}
            {fArtists.slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-muted/40" onClick={() => navigate(`/profile/${a.id}`)}>
                <img src={a.avatar_url || '/placeholder.svg'} alt={a.artist_name || 'Artist'} className="w-11 h-11 rounded-full object-cover border-2 border-primary/20 shadow-card" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm truncate">{a.artist_name || a.full_name || 'Unknown'}</h3>
                  <p className="text-xs text-muted-foreground">Artist</p>
                </div>
                <span className="text-xs text-primary font-medium">{formatPlays(a.total_plays)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-card/50 rounded-xl mx-3 overflow-hidden divide-y divide-border/10 mb-4">
          {(view === 'reels' ? fReels : fLib).length === 0 && (
            <p className="text-xs text-muted-foreground px-4 py-6 text-center">Nothing matches yet.</p>
          )}
          {(view === 'reels' ? fReels : fLib).map((v, i) => (
            <button
              key={v.id}
              onClick={() => view === 'libtube' ? navigate(`/libtube/${v.id}`) : navigate('/feed')}
              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40 text-left"
            >
              <span className="text-xs text-primary font-bold w-5 text-center tabular-nums">{i + 1}</span>
              <VideoThumb v={v} />
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm truncate">{v.title || v.caption || 'Untitled'}</h3>
                <p className="text-xs text-muted-foreground">{formatPlays(v.view_count || 0)} views</p>
              </div>
              <Play className="h-4 w-4 text-primary" />
            </button>
          ))}
        </div>
      )}

      <MobileBottomNav />
    </div>
  );
};

export default Charts;
