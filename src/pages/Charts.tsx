import { useState, useEffect, useMemo } from 'react';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { supabase } from '@/integrations/supabase/client';
import { Search, ChevronRight, Music2, Disc3, ListMusic, User, BarChart3, X, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useUnifiedSearch } from '@/hooks/useUnifiedSearch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Song { id: string; title: string; artist?: string; cover_url?: string; play_count: number; duration?: number; genre?: string; }
interface Playlist { id: string; name: string; cover_url?: string; song_count?: number; user_id: string; }
interface Artist { id: string; artist_name?: string; full_name?: string; avatar_url?: string; total_plays: number; }
interface Album { id: string; title: string; cover_url?: string; play_count: number; genre?: string; user_id: string; }

const genres = ['All', 'Hip Hop', 'Pop', 'Rock', 'Jazz', 'Electronic', 'R&B', 'Gospel', 'Afrobeat', 'Amapiano'];

function formatPlays(count: number) {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return count.toLocaleString();
}

function ChartRow({ rank, image, title, subtitle, metric, rounded = false, onClick }: {
  rank: number; image?: string; title: string; subtitle: string; metric: string; rounded?: boolean; onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onClick}
      className="h-auto w-full justify-start gap-3 rounded-none border-b border-border/60 px-2 py-3.5 text-left whitespace-normal hover:bg-muted/40 last:border-b-0 sm:px-3"
    >
      <span className={`w-8 shrink-0 text-center text-xs font-bold tabular-nums ${rank === 1 ? 'text-accent' : 'text-muted-foreground'}`}>{String(rank).padStart(2, '0')}</span>
      <img src={image || '/placeholder.svg'} alt="" className={`h-12 w-12 shrink-0 object-cover ${rounded ? 'rounded-full' : 'rounded-md'}`} />
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-semibold text-foreground">{title}</span>
        <span className="mt-0.5 block truncate text-xs text-muted-foreground">{subtitle}</span>
      </span>
      <span className="flex max-w-[88px] shrink-0 items-center gap-1 text-right text-[11px] font-medium text-muted-foreground sm:max-w-none sm:text-xs">
        <span className="truncate">{metric}</span><ChevronRight className="h-4 w-4" />
      </span>
    </Button>
  );
}

const Charts = () => {
  const [topSongs, setTopSongs] = useState<Song[]>([]);
  const [topAlbums, setTopAlbums] = useState<Album[]>([]);
  const [topPlaylists, setTopPlaylists] = useState<Playlist[]>([]);
  const [topArtists, setTopArtists] = useState<Artist[]>([]);
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [loading, setLoading] = useState(true);
  const { query, setQuery } = useUnifiedSearch();
  const navigate = useNavigate();

  useEffect(() => { loadAll(); /* eslint-disable-next-line */ }, [selectedGenre]);

  const loadAll = async () => {
    setLoading(true);
    try {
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
          playlists.map(async (playlist) => {
            const { count } = await supabase.from('playlist_songs').select('*', { count: 'exact', head: true }).eq('playlist_id', playlist.id);
            return { ...playlist, song_count: count || 0 };
          }),
        );
        setTopPlaylists(playlistsWithCounts);
      }

      const { data: artists } = await supabase.from('profiles').select('id, artist_name, full_name, avatar_url, total_plays').order('total_plays', { ascending: false }).limit(10);
      setTopArtists(artists || []);
    } catch (error) {
      console.error('Error loading charts:', error);
    } finally {
      setLoading(false);
    }
  };

  const q = query.trim().toLowerCase();
  const matches = (value?: string | null) => !q || (value || '').toLowerCase().includes(q);
  const filteredSongs = useMemo(() => topSongs.filter((song) => matches(song.title) || matches(song.artist)), [topSongs, q]);
  const filteredAlbums = useMemo(() => topAlbums.filter((album) => matches(album.title) || matches(album.genre)), [topAlbums, q]);
  const filteredPlaylists = useMemo(() => topPlaylists.filter((playlist) => matches(playlist.name)), [topPlaylists, q]);
  const filteredArtists = useMemo(() => topArtists.filter((artist) => matches(artist.artist_name) || matches(artist.full_name)), [topArtists, q]);

  return (
    <div className="min-h-screen bg-background pb-40">
      <Navigation />
      <main className="mx-auto max-w-3xl px-4 sm:px-6">
        <header className="space-y-4 pb-5 pt-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-accent">XENCO · LIBERIA</p>
              <h1 className="text-3xl font-bold leading-tight text-foreground">Top Charts</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">The songs, albums, and artists listeners return to.</p>
            </div>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border bg-card text-primary">
              <BarChart3 className="h-5 w-5" />
            </span>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search charts"
              aria-label="Search charts"
              className="h-11 rounded-lg border-border bg-card pl-10 pr-10"
            />
            {query && (
              <Button type="button" variant="ghost" size="icon" aria-label="Clear search" onClick={() => setQuery('')} className="absolute right-1 top-1/2 h-9 w-9 -translate-y-1/2">
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </header>

        {!q && topSongs[0] && !loading && (
          <section className="mb-5 overflow-hidden rounded-lg border border-border bg-card">
            <Button type="button" variant="ghost" onClick={() => navigate(`/song/${topSongs[0].id}`)} className="h-auto w-full justify-start gap-3 whitespace-normal px-3 py-3 text-left hover:bg-muted/40 sm:gap-4 sm:px-4">
              <img src={topSongs[0].cover_url || '/placeholder.svg'} alt="" className="h-16 w-16 shrink-0 rounded-md object-cover" />
              <span className="min-w-0 flex-1">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.16em] text-accent">Currently number one</span>
                <span className="block truncate text-base font-semibold text-foreground">{topSongs[0].title}</span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">{topSongs[0].artist || 'Unknown artist'} · {formatPlays(topSongs[0].play_count)} plays</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Button>
          </section>
        )}

        <div className="pb-4">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {genres.map((genre) => (
              <Button
                key={genre}
                type="button"
                size="sm"
                variant={selectedGenre === genre ? 'default' : 'outline'}
                onClick={() => setSelectedGenre(genre)}
                className="h-9 shrink-0 rounded-full px-4 text-xs"
              >
                {genre}
              </Button>
            ))}
          </div>
        </div>

        <Tabs defaultValue="songs" className="w-full">
          <div className="sticky top-14 z-30 -mx-4 border-y border-border/60 bg-background/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6">
            <TabsList className="grid h-11 w-full grid-cols-4 rounded-full bg-muted p-1">
              <TabsTrigger value="songs" className="min-w-0 gap-1 rounded-full px-1 text-[11px] data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"><Music2 className="h-3.5 w-3.5 shrink-0" />Songs</TabsTrigger>
              <TabsTrigger value="albums" className="min-w-0 gap-1 rounded-full px-1 text-[11px] data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"><Disc3 className="h-3.5 w-3.5 shrink-0" />Albums</TabsTrigger>
              <TabsTrigger value="playlists" className="min-w-0 gap-1 rounded-full px-1 text-[11px] data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"><ListMusic className="h-3.5 w-3.5 shrink-0" />Lists</TabsTrigger>
              <TabsTrigger value="artists" className="min-w-0 gap-1 rounded-full px-1 text-[11px] data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"><User className="h-3.5 w-3.5 shrink-0" />Artists</TabsTrigger>
            </TabsList>
          </div>

          {loading ? (
            <div className="space-y-3 py-5" aria-label="Loading charts">
              {[...Array(6)].map((_, index) => (
                <div key={index} className="flex animate-pulse items-center gap-3 py-2">
                  <div className="h-8 w-8 rounded-md bg-muted" />
                  <div className="h-12 w-12 rounded-md bg-muted" />
                  <div className="flex-1 space-y-2"><div className="h-3 w-2/3 rounded bg-muted" /><div className="h-3 w-1/3 rounded bg-muted" /></div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <TabsContent value="songs" className="mt-0 py-4">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">Songs</h2>
                  <span className="text-xs text-muted-foreground">Top {filteredSongs.length}</span>
                </div>
                <div className="border-y border-border/60">
                  {filteredSongs.length === 0 ? <p className="px-4 py-8 text-center text-sm text-muted-foreground">No matching songs.</p> : filteredSongs.slice(0, 10).map((song, index) => (
                    <ChartRow key={song.id} rank={index + 1} image={song.cover_url} title={song.title} subtitle={song.artist || 'Unknown artist'} metric={`${formatPlays(song.play_count)} plays`} onClick={() => navigate(`/song/${song.id}`)} />
                  ))}
                </div>
                <Button type="button" variant="ghost" onClick={() => navigate('/charts/songs')} className="mt-2 w-full justify-between text-sm text-primary">View all songs <ChevronRight className="h-4 w-4" /></Button>
              </TabsContent>

              <TabsContent value="albums" className="mt-0 py-4">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">Albums</h2>
                  <span className="text-xs text-muted-foreground">Top {filteredAlbums.length}</span>
                </div>
                <div className="border-y border-border/60">
                  {filteredAlbums.length === 0 ? <p className="px-4 py-8 text-center text-sm text-muted-foreground">No matching albums.</p> : filteredAlbums.map((album, index) => (
                    <ChartRow key={album.id} rank={index + 1} image={album.cover_url} title={album.title} subtitle={album.genre || 'Album'} metric={`${formatPlays(album.play_count)} plays`} onClick={() => navigate(`/album/${album.id}`)} />
                  ))}
                </div>
                <Button type="button" variant="ghost" onClick={() => navigate('/charts/albums')} className="mt-2 w-full justify-between text-sm text-primary">View all albums <ChevronRight className="h-4 w-4" /></Button>
              </TabsContent>

              <TabsContent value="playlists" className="mt-0 py-4">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">Playlists</h2>
                  <span className="text-xs text-muted-foreground">Top {filteredPlaylists.length}</span>
                </div>
                <div className="border-y border-border/60">
                  {filteredPlaylists.length === 0 ? <p className="px-4 py-8 text-center text-sm text-muted-foreground">No matching playlists.</p> : filteredPlaylists.map((playlist, index) => (
                    <ChartRow key={playlist.id} rank={index + 1} image={playlist.cover_url} title={playlist.name} subtitle={`${playlist.song_count || 0} songs`} metric="Playlist" onClick={() => navigate(`/playlist/${playlist.id}`)} />
                  ))}
                </div>
                <Button type="button" variant="ghost" onClick={() => navigate('/charts/playlists')} className="mt-2 w-full justify-between text-sm text-primary">View all playlists <ChevronRight className="h-4 w-4" /></Button>
              </TabsContent>

              <TabsContent value="artists" className="mt-0 py-4">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">Artists</h2>
                  <span className="text-xs text-muted-foreground">Top {filteredArtists.length}</span>
                </div>
                <div className="border-y border-border/60">
                  {filteredArtists.length === 0 ? <p className="px-4 py-8 text-center text-sm text-muted-foreground">No matching artists.</p> : filteredArtists.map((artist, index) => (
                    <ChartRow key={artist.id} rank={index + 1} image={artist.avatar_url} rounded title={artist.artist_name || artist.full_name || 'Unknown artist'} subtitle="Artist" metric={`${formatPlays(artist.total_plays)} plays`} onClick={() => navigate(`/profile/${artist.id}`)} />
                  ))}
                </div>
                <Button type="button" variant="ghost" onClick={() => navigate('/charts/artists')} className="mt-2 w-full justify-between text-sm text-primary">View all artists <ChevronRight className="h-4 w-4" /></Button>
              </TabsContent>
            </>
          )}
        </Tabs>
      </main>
      <MobileBottomNav />
    </div>
  );
};

export default Charts;
