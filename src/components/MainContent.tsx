import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgeCheck, ChevronRight, Eye, ListMusic, MapPin, Music2, Play, Shuffle, Swords, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAudio } from '@/contexts/AudioContext';
import { useDailyMixes } from '@/hooks/useListenHistory';
import { optimizedImage } from '@/lib/imageOptimization';
import StoriesStrip from './StoriesStrip';
import homeArtistImage from '@/assets/monrovia-home-artist.jpg';
import mixCover1 from '@/assets/mix-covers/daily-mix-1.png.asset.json';
import mixCover2 from '@/assets/mix-covers/daily-mix-2.png.asset.json';
import mixCover3 from '@/assets/mix-covers/daily-mix-3.png.asset.json';
import mixCover4 from '@/assets/mix-covers/daily-mix-4.png.asset.json';
import mixCover5 from '@/assets/mix-covers/daily-mix-5.png.asset.json';

const dailyMixCovers = [mixCover1.url, mixCover2.url, mixCover3.url, mixCover4.url, mixCover5.url];

interface HomeAlbum {
  id: string;
  title: string;
  cover_url: string | null;
  genre: string | null;
  play_count: number;
}

interface HomeSong {
  id: string;
  title: string;
  artist?: string | null;
  cover_url?: string | null;
  audio_url?: string | null;
  genre?: string | null;
}

interface HomeBattleRow {
  id: string;
  song_a_id: string;
  song_b_id: string;
  song_a_votes: number;
  song_b_votes: number;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  is_settled: boolean | null;
}

interface HomeBattle extends HomeBattleRow {
  song_a: HomeSong | null;
  song_b: HomeSong | null;
}

interface TrendingSong extends HomeSong { play_count: number | null }
interface HomeReel { id: string; thumbnail_url: string | null; view_count: number; caption: string | null; user_id: string; artist: string }
interface HomeArtist { id: string; artist_name: string | null; username: string | null; avatar_url: string | null; is_verified: boolean; monthly_listeners: number | null }
interface HomePlaylist { id: string; name: string; cover_url: string | null; view_count: number }

interface DailyMixCard {
  id: string;
  name: string;
  genre: string;
  songs: HomeSong[];
  cover_urls: (string | null)[];
}

const genreTiles = [
  { name: 'Hipco', genre: 'hipco', note: 'Street rap in Liberian English', accent: 'bg-primary', style: 'bg-primary text-primary-foreground' },
  { name: 'Gbema', genre: 'gbema', note: 'Rooted in Gola drums', accent: 'bg-destructive', style: 'bg-destructive/10 text-foreground' },
  { name: 'Trapco', genre: 'trapco', note: 'Hipco on trap beats', accent: 'bg-liberia-blue', style: 'bg-liberia-blue/20 text-foreground' },
  { name: 'Gospel', genre: 'gospel', note: 'Sunday choirs, Monday heat', accent: 'bg-foreground', style: 'bg-foreground/10 text-foreground' },
];

const MainContent = () => {
  const [albums, setAlbums] = useState<HomeAlbum[]>([]);
  const [battles, setBattles] = useState<HomeBattle[]>([]);
  const [trending, setTrending] = useState<TrendingSong[]>([]);
  const [reels, setReels] = useState<HomeReel[]>([]);
  const [artists, setArtists] = useState<HomeArtist[]>([]);
  const [playlists, setPlaylists] = useState<HomePlaylist[]>([]);
  const [mixes, setMixes] = useState<DailyMixCard[]>([]);
  const [loading, setLoading] = useState(true);
  const { generateMixes } = useDailyMixes();
  const { playSong } = useAudio();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const loadHomeContent = async () => {
      setLoading(true);
      try {
        const [albumResult, battleResult, generatedMixes, songResult, reelResult, artistResult, playlistResult] = await Promise.all([
          supabase
            .from('albums')
            .select('id, title, cover_url, genre, play_count')
            .order('play_count', { ascending: false })
            .limit(10),
          supabase
            .from('battles')
            .select('id, song_a_id, song_b_id, song_a_votes, song_b_votes, status, starts_at, ends_at, is_settled')
            .eq('status', 'active')
            .order('created_at', { ascending: false })
            .limit(10),
          generateMixes(),
          supabase.from('songs').select('id, title, artist, cover_url, audio_url, genre, play_count')
            .order('play_count', { ascending: false }).limit(8),
          supabase.from('video_posts').select('id, thumbnail_url, view_count, caption, user_id')
            .or('is_libtube.eq.false,is_libtube.is.null').lte('duration', 60)
            .order('view_count', { ascending: false }).limit(10),
          supabase.from('profiles').select('id, artist_name, username, avatar_url, is_verified, monthly_listeners')
            .not('artist_name', 'is', null).order('monthly_listeners', { ascending: false, nullsFirst: false }).limit(10),
          supabase.from('playlists').select('id, name, cover_url, view_count')
            .eq('is_public', true).order('view_count', { ascending: false }).limit(10),
        ]);

        if (!active) return;
        setAlbums((albumResult.data as HomeAlbum[] | null) || []);
        setMixes((generatedMixes as DailyMixCard[]) || []);
        setTrending((songResult.data as TrendingSong[] | null) || []);
        setArtists((artistResult.data as HomeArtist[] | null) || []);
        setPlaylists((playlistResult.data as HomePlaylist[] | null) || []);
        const reelRows = reelResult.data || [];
        const reelOwnerIds = [...new Set(reelRows.map((r) => r.user_id))];
        const { data: owners } = reelOwnerIds.length
          ? await supabase.from('profiles').select('id, artist_name, username').in('id', reelOwnerIds)
          : { data: [] as { id: string; artist_name: string | null; username: string | null }[] };
        if (!active) return;
        const ownerMap = new Map((owners || []).map((o) => [o.id, o.artist_name || o.username || 'Artist']));
        setReels(reelRows.map((r) => ({ ...r, artist: ownerMap.get(r.user_id) || 'Artist' })));

        const now = Date.now();
        const liveBattles = ((battleResult.data as HomeBattleRow[] | null) || []).filter((battle) => {
          const startedAt = battle.starts_at ? new Date(battle.starts_at).getTime() : 0;
          const endsAt = battle.ends_at ? new Date(battle.ends_at).getTime() : Number.POSITIVE_INFINITY;
          return battle.status === 'active' && !battle.is_settled && startedAt <= now && endsAt > now;
        });
        const songIds = [...new Set(liveBattles.flatMap((b) => [b.song_a_id, b.song_b_id]))];
        const { data: songs } = songIds.length
          ? await supabase.from('songs').select('id, title, artist, cover_url, audio_url, genre').in('id', songIds)
          : { data: [] as HomeSong[] };
        if (!active) return;
        const songMap = new Map((songs || []).map((song) => [song.id, song]));
        setBattles(liveBattles.map((b) => ({ ...b, song_a: songMap.get(b.song_a_id) || null, song_b: songMap.get(b.song_b_id) || null })));
      } catch (error) {
        console.error('Error loading home content:', error);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadHomeContent();
    return () => { active = false; };
  }, [generateMixes]);

  const playMix = (mix: DailyMixCard) => {
    const playableSongs = mix.songs.flatMap((song) => song.audio_url ? [{
      id: song.id,
      title: song.title,
      artist: song.artist || undefined,
      cover_url: song.cover_url || undefined,
      audio_url: song.audio_url,
    }] : []);
    const firstSong = playableSongs[0];
    if (firstSong) playSong(firstSong, playableSongs);
  };

  const formatPlays = (count: number) => {
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
    return `${count}`;
  };

  const playTrending = (song: TrendingSong) => {
    const queue = trending.flatMap((t) => t.audio_url ? [{ id: t.id, title: t.title, artist: t.artist || undefined, cover_url: t.cover_url || undefined, audio_url: t.audio_url }] : []);
    const first = queue.find((q) => q.id === song.id);
    if (first) playSong(first, queue); else navigate(`/song/${song.id}`);
  };

  const sectionHeader = (id: string, title: string, to?: string, label = 'See all') => (
    <div className="flex items-center justify-between">
      <h2 id={id} className="border-l-[3px] border-primary pl-2.5 text-base font-bold text-foreground sm:text-lg">{title}</h2>
      {to && (
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-primary" onClick={() => navigate(to)}>
          {label} <ChevronRight className="ml-0.5 h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );

  const renderBattleSong = (song: HomeSong, isRight: boolean) => (
    <div className={`min-w-0 ${isRight ? 'text-right' : 'text-left'}`}>
      <img
        src={optimizedImage(song.cover_url, 192)}
        alt={song.title}
        className={`mb-1.5 h-12 w-12 rounded-full border-2 object-cover ${isRight ? 'ml-auto border-border' : 'border-primary'}`}
        loading="lazy"
      />
      <p className="truncate text-sm font-bold text-foreground">{song.artist || song.title}</p>
      <p className="truncate text-xs text-muted-foreground">{song.title}</p>
    </div>
  );

  return (
    <main className="min-w-0 flex-1">
      <div className="mx-auto max-w-6xl space-y-5 px-3 pb-28 pt-1 lg:space-y-7 lg:px-8 lg:pb-10">
        <div className="space-y-2">
        {/* 1. Stories */}
        <StoriesStrip />

        {/* 2. Sound of Liberia hero */}
        <section aria-labelledby="liberia-hero-title">
          <div className="relative isolate min-h-[210px] overflow-hidden rounded-xl border border-border/70 bg-card sm:min-h-[320px] lg:min-h-[360px]">
            <img
              src={homeArtistImage}
              alt="Liberian vocalist performing live in Monrovia"
              className="absolute inset-0 h-full w-full object-cover object-[66%_center]"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/70 to-transparent" />
            <div aria-hidden="true" className="absolute inset-y-0 left-0 z-10 flex w-2 flex-col overflow-hidden">
              {Array.from({ length: 15 }, (_, index) => (
                <span
                  key={index}
                  className={`min-h-2 flex-1 ${index % 3 === 0 ? 'bg-destructive' : index % 3 === 1 ? 'bg-foreground' : 'bg-liberia-blue'}`}
                />
              ))}
            </div>
            <div className="relative z-10 flex min-h-[210px] max-w-xl flex-col justify-end px-5 py-5 sm:min-h-[320px] sm:px-9 sm:py-9 lg:min-h-[360px]">
              <span className="mb-3 inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase text-primary">
                <MapPin className="h-3.5 w-3.5" /> Monrovia · Liberia
              </span>
              <h1 id="liberia-hero-title" className="max-w-md text-2xl font-extrabold leading-tight text-foreground sm:text-5xl">
                The Sound of <span className="text-primary">Liberia</span>
              </h1>
              <p className="mt-2 max-w-sm text-sm text-foreground/85 sm:text-base">
                Hipco, Gbema &amp; Trapco from Monrovia
              </p>
              <Button
                className="mt-4 h-9 w-fit rounded-full px-5 text-sm font-bold shadow-primary"
                onClick={() => navigate('/browse')}
              >
                <Play className="mr-2 h-4 w-4 fill-current" /> Listen now
              </Button>
            </div>
          </div>
        </section>
        </div>

        {/* Trending songs */}
        <section aria-labelledby="trending-title" className="space-y-2.5">
          {sectionHeader('trending-title', 'Trending songs', '/charts')}
          {trending.length === 0 && !loading ? (
            <p className="text-xs text-muted-foreground">Trending songs will appear here.</p>
          ) : (
            <ol className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              {trending.map((song, i) => (
                <li key={song.id}>
                  <button type="button" onClick={() => playTrending(song)} className="flex w-full items-center gap-3 rounded-md py-1.5 text-left hover:bg-muted/50">
                    <span className="w-4 text-center text-xs font-bold tabular-nums text-muted-foreground">{i + 1}</span>
                    <img src={optimizedImage(song.cover_url, 96)} alt="" className="h-10 w-10 rounded object-cover" loading="lazy" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-foreground">{song.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{song.artist || 'Unknown artist'}</span>
                    </span>
                    <span className="text-[11px] tabular-nums text-muted-foreground">{formatPlays(song.play_count || 0)}</span>
                    <Play className="h-4 w-4 text-primary" />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Reels */}
        <section aria-labelledby="reels-title" className="space-y-2.5">
          {sectionHeader('reels-title', 'Reels', '/feed')}
          {reels.length === 0 && !loading ? (
            <p className="text-xs text-muted-foreground">No reels yet.</p>
          ) : (
            <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
              {reels.map((reel) => (
                <button key={reel.id} type="button" onClick={() => navigate('/feed')}
                  className="relative aspect-[9/16] w-24 shrink-0 overflow-hidden rounded-lg bg-muted text-left sm:w-28" aria-label={`Reel by ${reel.artist}`}>
                  {reel.thumbnail_url && <img src={optimizedImage(reel.thumbnail_url, 256)} alt="" className="h-full w-full object-cover" loading="lazy" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent" />
                  <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded bg-background/70 px-1 text-[10px] font-semibold text-foreground">
                    <Eye className="h-2.5 w-2.5" /> {formatPlays(reel.view_count || 0)}
                  </span>
                  <span className="absolute inset-x-1.5 bottom-1.5 truncate text-[11px] font-semibold text-foreground">{reel.artist}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* 3. Hot in Monrovia */}
        <section aria-labelledby="hot-monrovia-title" className="space-y-2.5">
          {sectionHeader('hot-monrovia-title', 'Hot in Monrovia', '/charts/albums')}
          {loading ? (
            <div className="flex gap-4 overflow-hidden" aria-label="Loading albums">
              {[0, 1, 2].map((item) => <div key={item} className="aspect-square w-56 shrink-0 animate-pulse rounded-lg bg-muted sm:w-64" />)}
            </div>
          ) : albums.length === 0 ? (
            <div className="flex min-h-32 items-center gap-3 border-y border-border/60 py-5 text-muted-foreground">
              <Music2 className="h-5 w-5" />
              <p className="text-sm">Liberian albums will show here as they arrive.</p>
            </div>
          ) : (
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {albums.map((album, index) => (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => navigate(`/album/${album.id}`)}
                  className="group relative aspect-square w-40 shrink-0 snap-start overflow-hidden rounded-lg border border-border/50 bg-card text-left sm:w-48"
                >
                  <img
                    src={optimizedImage(album.cover_url, 512)}
                    alt={album.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/10 to-transparent" />
                  <span className={`absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold tabular-nums ${index === 0 ? 'bg-primary text-primary-foreground' : 'bg-background/90 text-foreground'}`}>
                    {index + 1}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-2.5">
                    <h3 className="truncate text-sm font-bold text-foreground">{album.title}</h3>
                    <p className="mt-0.5 truncate text-xs text-foreground/75">
                      {album.genre || 'Liberian sound'} · {formatPlays(album.play_count)} plays
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* 4. Explore by sound */}
        <section aria-labelledby="explore-sound-title" className="space-y-2.5">
          {sectionHeader('explore-sound-title', 'Explore by sound')}
          <div className="grid grid-cols-2 gap-2">
            {genreTiles.map((tile) => (
              <Button
                key={tile.genre}
                variant="ghost"
                onClick={() => navigate(`/browse?genre=${encodeURIComponent(tile.genre)}`)}
                className={`h-auto min-h-[66px] flex-col items-start justify-start rounded-lg border border-border/50 p-2.5 text-left hover:brightness-110 ${tile.style}`}
              >
                <span className={`mb-1.5 h-1 w-6 rounded-full ${tile.accent}`} />
                <span className="text-sm font-bold leading-tight">{tile.name}</span>
                <span className="mt-0.5 line-clamp-1 whitespace-normal text-left text-[10px] leading-snug opacity-80">{tile.note}</span>
              </Button>
            ))}
          </div>
        </section>

        {/* Artists to follow */}
        {artists.length > 0 && (
          <section aria-labelledby="artists-title" className="space-y-2.5">
            {sectionHeader('artists-title', 'Artists to follow', '/charts/artists')}
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {artists.map((artist) => (
                <button key={artist.id} type="button" onClick={() => navigate(`/profile/${artist.id}`)} className="w-[72px] shrink-0 text-center">
                  <img src={optimizedImage(artist.avatar_url, 160)} alt="" className="mx-auto h-16 w-16 rounded-full border border-border object-cover" loading="lazy" />
                  <span className="mt-1 flex items-center justify-center gap-0.5 text-xs font-semibold text-foreground">
                    <span className="truncate">{artist.artist_name || artist.username}</span>
                    {artist.is_verified && <BadgeCheck className="h-3 w-3 shrink-0 text-primary" />}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Live battles carousel */}
        <section aria-labelledby="live-battle-title" className="space-y-2.5">
          {sectionHeader('live-battle-title', 'Live battles', '/battles', 'All battles')}
          {battles.length === 0 ? (
            <div className="flex items-center gap-3 rounded-lg border border-border/70 bg-card p-3 text-muted-foreground">
              <Swords className="h-5 w-5 shrink-0 text-primary" />
              <p className="flex-1 text-xs">No live battle right now.</p>
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => navigate('/battles')}>Arena</Button>
            </div>
          ) : (
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {battles.map((battle) => {
                const total = battle.song_a_votes + battle.song_b_votes;
                const pct = total === 0 ? 50 : Math.round((battle.song_a_votes / total) * 100);
                return (
                  <article key={battle.id} className="w-[82%] max-w-sm shrink-0 snap-start rounded-lg border border-border/70 bg-card p-3">
                    <div className="mb-3 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-destructive" /> Live
                      </span>
                      <span className="inline-flex items-center gap-1 text-muted-foreground"><Users className="h-3 w-3" /> {total.toLocaleString()} votes</span>
                    </div>
                    {battle.song_a && battle.song_b ? (
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                        {renderBattleSong(battle.song_a, false)}
                        <span className="text-[10px] font-extrabold text-muted-foreground">VS</span>
                        {renderBattleSong(battle.song_b, true)}
                      </div>
                    ) : null}
                    <div className="mt-3">
                      <div className="flex h-2 overflow-hidden rounded-full bg-muted">
                        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                        <div className="h-full flex-1 bg-liberia-blue" />
                      </div>
                      <div className="mt-1 flex justify-between text-[11px] font-bold">
                        <span className="text-primary">{pct}%</span><span className="text-muted-foreground">{100 - pct}%</span>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" className="mt-2 h-8 w-full text-xs" onClick={() => navigate('/battles')}>Vote</Button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 6. Daily Mixes */}
        <section aria-labelledby="daily-mixes-title" className="space-y-2.5">
          {sectionHeader('daily-mixes-title', 'Daily Mixes', '/daily-mixes')}
          {loading ? (
            <div className="flex gap-4 overflow-hidden" aria-label="Loading mixes">
              {[0, 1, 2].map((item) => <div key={item} className="aspect-square w-40 shrink-0 animate-pulse rounded-lg bg-muted" />)}
            </div>
          ) : mixes.length === 0 ? (
            <div className="flex min-h-32 items-center gap-3 border-y border-border/60 py-5 text-muted-foreground">
              <Shuffle className="h-5 w-5" />
              <p className="text-sm">Listen to a few songs to build your first mix.</p>
            </div>
          ) : (
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {mixes.slice(0, 6).map((mix, index) => (
                <article key={mix.id} className="w-32 shrink-0 snap-start sm:w-40">
                  {(() => {
                    const realSongCover = mix.cover_urls.find(Boolean) || mix.songs.find((song) => song.cover_url)?.cover_url || null;
                    const cover = dailyMixCovers[index] || optimizedImage(realSongCover, 512) || dailyMixCovers[0];
                    return (
                  <button
                    type="button"
                    onClick={() => navigate('/daily-mixes')}
                    className="relative block aspect-square w-full overflow-hidden rounded-lg bg-card"
                    aria-label={`Open ${mix.name}`}
                  >
                    <img src={cover} alt={`${mix.name} cover art`} className="h-full w-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-background/75 to-transparent" />
                  </button>
                    );
                  })()}
                  <div className="mt-2 flex items-start justify-between gap-2">
                    <button type="button" onClick={() => navigate('/daily-mixes')} className="min-w-0 text-left">
                      <h3 className="truncate text-sm font-bold text-foreground">{mix.name}</h3>
                      <p className="truncate text-xs text-muted-foreground">{mix.genre} · {mix.songs.length} songs</p>
                    </button>
                    <Button
                      size="icon"
                      className="h-8 w-8 shrink-0 rounded-full"
                      aria-label={`Play ${mix.name}`}
                      onClick={() => playMix(mix)}
                    >
                      <Play className="h-4 w-4 fill-current" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        {/* Popular playlists */}
        {playlists.length > 0 && (
          <section aria-labelledby="playlists-title" className="space-y-2.5">
            {sectionHeader('playlists-title', 'Popular playlists', '/charts/playlists')}
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {playlists.map((pl) => (
                <button key={pl.id} type="button" onClick={() => navigate(`/playlist/${pl.id}`)} className="w-28 shrink-0 text-left">
                  <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-muted">
                    {pl.cover_url ? <img src={optimizedImage(pl.cover_url, 256)} alt="" className="h-full w-full object-cover" loading="lazy" /> : <ListMusic className="h-8 w-8 text-muted-foreground" />}
                  </div>
                  <p className="mt-1.5 truncate text-xs font-semibold text-foreground">{pl.name}</p>
                  <p className="text-[11px] text-muted-foreground">{formatPlays(pl.view_count || 0)} views</p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
};

export default MainContent;