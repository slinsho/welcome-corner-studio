import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BarChart3, BadgeCheck, CalendarClock, CheckCircle2, Coins, Pause, Play, Share2, Swords, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { useAuth } from '@/contexts/AuthContext';
import { useAudio } from '@/contexts/AudioContext';
import { supabase } from '@/integrations/supabase/client';
import { shareContent } from '@/lib/shareUtils';
import { songIdForBattleSide, type BattleSide } from '@/lib/battleVoting';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

interface SongLite {
  id: string;
  title: string;
  artist: string | null;
  cover_url: string | null;
  audio_url: string | null;
  duration: number | null;
  genre: string | null;
  play_count?: number | null;
  user_id?: string;
  profiles?: { is_verified?: boolean | null } | null;
}

interface Battle {
  id: string;
  song_a_id: string;
  song_b_id: string;
  status: string;
  starts_at: string;
  ends_at: string;
  song_a_votes: number;
  song_b_votes: number;
  winner_song_id: string | null;
  vote_cost: number;
  prize_pool: number;
  cover_image_url: string | null;
  is_settled: boolean;
  created_at: string;
  song_a?: SongLite;
  song_b?: SongLite;
}

type BattleTab = 'live' | 'upcoming' | 'results';
type BattlePhase = BattleTab;

const fmtCount = (value: number | null | undefined) => {
  const count = value || 0;
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return `${count}`;
};

const fmtCoins = (value: number | null | undefined) =>
  Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });

const songPercentages = (battle: Battle) => {
  const total = battle.song_a_votes + battle.song_b_votes;
  const a = total ? Math.round((battle.song_a_votes / total) * 100) : 50;
  return { a, b: 100 - a, total };
};

const getCountdown = (date: string) => {
  const remaining = Math.max(0, new Date(date).getTime() - Date.now());
  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
  const minutes = Math.floor((remaining % 3_600_000) / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1_000);
  const pad = (value: number) => value.toString().padStart(2, '0');
  return days ? `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
};

const getPhase = (battle: Battle, now: number): BattlePhase => {
  if (battle.is_settled || new Date(battle.ends_at).getTime() <= now) return 'results';
  if (new Date(battle.starts_at).getTime() > now) return 'upcoming';
  return 'live';
};

const Battles = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isPlaying: musicPlaying, togglePlay: toggleMusic } = useAudio();
  const [battles, setBattles] = useState<Battle[]>([]);
  const [userVotes, setUserVotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [statsBattle, setStatsBattle] = useState<Battle | null>(null);
  const [, setTick] = useState(0);
  const previewRef = useRef<HTMLAudioElement | null>(null);
  const wasMusicPlaying = useRef(false);

  const requestedTab = searchParams.get('tab');
  const activeTab: BattleTab = requestedTab === 'upcoming' || requestedTab === 'results' ? requestedTab : 'live';

  const loadBattles = useCallback(async () => {
    setLoading(true);
    try {
      const { data: rows, error } = await supabase
        .from('battles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      if (!rows?.length) {
        setBattles([]);
        setUserVotes({});
        return;
      }

      const songIds = [...new Set(rows.flatMap((battle) => [battle.song_a_id, battle.song_b_id]))];
      const { data: songs, error: songError } = await supabase
        .from('songs')
        .select('id, title, artist, cover_url, audio_url, duration, genre, play_count, user_id')
        .in('id', songIds);
      if (songError) throw songError;
      const ownerIds = [...new Set((songs || []).map((song) => song.user_id).filter(Boolean))];
      const { data: profiles } = ownerIds.length
        ? await supabase.from('profiles').select('id, is_verified').in('id', ownerIds)
        : { data: [] as { id: string; is_verified: boolean }[] };
      const profileMap = new Map((profiles || []).map((profile) => [profile.id, profile]));
      const songMap = new Map((songs || []).map((song) => [song.id, {
        ...song,
        profiles: song.user_id ? profileMap.get(song.user_id) || null : null,
      } as SongLite]));
      setBattles(rows.map((battle) => ({
        ...battle,
        song_a: songMap.get(battle.song_a_id),
        song_b: songMap.get(battle.song_b_id),
      })) as Battle[]);

      if (user) {
        const { data: votes, error: voteError } = await supabase
          .from('battle_votes')
          .select('battle_id, voted_song_id')
          .eq('user_id', user.id);
        if (voteError) throw voteError;
        setUserVotes(Object.fromEntries((votes || []).map((vote) => [vote.battle_id, vote.voted_song_id])));
      } else {
        setUserVotes({});
      }
    } catch (error) {
      console.error('[Battles] Could not load battles:', error);
      toast.error('Battles could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void loadBattles(); }, [loadBattles]);
  useEffect(() => {
    const timer = window.setInterval(() => setTick((tick) => tick + 1), 1_000);
    return () => {
      window.clearInterval(timer);
      previewRef.current?.pause();
      previewRef.current = null;
    };
  }, []);

  const now = Date.now();
  const groupedBattles: Record<BattleTab, Battle[]> = { live: [], upcoming: [], results: [] };
  battles.forEach((battle) => groupedBattles[getPhase(battle, now)].push(battle));
  const displayedBattles = groupedBattles[activeTab];
  const activePrizePool = groupedBattles.live.reduce((total, battle) => total + Number(battle.prize_pool || 0), 0);

  const selectTab = (tab: BattleTab) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (tab === 'live') next.delete('tab');
      else next.set('tab', tab);
      return next;
    }, { replace: true });
  };

  const togglePreview = (key: string, url?: string | null) => {
    if (!url) return;
    if (previewing === key) {
      previewRef.current?.pause();
      setPreviewing(null);
      if (wasMusicPlaying.current) { wasMusicPlaying.current = false; toggleMusic(); }
      return;
    }
    previewRef.current?.pause();
    if (musicPlaying) { wasMusicPlaying.current = true; toggleMusic(); }
    const audio = new Audio(url);
    audio.crossOrigin = 'anonymous';
    previewRef.current = audio;
    audio.onended = () => {
      setPreviewing(null);
      if (wasMusicPlaying.current) { wasMusicPlaying.current = false; toggleMusic(); }
    };
    audio.play().then(() => setPreviewing(key)).catch(() => toast.error('Preview failed'));
  };

  const handleVote = async (battle: Battle, side: BattleSide) => {
    if (!user) { toast.error('Log in to vote'); return; }
    if (userVotes[battle.id]) { toast.info('You already voted!'); return; }
    setVoting(battle.id);
    try {
      const votedSongId = songIdForBattleSide(battle, side);
      const { data, error } = await supabase.rpc('cast_battle_vote', {
        p_battle_id: battle.id,
        p_voted_song_id: votedSongId,
      });
      if (error) throw error;
      if (data === false) { toast.error('Cannot vote — check coin balance or battle status'); return; }
      toast.success(`Vote for ${side} is in! Coins were staked into the prize pool.`);
      setUserVotes((previous) => ({ ...previous, [battle.id]: votedSongId }));
      void loadBattles();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to vote';
      if (message.toLowerCase().includes('already')) toast.info('You already voted!');
      else if (message.toLowerCase().includes('not enough')) toast.error(message);
      else toast.error(message);
    } finally {
      setVoting(null);
    }
  };

  const handleShare = (battle: Battle) => {
    shareContent({
      title: `Live battle: ${battle.song_a?.title || 'Artist A'} vs ${battle.song_b?.title || 'Artist B'}`,
      text: `Choose your side in L-Music: ${battle.song_a?.artist || battle.song_a?.title} vs ${battle.song_b?.artist || battle.song_b?.title}`,
      url: `${window.location.origin}/battles#${battle.id}`,
    });
  };

  const tabLabels: { key: BattleTab; label: string }[] = [
    { key: 'live', label: `Live (${groupedBattles.live.length})` },
    { key: 'upcoming', label: `Upcoming (${groupedBattles.upcoming.length})` },
    { key: 'results', label: 'Results' },
  ];

  return (
    <div className="min-h-screen bg-background pb-32 text-foreground lg:pb-8">
      <Navigation />
      <main className="mx-auto max-w-2xl space-y-4 px-4 pb-6 pt-3">
        <header className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-black tracking-[0.12em]">BATTLE ARENA</h1>
          <div className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 text-xs font-bold text-primary">
            <Coins className="h-4 w-4" /> {fmtCoins(activePrizePool)} pool
          </div>
        </header>

        <div role="tablist" aria-label="Battle categories" className="grid grid-cols-3 rounded-full border border-border bg-secondary p-1">
          {tabLabels.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => selectTab(key)}
              className={`h-9 rounded-full px-2 text-xs font-bold transition-colors ${activeTab === key ? 'bg-gradient-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-4" aria-label="Loading battles">
            {[0, 1].map((item) => <div key={item} className="h-[320px] animate-pulse rounded-xl border border-border bg-card" />)}
          </div>
        ) : displayedBattles.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-5 py-12 text-center">
            <Swords className="mx-auto mb-3 h-9 w-9 text-primary" />
            <h2 className="text-base font-bold">{activeTab === 'live' ? 'No live battles yet' : activeTab === 'upcoming' ? 'No upcoming battles' : 'No results yet'}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{activeTab === 'live' ? 'Check the upcoming tab for the next matchup.' : 'New matchups will show here when they are available.'}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayedBattles.map((battle) => (
              <ScoreboardBattleCard
                key={battle.id}
                battle={battle}
                phase={activeTab}
                votedSongId={userVotes[battle.id]}
                voting={voting === battle.id}
                previewing={previewing}
                onVote={(side) => void handleVote(battle, side)}
                onPreview={togglePreview}
                onShare={() => handleShare(battle)}
                onOpenStats={() => setStatsBattle(battle)}
              />
            ))}
          </div>
        )}
      </main>

      <MobileBottomNav />

      <Sheet open={!!statsBattle} onOpenChange={(open) => !open && setStatsBattle(null)}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-3xl">
          {statsBattle && <BattleStats battle={statsBattle} onOpenSong={(songId) => navigate(`/song/${songId}`)} />}
        </SheetContent>
      </Sheet>
    </div>
  );
};

function ScoreboardBattleCard({
  battle, phase, votedSongId, voting, previewing, onVote, onPreview, onShare, onOpenStats,
}: {
  battle: Battle;
  phase: BattlePhase;
  votedSongId?: string;
  voting: boolean;
  previewing: string | null;
  onVote: (side: BattleSide) => void;
  onPreview: (key: string, url?: string | null) => void;
  onShare: () => void;
  onOpenStats: () => void;
}) {
  const { a: percentA, b: percentB, total } = songPercentages(battle);
  const countdownTarget = phase === 'upcoming' ? battle.starts_at : battle.ends_at;
  const statusText = phase === 'live' ? `LIVE · ends in ${getCountdown(countdownTarget)}` : phase === 'upcoming' ? `UPCOMING · starts in ${getCountdown(countdownTarget)}` : 'FINAL RESULT';
  const disabled = phase !== 'live' || Boolean(votedSongId) || voting;

  return (
    <article aria-label={`${battle.song_a?.artist || 'Artist A'} versus ${battle.song_b?.artist || 'Artist B'}`} className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5 text-[11px] font-bold tracking-wide">
        <span className={`inline-flex items-center gap-2 ${phase === 'live' ? 'text-destructive' : phase === 'results' ? 'text-muted-foreground' : 'text-primary'}`}>
          {phase === 'live' ? <span className="h-2 w-2 animate-pulse rounded-full bg-destructive" /> : phase === 'upcoming' ? <CalendarClock className="h-3.5 w-3.5" /> : <Trophy className="h-3.5 w-3.5" />}
          {statusText}
        </span>
        <span className="text-accent">{fmtCoins(battle.prize_pool)} pool</span>
      </div>

      <div className="space-y-3 p-3.5 sm:p-4">
        <ScoreboardSide
          side="A"
          song={battle.song_a}
          percent={percentA}
          votes={battle.song_a_votes}
          selected={Boolean(votedSongId && votedSongId === battle.song_a_id)}
          disabled={disabled || !battle.song_a}
          phase={phase}
          previewing={previewing === `${battle.id}-a`}
          onVote={() => onVote('A')}
          onPreview={() => onPreview(`${battle.id}-a`, battle.song_a?.audio_url)}
        />

        <div className="flex items-center gap-3 py-0.5" aria-label="Versus">
          <span className="h-px flex-1 bg-border" />
          <span className="text-[11px] font-black tracking-[0.2em] text-muted-foreground">VS</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <ScoreboardSide
          side="B"
          song={battle.song_b}
          percent={percentB}
          votes={battle.song_b_votes}
          selected={Boolean(votedSongId && votedSongId === battle.song_b_id)}
          disabled={disabled || !battle.song_b}
          phase={phase}
          previewing={previewing === `${battle.id}-b`}
          onVote={() => onVote('B')}
          onPreview={() => onPreview(`${battle.id}-b`, battle.song_b?.audio_url)}
        />
      </div>

      {phase === 'results' && (
        <div className="flex items-center gap-2 border-t border-border bg-accent/10 px-4 py-3 text-sm font-bold">
          <Trophy className="h-4 w-4 shrink-0 text-accent" />
          <span className="truncate">Winner: {battle.winner_song_id === battle.song_b_id ? battle.song_b?.artist || battle.song_b?.title : battle.song_a?.artist || battle.song_a?.title}</span>
          <span className="ml-auto text-accent">{battle.winner_song_id === battle.song_b_id ? percentB : percentA}%</span>
        </div>
      )}

      <footer className="flex items-center justify-between border-t border-border px-4 py-3 text-xs">
        <span className="font-bold tabular-nums">{fmtCount(total)} votes</span>
        <div className="flex items-center gap-4 text-muted-foreground">
          <button type="button" onClick={onShare} className="inline-flex items-center gap-1 font-semibold hover:text-foreground">
            <Share2 className="h-3.5 w-3.5" /> Share
          </button>
          <button type="button" onClick={onOpenStats} className="inline-flex items-center gap-1 font-semibold hover:text-foreground">
            <BarChart3 className="h-3.5 w-3.5" /> Stats
          </button>
        </div>
      </footer>
    </article>
  );
}

function ScoreboardSide({
  side, song, percent, votes, selected, disabled, phase, previewing, onVote, onPreview,
}: {
  side: BattleSide;
  song?: SongLite;
  percent: number;
  votes: number;
  selected: boolean;
  disabled: boolean;
  phase: BattlePhase;
  previewing: boolean;
  onVote: () => void;
  onPreview: () => void;
}) {
  const artistName = song?.artist || song?.title || `Artist ${side}`;
  const barColor = side === 'A' ? 'bg-primary' : 'bg-muted-foreground';
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[64px_minmax(0,1fr)_88px] items-center gap-2.5">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
          <img src={song?.cover_url || '/placeholder.svg'} alt={`${artistName} cover`} className="h-full w-full object-cover" />
          <button type="button" onClick={onPreview} disabled={!song?.audio_url} aria-label={`${previewing ? 'Pause' : 'Preview'} ${song?.title || `Artist ${side}`}`} className="absolute inset-0 m-auto grid h-8 w-8 place-items-center rounded-full bg-background/80 text-primary backdrop-blur disabled:opacity-70">
            {previewing ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />}
          </button>
        </div>
        <div className="min-w-0 self-stretch py-0.5">
          <div className="mb-1 flex items-center gap-1.5">
            <span className={`grid h-5 min-w-5 place-items-center rounded px-1 text-[10px] font-black ${side === 'A' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>{side}</span>
            {song?.profiles?.is_verified && <BadgeCheck aria-label="Verified artist" className="h-3.5 w-3.5 text-primary" />}
          </div>
          <p className="truncate text-sm font-bold leading-tight">{song?.title || 'Song unavailable'}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{artistName}</p>
          {song?.genre && <span className="mt-1 inline-flex max-w-full truncate rounded-full border border-border bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">{song.genre}</span>}
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className={`text-[28px] font-extrabold leading-none tabular-nums ${side === 'A' ? 'text-primary' : 'text-foreground/75'}`}>{percent}%</span>
          {phase === 'results' ? (
            <span className="inline-flex h-8 items-center text-[10px] font-semibold text-muted-foreground">{fmtCount(votes)} votes</span>
          ) : (
            <button
              type="button"
              onClick={onVote}
              disabled={disabled}
              aria-label={selected ? `Your vote for ${artistName} (${side})` : `Vote for ${artistName} (${side})`}
              className={`h-9 min-w-[76px] rounded-full px-3 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${selected ? 'border border-primary/40 bg-primary/10 text-primary' : side === 'A' ? 'bg-gradient-primary text-primary-foreground shadow-primary' : 'border border-border bg-card text-foreground hover:bg-secondary'}`}
            >
              {selected ? <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Voted</span> : `Vote ${side}`}
            </button>
          )}
        </div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-label={`${side} has ${percent}% of votes`}>
        <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function BattleStats({ battle, onOpenSong }: { battle: Battle; onOpenSong: (songId: string) => void }) {
  const { a, b, total } = songPercentages(battle);
  return (
    <>
      <SheetHeader>
        <SheetTitle className="flex items-center gap-2 text-base"><BarChart3 className="h-4 w-4 text-primary" /> Battle statistics</SheetTitle>
      </SheetHeader>
      <div className="mt-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {[
            { song: battle.song_a, votes: battle.song_a_votes, percent: a, id: battle.song_a_id },
            { song: battle.song_b, votes: battle.song_b_votes, percent: b, id: battle.song_b_id },
          ].map((item) => (
            <button key={item.id} type="button" onClick={() => onOpenSong(item.id)} className="rounded-xl border border-border bg-card p-3 text-left">
              <img src={item.song?.cover_url || '/placeholder.svg'} alt="" className="mb-2 aspect-square w-full rounded-lg object-cover" />
              <p className="truncate text-sm font-bold">{item.song?.title || 'Song unavailable'}</p>
              <p className="truncate text-xs text-muted-foreground">{item.song?.artist || 'Unknown artist'}</p>
              <p className="mt-1 text-xs font-bold text-primary">{item.percent}% · {fmtCount(item.votes)} votes</p>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card/60 p-3 text-center">
          <div><p className="text-[10px] font-bold uppercase text-muted-foreground">Total votes</p><p className="mt-1 font-extrabold">{fmtCount(total)}</p></div>
          <div><p className="text-[10px] font-bold uppercase text-muted-foreground">Prize pool</p><p className="mt-1 inline-flex items-center gap-1 font-extrabold text-primary"><Coins className="h-3.5 w-3.5" />{fmtCoins(battle.prize_pool)}</p></div>
          <div><p className="text-[10px] font-bold uppercase text-muted-foreground">Vote cost</p><p className="mt-1 font-extrabold">{fmtCoins(battle.vote_cost)}</p></div>
        </div>
        <div className="space-y-1 rounded-xl border border-border bg-card/60 p-3 text-xs">
          <div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className="font-bold">{battle.is_settled ? 'Final' : 'Live'}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Started</span><span className="font-bold">{new Date(battle.starts_at).toLocaleString()}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Ends</span><span className="font-bold">{new Date(battle.ends_at).toLocaleString()}</span></div>
        </div>
      </div>
    </>
  );
}

export default Battles;
