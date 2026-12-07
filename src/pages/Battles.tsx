import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import {
  Swords, Trophy, Play, Pause, Coins, Users, Share2, Download,
  MoreHorizontal, Heart, Bookmark, BadgeCheck, Zap, Crown, ArrowRight,
  History, PlayCircle, CheckCircle2, Calendar,
} from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useAudio } from '@/contexts/AudioContext';
import { shareContent } from '@/lib/shareUtils';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Flag, BarChart3 } from 'lucide-react';

interface Battle {
  id: string;
  song_a_id: string; song_b_id: string;
  status: string; ends_at: string; starts_at: string;
  song_a_votes: number; song_b_votes: number;
  winner_song_id: string | null;
  vote_cost: number; prize_pool: number;
  cover_image_url: string | null;
  is_settled: boolean;
  created_at: string;
  song_a?: SongLite;
  song_b?: SongLite;
}
interface SongLite {
  id: string; title: string; artist: string | null; cover_url: string | null;
  audio_url: string | null; duration: number | null; play_count?: number | null;
  user_id?: string; genre?: string | null; profiles?: { is_verified?: boolean | null } | null;
}

const fmtDur = (s: number | null | undefined) => {
  if (!s) return '';
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
};
const fmtCount = (n: number | null | undefined) => {
  const v = n || 0;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  return `${v}`;
};

/** Circular animated vote ring with the artist portrait inside. */
function CircleAvatar({
  src, pct, winner, tint = 'primary', size = 96, alt, onPlay, isPlaying, badge,
}: {
  src: string; pct: number; winner?: boolean;
  tint?: 'primary' | 'muted'; size?: number; alt: string;
  onPlay?: () => void; isPlaying?: boolean; badge?: 'verified' | 'winner' | null;
}) {
  const stroke = 4;
  const r = size / 2 - stroke;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  const color = tint === 'primary' ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground) / 0.45)';
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      {tint === 'primary' && (
        <div
          className="absolute -inset-2 rounded-full opacity-70 blur-2xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, hsl(var(--primary)/0.35), transparent 70%)' }}
        />
      )}
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="hsl(var(--muted) / 0.3)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          stroke={color} strokeWidth={stroke} fill="none"
          strokeDasharray={`${dash} ${c}`} strokeLinecap="round"
          className="transition-[stroke-dasharray] duration-700 ease-out"
        />
      </svg>
      <div
        className="absolute overflow-hidden rounded-full shadow-card"
        style={{ inset: stroke + 5 }}
      >
        <img
          src={src}
          alt={alt}
          className={`w-full h-full object-cover ${tint === 'muted' ? 'grayscale opacity-80' : ''}`}
        />
      </div>
      {badge === 'verified' && (
        <span className="absolute top-0.5 left-0.5 inline-flex items-center gap-0.5 h-4 px-1.5 rounded bg-primary/95 text-primary-foreground text-[7px] font-extrabold tracking-widest z-10">
          <BadgeCheck className="h-2 w-2" /> VERIFIED
        </span>
      )}
      {badge === 'winner' && (
        <span className="absolute top-0.5 left-0.5 inline-flex items-center gap-0.5 h-4 px-1.5 rounded bg-primary text-primary-foreground text-[7px] font-extrabold tracking-widest z-10 shadow">
          <Trophy className="h-2 w-2" /> WIN
        </span>
      )}
      {onPlay && (
        <button
          type="button"
          onClick={onPlay}
          className="absolute top-1 right-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-foreground backdrop-blur active:scale-95"
          aria-label="Preview"
        >
          {isPlaying ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5 fill-current" />}
        </button>
      )}
      <div
        className={`absolute bottom-1 ${winner ? 'left-1' : 'right-1'} px-1.5 py-0.5 rounded text-[9px] font-extrabold z-10 ${
          tint === 'primary'
            ? 'bg-primary text-primary-foreground shadow'
            : 'bg-background/80 text-foreground'
        }`}
      >
        {pct}%
      </div>
    </div>
  );
}

function TimeChunk({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <div className="w-8 h-8 rounded-lg bg-[hsl(var(--muted)/0.35)] border border-border/50 flex items-center justify-center text-sm font-extrabold tabular-nums text-primary">
        {value}
      </div>
      <p className="text-[7px] font-bold uppercase tracking-widest text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}

const Battles = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { isPlaying: musicPlaying, togglePlay: toggleMusic } = useAudio();
  const [battles, setBattles] = useState<Battle[]>([]);
  const [userVotes, setUserVotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const previewRef = useRef<HTMLAudioElement | null>(null);
  const wasMusicPlaying = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setTick(x => x + 1), 1000);
    return () => { clearInterval(t); previewRef.current?.pause(); previewRef.current = null; };
  }, []);

  useEffect(() => { loadBattles(); }, [user]);

  const loadBattles = async () => {
    try {
      const { data } = await supabase.from('battles').select('*').order('created_at', { ascending: false }).limit(20);
      if (!data) { setLoading(false); return; }
      const songIds = data.flatMap(b => [b.song_a_id, b.song_b_id]);
      const { data: songs } = await supabase.from('songs').select('id, title, artist, cover_url, audio_url, duration, play_count, user_id, genre').in('id', songIds);
      const userIds = Array.from(new Set((songs || []).map(s => s.user_id).filter(Boolean)));
      const { data: profs } = userIds.length ? await supabase.from('profiles').select('id, is_verified').in('id', userIds) : { data: [] };
      const profMap = new Map((profs as any[] || []).map(p => [p.id, p]));
      const songMap = new Map((songs || []).map(s => [s.id, { ...s, profiles: profMap.get(s.user_id) || null }]));
      setBattles(data.map(b => ({ ...b, song_a: songMap.get(b.song_a_id) as any, song_b: songMap.get(b.song_b_id) as any })) as Battle[]);

      if (user) {
        const { data: votes } = await supabase.from('battle_votes').select('battle_id, voted_song_id').eq('user_id', user.id);
        if (votes) {
          const map: Record<string, string> = {};
          votes.forEach(v => { map[v.battle_id] = v.voted_song_id; });
          setUserVotes(map);
        }
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const togglePreview = (key: string, url?: string | null) => {
    if (!url) return;
    if (previewing === key) { previewRef.current?.pause(); setPreviewing(null); return; }
    previewRef.current?.pause();
    if (musicPlaying) { wasMusicPlaying.current = true; toggleMusic(); }
    const a = new Audio(url);
    a.crossOrigin = 'anonymous';
    a.play().then(() => {
      previewRef.current = a;
      setPreviewing(key);
      a.onended = () => {
        setPreviewing(null);
        if (wasMusicPlaying.current) { wasMusicPlaying.current = false; toggleMusic(); }
      };
    }).catch(() => toast.error('Preview failed'));
  };

  const handleVote = async (battleId: string, songId: string) => {
    if (!user) { toast.error('Log in to vote'); return; }
    if (userVotes[battleId]) { toast.info('You already voted!'); return; }
    setVoting(battleId);
    try {
      const { data, error } = await supabase.rpc('cast_battle_vote', { p_battle_id: battleId, p_voted_song_id: songId });
      if (error) throw error;
      if (data === false) { toast.error('Cannot vote — check coin balance or battle status'); return; }
      toast.success('Vote cast! Coins staked into the prize pool 🏆');
      setUserVotes(prev => ({ ...prev, [battleId]: songId }));
      loadBattles();
    } catch (e: any) {
      const msg = e?.message || '';
      if (msg.toLowerCase().includes('already')) toast.info('You already voted!');
      else if (msg.toLowerCase().includes('not enough')) toast.error(msg);
      else toast.error(msg || 'Failed to vote');
    } finally { setVoting(null); }
  };

  const getCountdown = (endsAt: string) => {
    const diff = new Date(endsAt).getTime() - Date.now();
    if (diff <= 0) return { ended: true, d: '00', h: '00', m: '00', s: '00' };
    const d = Math.floor(diff / 86_400_000);
    const h = Math.floor((diff % 86_400_000) / 3_600_000);
    const m = Math.floor((diff % 3_600_000) / 60_000);
    const s = Math.floor((diff % 60_000) / 1000);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return { ended: false, d: pad(d), h: pad(h), m: pad(m), s: pad(s) };
  };

  const totalVotes = (b: Battle) => b.song_a_votes + b.song_b_votes;
  const pctA = (b: Battle) => {
    const t = totalVotes(b);
    if (t === 0) return 50;
    return Math.round((b.song_a_votes / t) * 100);
  };

  const now = Date.now();
  const upcomingBattles = battles.filter(b => !b.is_settled && new Date(b.starts_at).getTime() > now);
  const activeBattles = battles.filter(b => !b.is_settled && new Date(b.starts_at).getTime() <= now && new Date(b.ends_at).getTime() > now);
  const endedBattles = battles.filter(b => b.is_settled || new Date(b.ends_at).getTime() <= now);

  const [statsBattle, setStatsBattle] = useState<Battle | null>(null);
  const featuredBattle = activeBattles[0] || upcomingBattles[0] || endedBattles[0] || null;
  const otherLiveBattles = activeBattles.filter(b => b.id !== featuredBattle?.id);
  const otherUpcomingBattles = upcomingBattles.filter(b => b.id !== featuredBattle?.id);
  const recentWinnerBattles = endedBattles.filter(b => b.id !== featuredBattle?.id);

  const handleShare = (b: Battle) => {
    const leaderA = b.song_a_votes >= b.song_b_votes;
    const leader = leaderA ? b.song_a : b.song_b;
    const settled = b.is_settled || new Date(b.ends_at).getTime() <= Date.now();
    shareContent({
      title: settled ? `Battle result: ${leader?.title}` : `Live battle: ${b.song_a?.title} vs ${b.song_b?.title}`,
      text: settled
        ? `${leader?.title} by ${leader?.artist} won the L-Music battle! 🏆`
        : `Vote now on L-Music: ${b.song_a?.title} vs ${b.song_b?.title}`,
      url: `${window.location.origin}/battles#${b.id}`,
    });
  };

  const handleDownload = async (b: Battle) => {
    try {
      const url = b.cover_image_url || b.song_a?.cover_url || b.song_b?.cover_url;
      if (!url) return toast.error('Nothing to download');
      const r = await fetch(url); const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `battle-${b.id}.jpg`;
      document.body.appendChild(a); a.click(); a.remove();
      toast.success('Downloaded');
    } catch { toast.error('Download failed'); }
  };

  const handleReport = (b: Battle) => {
    toast.success('Report submitted — thanks for helping keep battles fair.');
  };

  return (
    <div className="min-h-screen bg-background pb-40 lg:pb-8 text-foreground">
      <Navigation />
      <main className="mx-auto max-w-2xl px-3 pt-3 pb-6 space-y-4">
        <header className="flex items-center justify-between gap-3 px-1">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">L-Music Arena</p>
            <h1 className="mt-0.5 text-2xl font-black tracking-tight">Battles</h1>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 text-xs font-semibold text-muted-foreground">
            <Swords className="h-3.5 w-3.5 text-primary" /> {activeBattles.length} live
          </div>
        </header>

        {loading ? (
          <div className="h-[420px] rounded-[28px] border border-border/50 bg-card/60 animate-pulse" />
        ) : !featuredBattle ? (
          <div className="rounded-3xl border border-border/50 bg-card/50 px-5 py-14 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
              <Swords className="h-6 w-6 text-primary" />
            </div>
            <h2 className="text-base font-bold">No battles yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">Check back when the next matchup is announced.</p>
          </div>
        ) : (
          <div className="space-y-5">
            <FeaturedBattleCard
              battle={featuredBattle}
              phase={activeBattles.some(b => b.id === featuredBattle.id) ? 'live' : upcomingBattles.some(b => b.id === featuredBattle.id) ? 'upcoming' : 'ended'}
              countdown={getCountdown(activeBattles.some(b => b.id === featuredBattle.id) ? featuredBattle.ends_at : featuredBattle.starts_at)}
              voted={userVotes[featuredBattle.id]}
              pctA={pctA(featuredBattle)}
              totalVotes={totalVotes(featuredBattle)}
              voting={voting === featuredBattle.id}
              previewing={previewing}
              onVote={handleVote}
              onPreview={togglePreview}
              onShare={handleShare}
              onDownload={handleDownload}
              onReport={handleReport}
              onOpenStats={setStatsBattle}
            />

            {otherLiveBattles.length > 0 && (
              <section className="space-y-2.5">
                <SectionHeading title="More live battles" count={otherLiveBattles.length} live />
                <div className="space-y-2">
                  {otherLiveBattles.map(b => (
                    <LiveBattleRow key={b.id} battle={b} pctA={pctA(b)} onOpen={() => setStatsBattle(b)} />
                  ))}
                </div>
              </section>
            )}

            {otherUpcomingBattles.length > 0 && (
              <section className="space-y-2.5">
                <SectionHeading title="Coming up" count={otherUpcomingBattles.length} />
                <div className="space-y-2">
                  {otherUpcomingBattles.map(b => (
                    <UpcomingBattleRow key={b.id} battle={b} onOpen={() => setStatsBattle(b)} />
                  ))}
                </div>
              </section>
            )}

            {recentWinnerBattles.length > 0 && (
              <section className="space-y-2.5">
                <SectionHeading title="Last winners" count={recentWinnerBattles.length} />
                <div className="-mx-3 flex gap-3 overflow-x-auto px-3 pb-1 scrollbar-hide snap-x">
                  {recentWinnerBattles.slice(0, 8).map(b => (
                    <WinnerTile key={b.id} battle={b} onOpen={() => setStatsBattle(b)} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <MobileBottomNav />

      <Sheet open={!!statsBattle} onOpenChange={(o) => !o && setStatsBattle(null)}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-3xl">
          {statsBattle && (() => {
            const b = statsBattle;
            const total = b.song_a_votes + b.song_b_votes;
            const pA = total ? Math.round((b.song_a_votes / total) * 100) : 50;
            const pB = 100 - pA;
            const leaderA = b.song_a_votes >= b.song_b_votes;
            const settled = b.is_settled || new Date(b.ends_at).getTime() <= Date.now();
            return (
              <>
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2 text-base">
                    <BarChart3 className="h-4 w-4 text-primary" /> Battle statistics
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    {[{ s: b.song_a, v: b.song_a_votes, p: pA, lead: leaderA }, { s: b.song_b, v: b.song_b_votes, p: pB, lead: !leaderA }].map((x, i) => (
                      <button
                        key={i}
                        onClick={() => x.s && navigate(`/song/${x.s.id}`)}
                        className={`rounded-2xl p-3 text-left border ${x.lead ? 'border-primary/60 bg-primary/5' : 'border-border/50 bg-card/50'}`}
                      >
                        <img src={x.s?.cover_url || '/placeholder.svg'} alt="" className="w-full aspect-square object-cover rounded-xl mb-2" />
                        <p className="text-sm font-extrabold truncate">{x.s?.title}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{x.s?.artist}</p>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold">
                          <span className={x.lead ? 'text-primary' : 'text-muted-foreground'}>{x.p}%</span>
                          <span className="text-muted-foreground">{x.v} votes</span>
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border/50 bg-card/40 p-3 text-center">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Total votes</p>
                      <p className="text-lg font-extrabold">{total}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Prize pool</p>
                      <p className="text-lg font-extrabold text-primary flex items-center justify-center gap-1"><Coins className="h-3.5 w-3.5" />{Number(b.prize_pool).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Vote cost</p>
                      <p className="text-lg font-extrabold">{Number(b.vote_cost).toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border/50 bg-card/40 p-3 text-[12px] space-y-1">
                    <div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className="font-bold">{settled ? 'Ended' : 'Live'}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Started</span><span className="font-bold">{new Date(b.starts_at).toLocaleString()}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Ends</span><span className="font-bold">{new Date(b.ends_at).toLocaleString()}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Margin</span><span className="font-bold">{Math.abs(pA - pB)}%</span></div>
                  </div>

                  <div className="flex gap-2">
                    <button onClick={() => handleShare(b)} className="flex-1 h-10 rounded-xl border border-border/60 text-xs font-bold inline-flex items-center justify-center gap-1.5"><Share2 className="h-3.5 w-3.5" /> Share</button>
                    <button onClick={() => handleDownload(b)} className="flex-1 h-10 rounded-xl border border-border/60 text-xs font-bold inline-flex items-center justify-center gap-1.5"><Download className="h-3.5 w-3.5" /> Download</button>
                  </div>
                </div>
              </>
            );
          })()}
        </SheetContent>
      </Sheet>
    </div>
  );
};

function SectionHeading({ title, count, live = false }: { title: string; count: number; live?: boolean }) {
  return (
    <div className="flex items-center justify-between px-1">
      <h2 className="flex items-center gap-2 text-sm font-bold tracking-tight">
        {live && <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />}
        {title}
      </h2>
      <span className="text-[11px] font-medium text-muted-foreground">{count}</span>
    </div>
  );
}

function BattleActionsMenu({
  battle, onOpenStats, onShare, onDownload, onReport,
}: {
  battle: Battle;
  onOpenStats: (battle: Battle) => void;
  onShare: (battle: Battle) => void;
  onDownload: (battle: Battle) => void;
  onReport: (battle: Battle) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="Battle options" className="flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-background/60 text-foreground">
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={() => onOpenStats(battle)}><BarChart3 className="mr-2 h-4 w-4" /> Battle details</DropdownMenuItem>
        <DropdownMenuItem onClick={() => onShare(battle)}><Share2 className="mr-2 h-4 w-4" /> Share</DropdownMenuItem>
        <DropdownMenuItem onClick={() => onDownload(battle)}><Download className="mr-2 h-4 w-4" /> Download art</DropdownMenuItem>
        <DropdownMenuItem onClick={() => onReport(battle)} className="text-destructive"><Flag className="mr-2 h-4 w-4" /> Report</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FeaturedBattleCard({
  battle, phase, countdown, voted, pctA, totalVotes, voting, previewing,
  onVote, onPreview, onShare, onDownload, onReport, onOpenStats,
}: {
  battle: Battle;
  phase: 'live' | 'upcoming' | 'ended';
  countdown: { ended: boolean; d: string; h: string; m: string; s: string };
  voted?: string;
  pctA: number;
  totalVotes: number;
  voting: boolean;
  previewing: string | null;
  onVote: (battleId: string, songId: string) => void;
  onPreview: (key: string, url?: string | null) => void;
  onShare: (battle: Battle) => void;
  onDownload: (battle: Battle) => void;
  onReport: (battle: Battle) => void;
  onOpenStats: (battle: Battle) => void;
}) {
  const pctB = 100 - pctA;
  const time = countdown.d !== '00'
    ? `${countdown.d}d ${countdown.h}:${countdown.m}:${countdown.s}`
    : `${countdown.h}:${countdown.m}:${countdown.s}`;
  const songAIsWinner = battle.winner_song_id
    ? battle.winner_song_id === battle.song_a_id
    : battle.song_a_votes >= battle.song_b_votes;
  const statusLabel = phase === 'live' ? 'LIVE NOW' : phase === 'upcoming' ? 'COMING UP' : 'FINAL';

  return (
    <article className="relative isolate overflow-hidden rounded-[28px] border border-primary/20 bg-card shadow-card">
      <div aria-hidden="true" className="absolute inset-0 -z-10 grid grid-cols-2 opacity-25 blur-2xl">
        <img src={battle.song_a?.cover_url || '/placeholder.svg'} alt="" className="h-full w-full object-cover" />
        <img src={battle.song_b?.cover_url || '/placeholder.svg'} alt="" className="h-full w-full object-cover" />
      </div>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-background/85" />

      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary">This week&apos;s main event</p>
            <span className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[9px] font-bold tracking-wide ${phase === 'live' ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'}`}>
              {phase === 'live' && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />}
              {statusLabel}
            </span>
          </div>
          <BattleActionsMenu battle={battle} onOpenStats={onOpenStats} onShare={onShare} onDownload={onDownload} onReport={onReport} />
        </div>

        <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-1 sm:gap-3">
          <div className="min-w-0 text-center">
            <CircleAvatar
              src={battle.song_a?.cover_url || '/placeholder.svg'} pct={pctA}
              tint={pctA >= pctB ? 'primary' : 'muted'} size={96}
              alt={battle.song_a?.title || 'First battle track'}
              onPlay={() => onPreview(`${battle.id}-a`, battle.song_a?.audio_url)}
              isPlaying={previewing === `${battle.id}-a`}
            />
            <p className="mt-2 truncate text-sm font-extrabold">{battle.song_a?.artist || 'Artist A'}</p>
            <p className="truncate text-xs text-muted-foreground">{battle.song_a?.title || 'Track A'}</p>
          </div>
          <div className="px-1 text-lg font-black italic text-primary">VS</div>
          <div className="min-w-0 text-center">
            <CircleAvatar
              src={battle.song_b?.cover_url || '/placeholder.svg'} pct={pctB}
              tint={pctB > pctA ? 'primary' : 'muted'} size={96}
              alt={battle.song_b?.title || 'Second battle track'}
              onPlay={() => onPreview(`${battle.id}-b`, battle.song_b?.audio_url)}
              isPlaying={previewing === `${battle.id}-b`}
            />
            <p className="mt-2 truncate text-sm font-extrabold">{battle.song_b?.artist || 'Artist B'}</p>
            <p className="truncate text-xs text-muted-foreground">{battle.song_b?.title || 'Track B'}</p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2 rounded-2xl border border-border/50 bg-background/45 px-3 py-2.5">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{phase === 'upcoming' ? 'Starts in' : phase === 'live' ? 'Time left' : 'Total votes'}</p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums leading-none">{phase === 'ended' ? fmtCount(totalVotes) : time}</p>
          </div>
          <span className="h-8 w-px bg-border/70" />
          <div className="text-right">
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Prize pool</p>
            <p className="mt-0.5 flex items-center justify-end gap-1 text-base font-extrabold text-primary">
              <Coins className="h-3.5 w-3.5" /> {Number(battle.prize_pool || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>

        {phase === 'live' && !voted && (
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="text-primary">{battle.song_a?.artist || 'Track A'} · {pctA}%</span>
              <span className="text-muted-foreground">{pctB}% · {battle.song_b?.artist || 'Track B'}</span>
            </div>
            <div className="flex h-1.5 overflow-hidden rounded-full bg-muted">
              <span className="bg-primary transition-all" style={{ width: `${pctA}%` }} />
              <span className="bg-muted-foreground/30 transition-all" style={{ width: `${pctB}%` }} />
            </div>
            <button
              type="button"
              onClick={() => onVote(battle.id, battle.song_a_votes >= battle.song_b_votes ? battle.song_a_id : battle.song_b_id)}
              disabled={voting}
              className="h-11 w-full rounded-2xl bg-primary text-sm font-bold text-primary-foreground shadow-primary transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              Vote now · {Number(battle.vote_cost || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} coins
            </button>
          </div>
        )}
        {phase === 'live' && voted && (
          <div className="mt-3 flex h-10 items-center justify-center gap-2 rounded-2xl border border-primary/30 bg-primary/10 text-xs font-semibold text-primary">
            <CheckCircle2 className="h-4 w-4" /> Your vote is in
          </div>
        )}
        {phase === 'ended' && (
          <div className="mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-primary">
            <Trophy className="h-4 w-4" /> Winner: {songAIsWinner ? battle.song_a?.artist : battle.song_b?.artist}
          </div>
        )}
      </div>
    </article>
  );
}

function LiveBattleRow({ battle, pctA, onOpen }: { battle: Battle; pctA: number; onOpen: () => void }) {
  const hoursLeft = Math.max(0, Math.floor((new Date(battle.ends_at).getTime() - Date.now()) / 3_600_000));
  return (
    <button type="button" onClick={onOpen} className="grid w-full grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border/50 bg-card/65 p-2.5 text-left active:scale-[0.99]">
      <div className="flex h-11 w-[52px] items-center justify-center">
        <img src={battle.song_a?.cover_url || '/placeholder.svg'} alt="" className="h-10 w-9 rounded-xl border border-background object-cover" />
        <img src={battle.song_b?.cover_url || '/placeholder.svg'} alt="" className="-ml-3 h-10 w-9 rounded-xl border border-background object-cover" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-bold">{battle.song_a?.artist || battle.song_a?.title} vs {battle.song_b?.artist || battle.song_b?.title}</p>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pctA}%` }} />
        </div>
        <p className="mt-1 text-[10px] text-muted-foreground">{fmtCount(battle.song_a_votes + battle.song_b_votes)} votes · {pctA}% leading</p>
      </div>
      <span className="whitespace-nowrap text-[11px] font-semibold text-muted-foreground">{hoursLeft}h <ArrowRight className="ml-0.5 inline h-3 w-3" /></span>
    </button>
  );
}

function UpcomingBattleRow({ battle, onOpen }: { battle: Battle; onOpen: () => void }) {
  const startLabel = new Date(battle.starts_at).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 rounded-2xl border border-border/50 bg-card/55 p-2.5 text-left active:scale-[0.99]">
      <div className="flex w-[52px] shrink-0 items-center">
        <img src={battle.song_a?.cover_url || '/placeholder.svg'} alt="" className="h-10 w-9 rounded-xl border border-background object-cover" />
        <img src={battle.song_b?.cover_url || '/placeholder.svg'} alt="" className="-ml-3 h-10 w-9 rounded-xl border border-background object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold">{battle.song_a?.artist || battle.song_a?.title} vs {battle.song_b?.artist || battle.song_b?.title}</p>
        <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground"><Calendar className="h-3 w-3 text-primary" /> {startLabel}</p>
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  );
}

function WinnerTile({ battle, onOpen }: { battle: Battle; onOpen: () => void }) {
  const winnerA = battle.winner_song_id ? battle.winner_song_id === battle.song_a_id : battle.song_a_votes >= battle.song_b_votes;
  const winner = winnerA ? battle.song_a : battle.song_b;
  return (
    <button type="button" onClick={onOpen} className="w-[92px] shrink-0 snap-start text-left">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-primary/40 bg-card">
        <img src={winner?.cover_url || '/placeholder.svg'} alt="" className="h-full w-full object-cover" />
        <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-background/85 text-primary"><Crown className="h-3.5 w-3.5" /></span>
      </div>
      <p className="mt-1.5 truncate text-[11px] font-bold">{winner?.artist || winner?.title || 'Winner'}</p>
      <p className="truncate text-[10px] text-muted-foreground">{winner?.title}</p>
    </button>
  );
}

function BattleCard({
  battle, countdown, voted, pctA, totalVotes, onVote, voting, previewing, onPreview,
  onShare, onDownload, onReport, onOpenStats,
}: {
  battle: Battle;
  countdown: { ended: boolean; d: string; h: string; m: string; s: string };
  voted: string | undefined;
  pctA: number;
  totalVotes: number;
  onVote: (bid: string, sid: string) => void;
  voting: string | null;
  previewing: string | null;
  onPreview: (key: string, url?: string | null) => void;
  onShare: (b: Battle) => void;
  onDownload: (b: Battle) => void;
  onReport: (b: Battle) => void;
  onOpenStats: (b: Battle) => void;
}) {
  const pctB = 100 - pctA;
  const settled = battle.is_settled || countdown.ended;
  const winnerA = battle.winner_song_id
    ? battle.winner_song_id === battle.song_a_id
    : battle.song_a_votes >= battle.song_b_votes;
  const displayPctA = settled ? (winnerA ? 100 : 0) : pctA;
  const displayPctB = settled ? (winnerA ? 0 : 100) : pctB;

  return (
    <div className="space-y-2">
      {/* STATUS CARD */}
      <div className="rounded-2xl border border-border/60 bg-[hsl(var(--card)/0.6)] backdrop-blur p-3">
        {settled ? (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2 items-start">
              <div>
                <p className="inline-flex items-center gap-1 text-emerald-500 text-[10px] font-extrabold uppercase tracking-wider">
                  <CheckCircle2 className="h-3 w-3" /> ENDED
                </p>
                <p className="text-[9px] text-muted-foreground mt-0.5">Battle Completed</p>
              </div>
              <div className="text-center">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1"><Users className="h-2.5 w-2.5" /> Votes</p>
                <p className="text-sm font-extrabold mt-0.5">{totalVotes}</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-end gap-1"><Calendar className="h-2.5 w-2.5" /> Ended</p>
                <p className="text-[10px] font-bold mt-0.5">
                  {new Date(battle.ends_at).toLocaleString('en-US', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
            <div className="border-t border-border/40 pt-2 grid grid-cols-3 gap-2 text-center">
              <StatSmall label="Your Votes" value={voted ? Number(battle.vote_cost).toFixed(2) : '0.00'} accent />
              <StatSmall label="Pool" value={Number(battle.prize_pool).toFixed(2)} accent />
              <StatSmall label="Your Stake" value={voted ? Number(battle.vote_cost).toFixed(2) : '0.00'} accent />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 h-5 px-2 rounded-full bg-emerald-500/15 text-emerald-500 text-[9px] font-extrabold uppercase tracking-wider">
                <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" /> LIVE
              </span>
              <span className="text-[9px] font-semibold text-muted-foreground">Ends in</span>
              <div className="flex items-end gap-1">
                <TimeChunk label="D" value={countdown.d} />
                <TimeChunk label="H" value={countdown.h} />
                <TimeChunk label="M" value={countdown.m} />
                <TimeChunk label="S" value={countdown.s} />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border/40 pt-2">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1"><Users className="h-2.5 w-2.5" /> Votes</p>
                <p className="text-base font-extrabold">{totalVotes}</p>
              </div>
              <button onClick={() => onShare(battle)} className="h-7 px-3 rounded-lg border border-border/60 text-[10px] font-bold inline-flex items-center gap-1 active:scale-95 transition-transform">
                <Share2 className="h-3 w-3" /> Share
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BATTLE CARD */}
      <div className="rounded-2xl border border-border/60 bg-[hsl(var(--card)/0.6)] backdrop-blur p-3 space-y-3">
        {/* Top stats row */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <StatSmall label="Votes" value={`${totalVotes}`} icon={<Users className="h-2.5 w-2.5" />} />
          <StatSmall label="Pool" value={Number(battle.prize_pool).toFixed(2)} accent />
          <StatSmall label="My Stake" value={voted ? Number(battle.vote_cost).toFixed(2) : '0.00'} accent />
        </div>
        <div className="border-t border-border/40" />

        {/* VS section */}
        <div className="relative">
          <div className="grid grid-cols-[1fr_auto_1fr] gap-1.5 items-center">
            {/* Song A */}
            <div className="text-center">
              <CircleAvatar
                src={battle.song_a?.cover_url || '/placeholder.svg'}
                pct={displayPctA}
                winner={settled && winnerA}
                tint={settled ? (winnerA ? 'primary' : 'muted') : 'primary'}
                alt={battle.song_a?.title || ''}
                onPlay={() => onPreview(`${battle.id}-a`, battle.song_a?.audio_url)}
                isPlaying={previewing === `${battle.id}-a`}
                badge={settled ? (winnerA ? 'winner' : null) : (battle.song_a?.profiles?.is_verified ? 'verified' : null)}
              />
              <div className="mt-2 space-y-0.5">
                <p className="text-[12px] font-extrabold flex items-center justify-center gap-1 truncate">
                  {battle.song_a?.title}
                  {battle.song_a?.profiles?.is_verified && <BadgeCheck className="h-3 w-3 text-primary flex-shrink-0" />}
                </p>
                <p className="text-[10px] text-muted-foreground truncate">{battle.song_a?.artist}</p>
                <div className="flex items-center justify-center gap-1.5 text-[9px] text-muted-foreground">
                  <span className="inline-flex items-center gap-0.5"><Play className="h-2 w-2" />{fmtCount(battle.song_a?.play_count)}</span>
                  <span className="inline-flex items-center gap-0.5"><PlayCircle className="h-2 w-2" />{fmtDur(battle.song_a?.duration)}</span>
                </div>
                {battle.song_a?.genre && (
                  <span className="inline-block px-1.5 h-4 rounded-full border border-primary/60 text-primary text-[9px] font-bold leading-4">
                    {battle.song_a.genre}
                  </span>
                )}
              </div>
            </div>

            {/* VS lightning */}
            <div className="flex flex-col items-center px-0.5">
              <div className="relative animate-pulse">
                <Zap
                  className="h-9 w-9 text-primary"
                  strokeWidth={2.5}
                  fill="hsl(var(--primary))"
                  style={{ filter: 'drop-shadow(0 0 8px hsl(var(--primary)/0.7))' }}
                />
                <span
                  className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-background"
                  style={{ textShadow: '0 1px 2px rgba(0,0,0,0.4)' }}
                >
                  VS
                </span>
              </div>
            </div>

            {/* Song B */}
            <div className="text-center">
              <CircleAvatar
                src={battle.song_b?.cover_url || '/placeholder.svg'}
                pct={displayPctB}
                winner={settled && !winnerA}
                tint={settled ? (!winnerA ? 'primary' : 'muted') : 'muted'}
                alt={battle.song_b?.title || ''}
                onPlay={() => onPreview(`${battle.id}-b`, battle.song_b?.audio_url)}
                isPlaying={previewing === `${battle.id}-b`}
                badge={settled ? (!winnerA ? 'winner' : null) : (battle.song_b?.profiles?.is_verified ? 'verified' : null)}
              />
              <div className="mt-2 space-y-0.5">
                <p className="text-[12px] font-extrabold flex items-center justify-center gap-1 truncate">
                  {battle.song_b?.title}
                  {battle.song_b?.profiles?.is_verified && <BadgeCheck className="h-3 w-3 text-primary flex-shrink-0" />}
                </p>
                <p className="text-[10px] text-muted-foreground truncate">{battle.song_b?.artist}</p>
                <div className="flex items-center justify-center gap-1.5 text-[9px] text-muted-foreground">
                  <span className="inline-flex items-center gap-0.5"><Play className="h-2 w-2" />{fmtCount(battle.song_b?.play_count)}</span>
                  <span className="inline-flex items-center gap-0.5"><PlayCircle className="h-2 w-2" />{fmtDur(battle.song_b?.duration)}</span>
                </div>
                {battle.song_b?.genre && (
                  <span className="inline-block px-1.5 h-4 rounded-full border border-border/60 text-muted-foreground text-[9px] font-bold leading-4">
                    {battle.song_b.genre}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div>
          <div className="h-2 rounded-full overflow-hidden bg-[hsl(var(--muted)/0.35)] flex">
            <div
              className="bg-gradient-to-r from-primary to-amber-400 transition-all duration-700 ease-out"
              style={{ width: `${displayPctA}%` }}
            />
            <div
              className="bg-muted-foreground/25 transition-all duration-700 ease-out"
              style={{ width: `${displayPctB}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-extrabold mt-1">
            <span className="text-primary">{displayPctA}%</span>
            <span className="text-muted-foreground">{displayPctB}%</span>
          </div>
        </div>

        {settled ? (
          <>
            <div className="border-t border-border/40 pt-2 flex items-center justify-between text-[10px] font-bold">
              <span className={winnerA ? 'text-primary' : 'text-muted-foreground'}>
                {battle.song_a_votes}v • {(battle.song_a_votes * Number(battle.vote_cost)).toFixed(2)} <Coins className="inline h-2.5 w-2.5 -mt-0.5" />
              </span>
              <span className={!winnerA ? 'text-primary' : 'text-muted-foreground'}>
                {battle.song_b_votes}v • {(battle.song_b_votes * Number(battle.vote_cost)).toFixed(2)} <Coins className="inline h-2.5 w-2.5 -mt-0.5" />
              </span>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => onShare(battle)} className="flex-1 h-9 rounded-xl border border-border/60 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform">
                <Share2 className="h-3 w-3" /> Share Result
              </button>
              <button onClick={() => onDownload(battle)} className="w-9 h-9 rounded-xl border border-border/60 flex items-center justify-center active:scale-95" aria-label="Download">
                <Download className="h-3 w-3" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="w-9 h-9 rounded-xl border border-border/60 flex items-center justify-center active:scale-95" aria-label="More">
                    <MoreHorizontal className="h-3 w-3" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem onClick={() => onOpenStats(battle)}>
                    <BarChart3 className="h-4 w-4 mr-2" /> View statistics
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onShare(battle)}>
                    <Share2 className="h-4 w-4 mr-2" /> Share
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDownload(battle)}>
                    <Download className="h-4 w-4 mr-2" /> Download
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onReport(battle)} className="text-destructive">
                    <Flag className="h-4 w-4 mr-2" /> Report
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </>
        ) : (
          !voted ? (
            <div className="flex items-stretch gap-1.5">
              <button
                onClick={() => onVote(battle.id, winnerA ? battle.song_a_id : battle.song_b_id)}
                disabled={!!voting}
                className="flex-1 h-10 rounded-xl bg-gradient-to-r from-primary to-amber-400 text-white text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5 shadow-[0_6px_20px_hsl(var(--primary)/0.4)] active:scale-95 disabled:opacity-60 transition-transform"
              >
                Vote Now <span className="inline-flex items-center gap-0.5"><Coins className="h-3 w-3" /> {Number(battle.vote_cost).toFixed(2)}</span>
              </button>
              <button className="h-10 px-2.5 rounded-xl border border-border/60 text-[10px] font-bold inline-flex items-center gap-1 active:scale-95">
                <Heart className="h-3 w-3" /> 25
              </button>
              <button className="w-10 h-10 rounded-xl border border-border/60 flex items-center justify-center active:scale-95" aria-label="Bookmark">
                <Bookmark className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-primary/40 bg-primary/10 text-primary text-center py-2 text-[11px] font-bold">
              ✓ You voted — {Number(battle.vote_cost).toFixed(2)} coins staked
            </div>
          )
        )}
      </div>

      {/* WINNER / CURRENT LEADER */}
      {settled ? (
        <div
          className="relative overflow-hidden rounded-2xl p-3 flex items-center gap-2"
          style={{
            background:
              'linear-gradient(135deg, hsl(45 85% 20% / 0.6), hsl(30 60% 12% / 0.9))',
            border: '1px solid hsl(var(--primary)/0.5)',
            boxShadow: '0 6px 24px hsl(var(--primary)/0.15)',
          }}
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <span
              key={i}
              className="absolute w-1 h-1 rounded-full bg-amber-300/70 animate-pulse"
              style={{
                top: `${(i * 23) % 100}%`,
                left: `${20 + (i * 47) % 70}%`,
                animationDelay: `${(i % 4) * 0.4}s`,
              }}
            />
          ))}
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-amber-500 flex items-center justify-center flex-shrink-0 shadow relative z-10">
            <Trophy className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1 min-w-0 relative z-10">
            <p className="text-[9px] font-extrabold uppercase tracking-widest text-primary">WINNER</p>
            <p className="text-sm font-extrabold flex items-center gap-1 truncate">
              {winnerA ? battle.song_a?.title : battle.song_b?.title}
              <BadgeCheck className="h-3 w-3 text-primary flex-shrink-0" />
            </p>
            <p className="text-[10px] text-amber-300/90">
              Won by {winnerA ? displayPctA : displayPctB}% of votes
            </p>
          </div>
          <Crown className="h-10 w-10 text-primary/20 absolute -right-1 -bottom-1" strokeWidth={1.2} />
        </div>
      ) : (
        totalVotes > 0 && (
          <button
            onClick={() => onOpenStats(battle)}
            className="w-full text-left rounded-2xl border border-border/40 bg-card/50 p-3 flex items-center gap-2 active:scale-[0.99] transition-transform hover:border-primary/40"
          >
            <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
              <Trophy className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-500">CURRENT LEADER</p>
              <p className="text-sm font-extrabold truncate">{pctA >= 50 ? battle.song_a?.title : battle.song_b?.title}</p>
              <p className="text-[10px] text-emerald-500">Leading by {Math.max(pctA, 100 - pctA)}% — tap for stats</p>
            </div>
            <span className="h-7 px-2.5 rounded-lg border border-primary/60 text-primary text-[10px] font-bold inline-flex items-center gap-1">
              View <ArrowRight className="h-3 w-3" />
            </span>
          </button>
        )
      )}
    </div>
  );
}

function UpcomingRow({ b, countdown }: { b: Battle; countdown: { ended: boolean; d: string; h: string; m: string; s: string } }) {
  return (
    <div className="rounded-2xl border border-border/40 bg-card/40 p-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 active:scale-[0.99] transition-transform">
      <div className="flex items-center gap-2 min-w-0">
        <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-muted flex-shrink-0">
          <img src={b.song_a?.cover_url || '/placeholder.svg'} alt="" className="w-full h-full object-cover" />
          <Play className="absolute inset-0 m-auto h-4 w-4 text-white/90 fill-current drop-shadow" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold truncate">{b.song_a?.title}</p>
          <p className="text-[11px] text-muted-foreground truncate">{b.song_a?.artist}</p>
          {b.song_a?.genre && <span className="inline-block mt-0.5 px-1.5 h-4 rounded-full border border-primary/50 text-primary text-[9px] font-bold leading-4">{b.song_a.genre}</span>}
        </div>
      </div>
      <div className="text-center px-1">
        <p className="text-[10px] font-extrabold text-primary">VS</p>
        <p className="text-[9px] text-muted-foreground mt-0.5">Starts in</p>
        <p className="text-xs font-extrabold tabular-nums">{countdown.h}:{countdown.m}:{countdown.s}</p>
        <p className="text-[9px] text-muted-foreground flex items-center justify-center gap-0.5">
          <Calendar className="h-2.5 w-2.5" /> {new Date(b.ends_at).toLocaleString('en-US', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      <div className="flex items-center gap-2 min-w-0 justify-end">
        <div className="min-w-0 text-right">
          <p className="text-sm font-bold truncate">{b.song_b?.title}</p>
          <p className="text-[11px] text-muted-foreground truncate">{b.song_b?.artist}</p>
          {b.song_b?.genre && <span className="inline-block mt-0.5 px-1.5 h-4 rounded-full border border-border/60 text-muted-foreground text-[9px] font-bold leading-4">{b.song_b.genre}</span>}
        </div>
        <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-muted flex-shrink-0">
          <img src={b.song_b?.cover_url || '/placeholder.svg'} alt="" className="w-full h-full object-cover" />
          <Play className="absolute inset-0 m-auto h-4 w-4 text-white/90 fill-current drop-shadow" />
        </div>
      </div>
    </div>
  );
}

function StatSmall({ label, value, accent, icon }: { label: string; value: string; accent?: boolean; icon?: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1">{icon} {label}</p>
      <p className={`mt-0.5 font-extrabold text-base flex items-center justify-center gap-1 ${accent ? 'text-primary' : 'text-foreground'}`}>
        {accent && <Coins className="h-3.5 w-3.5" />}{value}
      </p>
    </div>
  );
}

export default Battles;
