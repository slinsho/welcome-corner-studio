import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight, MapPin, Music2, Play, Shuffle, Swords, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAudio } from '@/contexts/AudioContext';
import { useDailyMixes } from '@/hooks/useListenHistory';
import { optimizedImage } from '@/lib/imageOptimization';
import StoriesStrip from './StoriesStrip';
import homeArtistImage from '@/assets/monrovia-home-artist.jpg';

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
  const [liveBattle, setLiveBattle] = useState<HomeBattle | null>(null);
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
        const [albumResult, battleResult, generatedMixes] = await Promise.all([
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
        ]);

        if (!active) return;
        setAlbums((albumResult.data as HomeAlbum[] | null) || []);
        setMixes((generatedMixes as DailyMixCard[]) || []);

        const now = Date.now();
        const currentBattle = ((battleResult.data as HomeBattleRow[] | null) || []).find((battle) => {
          const startedAt = battle.starts_at ? new Date(battle.starts_at).getTime() : 0;
          const endsAt = battle.ends_at ? new Date(battle.ends_at).getTime() : Number.POSITIVE_INFINITY;
          return battle.status === 'active' && !battle.is_settled && startedAt <= now && endsAt > now;
        });

        if (!currentBattle) {
          setLiveBattle(null);
          return;
        }

        const songIds = [currentBattle.song_a_id, currentBattle.song_b_id];
        const { data: songs } = await supabase
          .from('songs')
          .select('id, title, artist, cover_url, audio_url, genre')
          .in('id', songIds);
        if (!active) return;

        const songMap = new Map((songs || []).map((song) => [song.id, song]));
        setLiveBattle({
          ...currentBattle,
          song_a: songMap.get(currentBattle.song_a_id) || null,
          song_b: songMap.get(currentBattle.song_b_id) || null,
        });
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

  const totalVotes = liveBattle ? liveBattle.song_a_votes + liveBattle.song_b_votes : 0;
  const votePercent = totalVotes === 0 || !liveBattle
    ? 50
    : Math.round((liveBattle.song_a_votes / totalVotes) * 100);

  const renderBattleSong = (song: HomeSong, isRight: boolean) => (
    <div className={`min-w-0 ${isRight ? 'text-right' : 'text-left'}`}>
      <img
        src={optimizedImage(song.cover_url, 192)}
        alt={song.title}
        className={`mb-2 h-16 w-16 rounded-full border-2 object-cover sm:h-20 sm:w-20 ${isRight ? 'ml-auto border-border' : 'border-primary'}`}
        loading="lazy"
      />
      <p className="truncate text-sm font-bold text-foreground">{song.artist || song.title}</p>
      <p className="truncate text-xs text-muted-foreground">{song.title}</p>
    </div>
  );

  return (
    <main className="min-w-0 flex-1">
      <div className="mx-auto max-w-6xl space-y-6 px-4 pb-32 pt-1 lg:space-y-8 lg:px-8 lg:pb-10">
        {/* 1. Stories */}
        <StoriesStrip />

        {/* 2. Sound of Liberia hero */}
        <section aria-labelledby="liberia-hero-title">
          <div className="relative isolate min-h-[270px] overflow-hidden rounded-xl border border-border/70 bg-card sm:min-h-[320px] lg:min-h-[360px]">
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
            <div className="relative z-10 flex min-h-[270px] max-w-xl flex-col justify-end px-6 py-7 sm:min-h-[320px] sm:px-9 sm:py-9 lg:min-h-[360px]">
              <span className="mb-3 inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase text-primary">
                <MapPin className="h-3.5 w-3.5" /> Monrovia · Liberia
              </span>
              <h1 id="liberia-hero-title" className="max-w-md text-3xl font-extrabold leading-tight text-foreground sm:text-5xl">
                The Sound of <span className="text-primary">Liberia</span>
              </h1>
              <p className="mt-2 max-w-sm text-sm text-foreground/85 sm:text-base">
                Hipco, Gbema &amp; Trapco from Monrovia
              </p>
              <Button
                className="mt-5 h-11 w-fit rounded-full px-6 font-bold shadow-primary"
                onClick={() => navigate('/browse')}
              >
                <Play className="mr-2 h-4 w-4 fill-current" /> Listen now
              </Button>
            </div>
          </div>
        </section>

        {/* 3. Hot in Monrovia */}
        <section aria-labelledby="hot-monrovia-title" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="hot-monrovia-title" className="border-l-4 border-primary pl-3 text-xl font-bold text-foreground sm:text-2xl">
              Hot in Monrovia
            </h2>
            <Button variant="ghost" size="sm" className="text-primary" onClick={() => navigate('/charts/albums')}>
              See all <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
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
            <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 scrollbar-hide">
              {albums.map((album, index) => (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => navigate(`/album/${album.id}`)}
                  className="group relative aspect-square w-[68vw] max-w-64 shrink-0 snap-start overflow-hidden rounded-lg border border-border/50 bg-card text-left sm:w-60"
                >
                  <img
                    src={optimizedImage(album.cover_url, 512)}
                    alt={album.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/10 to-transparent" />
                  <span className={`absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-base font-bold tabular-nums ${index === 0 ? 'bg-primary text-primary-foreground' : 'bg-background/90 text-foreground'}`}>
                    {index + 1}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <h3 className="truncate text-lg font-bold text-foreground">{album.title}</h3>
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
        <section aria-labelledby="explore-sound-title" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="explore-sound-title" className="border-l-4 border-primary pl-3 text-xl font-bold text-foreground sm:text-2xl">
              Explore by sound
            </h2>
            <Music2 className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {genreTiles.map((tile) => (
              <Button
                key={tile.genre}
                variant="ghost"
                onClick={() => navigate(`/browse?genre=${encodeURIComponent(tile.genre)}`)}
                className={`h-auto min-h-32 flex-col items-start justify-start rounded-lg border border-border/50 p-4 text-left hover:brightness-110 sm:min-h-36 sm:p-5 ${tile.style}`}
              >
                <span className={`mb-4 h-1 w-10 rounded-full ${tile.accent}`} />
                <span className="text-lg font-bold sm:text-xl">{tile.name}</span>
                <span className="mt-1 whitespace-normal text-left text-xs leading-relaxed opacity-80 sm:text-sm">{tile.note}</span>
              </Button>
            ))}
          </div>
        </section>

        {/* 5. Live battle */}
        <section aria-labelledby="live-battle-title" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="live-battle-title" className="border-l-4 border-primary pl-3 text-xl font-bold text-foreground sm:text-2xl">
              Battle Arena
            </h2>
            <Button variant="ghost" size="sm" className="text-primary" onClick={() => navigate('/battles')}>
              All battles <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
          <div className="rounded-lg border border-border/70 bg-card p-4 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-foreground">
                <span className="h-2.5 w-2.5 rounded-full bg-destructive" />
                {liveBattle ? 'Live battle' : 'Live from the arena'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5" /> {totalVotes.toLocaleString()} votes
              </span>
            </div>
            {liveBattle?.song_a && liveBattle.song_b ? (
              <>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  {renderBattleSong(liveBattle.song_a, false)}
                  <span className="text-xs font-extrabold text-muted-foreground sm:text-sm">VS</span>
                  {renderBattleSong(liveBattle.song_b, true)}
                </div>
                <div className="mt-5" aria-label={`${votePercent}% for ${liveBattle.song_a.title}, ${100 - votePercent}% for ${liveBattle.song_b.title}`}>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full bg-primary transition-[width]" style={{ width: `${votePercent}%` }} />
                    <div className="h-full flex-1 bg-liberia-blue" />
                  </div>
                  <div className="mt-1 flex justify-between text-xs font-bold">
                    <span className="text-primary">{votePercent}%</span>
                    <span className="text-muted-foreground">{100 - votePercent}%</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex min-h-28 items-center gap-3 text-muted-foreground">
                <Swords className="h-7 w-7 shrink-0 text-primary" />
                <p className="text-sm">No live battle right now. Check the arena for the next face-off.</p>
              </div>
            )}
            <Button variant="outline" className="mt-5 w-full" onClick={() => navigate('/battles')}>
              {liveBattle ? 'Vote in the battle' : 'Visit Battle Arena'}
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </section>

        {/* 6. Daily Mixes */}
        <section aria-labelledby="daily-mixes-title" className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 id="daily-mixes-title" className="border-l-4 border-primary pl-3 text-xl font-bold text-foreground sm:text-2xl">
                Daily Mixes
              </h2>
              <p className="mt-1 pl-4 text-xs text-muted-foreground">Made around your listening</p>
            </div>
            <Button variant="ghost" size="sm" className="text-primary" onClick={() => navigate('/daily-mixes')}>
              See all <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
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
            <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 scrollbar-hide">
              {mixes.slice(0, 6).map((mix) => (
                <article key={mix.id} className="w-40 shrink-0 snap-start sm:w-48">
                  <button
                    type="button"
                    onClick={() => navigate('/daily-mixes')}
                    className="relative block aspect-square w-full overflow-hidden rounded-lg bg-card"
                    aria-label={`Open ${mix.name}`}
                  >
                    <div className="grid h-full grid-cols-2 grid-rows-2">
                      {[0, 1, 2, 3].map((index) => (
                        <img
                          key={index}
                          src={optimizedImage(mix.cover_urls[index] || null, 192)}
                          alt=""
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ))}
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-background/75 to-transparent" />
                  </button>
                  <div className="mt-2 flex items-start justify-between gap-2">
                    <button type="button" onClick={() => navigate('/daily-mixes')} className="min-w-0 text-left">
                      <h3 className="truncate text-sm font-bold text-foreground">{mix.name}</h3>
                      <p className="truncate text-xs text-muted-foreground">{mix.genre} · {mix.songs.length} songs</p>
                    </button>
                    <Button
                      size="icon"
                      className="h-9 w-9 shrink-0 rounded-full"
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
      </div>
    </main>
  );
};

export default MainContent;