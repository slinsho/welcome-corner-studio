import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { supabase } from '@/integrations/supabase/client';
import { Search, Music, User, ListMusic, X, TrendingUp, Album as AlbumIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';

interface Song {
  id: string;
  title: string;
  artist?: string;
  cover_url?: string;
  play_count: number;
  genre?: string;
}

interface Profile {
  id: string;
  artist_name?: string;
  full_name?: string;
  avatar_url?: string;
}

interface Playlist {
  id: string;
  name: string;
  cover_url?: string;
  song_count?: number;
}

interface Album {
  id: string;
  title: string;
  cover_url?: string;
  genre?: string;
}

type TabType = 'top' | 'songs' | 'albums' | 'artists';

const GENRE_COLORS: Record<string, string> = {
  'Afrobeat': 'from-orange-600 to-amber-500',
  'Hip-hop': 'from-violet-600 to-purple-500',
  'R&B': 'from-pink-600 to-rose-500',
  'Gospel': 'from-sky-600 to-blue-500',
  'Reggae': 'from-green-600 to-emerald-500',
  'Pop': 'from-fuchsia-600 to-pink-500',
  'Rock': 'from-red-600 to-orange-500',
  'Jazz': 'from-amber-600 to-yellow-500',
  'Country': 'from-lime-600 to-green-500',
  'Electronic': 'from-cyan-600 to-teal-500',
  'Classical': 'from-indigo-600 to-blue-500',
  'Alternative': 'from-slate-600 to-gray-500',
};

const SearchPage = () => {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('top');
  const [songs, setSongs] = useState<Song[]>([]);
  const [artists, setArtists] = useState<Profile[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();

  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) setRecentSearches(JSON.parse(saved));
    loadGenres();
  }, []);

  useEffect(() => {
    if (query.trim()) {
      searchAll();
    } else {
      setSongs([]);
      setArtists([]);
      setPlaylists([]);
      setAlbums([]);
    }
  }, [query]);

  const loadGenres = async () => {
    const { data } = await supabase
      .from('songs')
      .select('genre')
      .not('genre', 'is', null);
    if (data) {
      const unique = [...new Set(data.map(s => s.genre).filter(Boolean) as string[])];
      setGenres(unique.slice(0, 8));
    }
  };

  const searchAll = async () => {
    if (!query.trim()) return;
    try {
      setLoading(true);
      const [songsRes, artistsRes, playlistsRes, albumsRes] = await Promise.all([
        supabase.from('songs').select('id, title, artist, cover_url, play_count, genre')
          .or(`title.ilike.%${query}%,artist.ilike.%${query}%,genre.ilike.%${query}%`).order('play_count', { ascending: false }).limit(20),
        supabase.from('profiles').select('id, artist_name, full_name, avatar_url')
          .or(`artist_name.ilike.%${query}%,full_name.ilike.%${query}%`).limit(10),
        supabase.from('playlists').select('id, name, cover_url').ilike('name', `%${query}%`).eq('is_public', true).limit(10),
        supabase.from('albums').select('id, title, cover_url, genre').ilike('title', `%${query}%`).limit(10),
      ]);
      setSongs(songsRes.data || []);
      setArtists(artistsRes.data || []);
      setPlaylists((playlistsRes.data || []).map(p => ({ ...p, song_count: 0 })));
      setAlbums(albumsRes.data || []);
    } catch (error) {
      console.error('Error searching:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveSearch = (searchQuery: string) => {
    const updated = [searchQuery, ...recentSearches.filter(s => s !== searchQuery)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('recentSearches');
  };

  const tabs: { key: TabType; label: string }[] = [
    { key: 'top', label: 'Top' },
    { key: 'songs', label: 'Songs' },
    { key: 'albums', label: 'Albums' },
    { key: 'artists', label: 'Artists' },
  ];

  const totalResults = songs.length + artists.length + albums.length + playlists.length;

  const renderResults = () => {
    if (!query) return null;

    if (!loading && totalResults === 0) {
      return (
        <div className="text-center py-12">
          <Search className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">{t('general.noResults')}</h3>
          <p className="text-sm text-muted-foreground">Try searching for something else</p>
        </div>
      );
    }

    return (
      <div className="space-y-4 mt-4">
        {/* Top / Songs */}
        {(activeTab === 'top' || activeTab === 'songs') && songs.length > 0 && (
          <section>
            {activeTab === 'top' && (
              <p className="text-xs text-muted-foreground mb-2 px-1">
                {songs.length} results found
              </p>
            )}
            <div className="space-y-1.5">
              {songs.map((song) => (
                <div
                  key={song.id}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/50 transition-smooth touch-feedback cursor-pointer"
                  onClick={() => { saveSearch(query); navigate(`/song/${song.id}`); }}
                >
                  <img src={song.cover_url || '/placeholder.svg'} alt={song.title}
                    className="w-12 h-12 rounded-lg object-cover" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm text-foreground truncate">{song.title}</h3>
                    <p className="text-xs text-muted-foreground truncate">{song.artist || 'Unknown Artist'} · Song</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-primary">
                    <TrendingUp className="h-3 w-3" />
                    <span>{song.play_count}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Albums */}
        {(activeTab === 'top' || activeTab === 'albums') && albums.length > 0 && (
          <section>
            {activeTab === 'top' && (
              <div className="flex items-center gap-2 mb-2">
                <AlbumIcon className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">Albums</h2>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              {albums.map((album) => (
                <div key={album.id} className="cursor-pointer touch-feedback"
                  onClick={() => { saveSearch(query); navigate(`/album/${album.id}`); }}>
                  <div className="relative mb-2 overflow-hidden rounded-xl">
                    <img src={album.cover_url || '/placeholder.svg'} alt={album.title}
                      className="w-full aspect-square object-cover" />
                  </div>
                  <h3 className="font-semibold text-xs text-foreground truncate">{album.title}</h3>
                  <p className="text-xs text-muted-foreground truncate">{album.genre || 'Album'}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Artists */}
        {(activeTab === 'top' || activeTab === 'artists') && artists.length > 0 && (
          <section>
            {activeTab === 'top' && (
              <div className="flex items-center gap-2 mb-2">
                <User className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">Artists</h2>
              </div>
            )}
            <div className="space-y-1.5">
              {artists.map((artist) => (
                <div key={artist.id}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/50 transition-smooth touch-feedback cursor-pointer"
                  onClick={() => { saveSearch(query); navigate(`/profile/${artist.id}`); }}>
                  <img src={artist.avatar_url || '/placeholder.svg'}
                    alt={artist.artist_name || artist.full_name || 'Artist'}
                    className="w-12 h-12 rounded-full object-cover border-2 border-primary/20" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm text-foreground truncate">
                      {artist.artist_name || artist.full_name || 'Unknown'}
                    </h3>
                    <p className="text-xs text-muted-foreground">Artist</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background pb-40">
      <Navigation />

      <div className="px-4 py-3">
        {/* Search Header */}
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-foreground mb-3 tracking-tight">{t('nav.search')}</h1>

          <form onSubmit={(e) => { e.preventDefault(); if (query.trim()) saveSearch(query.trim()); }} className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="What do you want to listen to?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-12 pr-12 h-12 bg-card border-border/30 focus:border-primary rounded-2xl text-foreground"
              autoFocus
            />
            {query && (
              <button type="button" onClick={() => setQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground touch-feedback">
                <X className="h-5 w-5" />
              </button>
            )}
          </form>
        </div>

        {/* Tabs - only when searching */}
        {query && (
          <div className="flex gap-2 mb-2 overflow-x-auto scrollbar-hide">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-smooth ${
                  activeTab === tab.key
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Recent Searches */}
        {!query && recentSearches.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-foreground">Trending Right Now</h2>
              <Button variant="ghost" size="sm" onClick={clearRecentSearches} className="text-primary text-xs">
                Show All
              </Button>
            </div>
            <div className="space-y-1.5">
              {recentSearches.map((search, index) => (
                <div key={index}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/50 touch-feedback cursor-pointer"
                  onClick={() => setQuery(search)}>
                  <Search className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <span className="text-sm text-foreground">{search}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Explore Categories - when no search */}
        {!query && genres.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-foreground mb-3">Explore Categories</h2>
            <div className="grid grid-cols-2 gap-3">
              {genres.map((genre) => {
                const colorClass = GENRE_COLORS[genre] || 'from-primary to-accent';
                return (
                  <button
                    key={genre}
                    onClick={() => setQuery(genre)}
                    className={`relative h-24 rounded-2xl bg-gradient-to-br ${colorClass} overflow-hidden touch-feedback group`}
                  >
                    <span className="absolute bottom-3 left-3 text-sm font-bold text-white drop-shadow-lg">{genre}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Search Results */}
        {renderResults()}
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default SearchPage;
