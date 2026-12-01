import { useEffect, useState } from 'react';
import { Coins, Flame, Gift, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface RewardRow {
  last_claimed_date: string | null;
  current_streak: number;
}

const todayUTC = () => new Date().toISOString().slice(0, 10);

export default function DailyRewardCard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [row, setRow] = useState<RewardRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    supabase
      .from('daily_rewards')
      .select('last_claimed_date, current_streak')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        setRow(data ?? { last_claimed_date: null, current_streak: 0 });
        setLoading(false);
      });
  }, [user]);

  if (!user) return null;

  const alreadyClaimed = row?.last_claimed_date === todayUTC();
  const streak = row?.current_streak ?? 0;
  const nextIsBonus = ((streak + (alreadyClaimed ? 0 : 1)) % 7) === 0;

  const handleClaim = async () => {
    if (claiming || alreadyClaimed) return;
    setClaiming(true);
    try {
      const { data, error } = await supabase.rpc('claim_daily_reward' as any);
      if (error) throw error;
      const res = data as any;
      if (res?.success) {
        toast({
          title: `+${res.awarded} Xenco Coins`,
          description: `Day ${res.streak} streak${res.bonus > 0 ? ' — streak bonus!' : ''}`,
        });
        setRow({ last_claimed_date: todayUTC(), current_streak: res.streak });
      } else {
        toast({ title: 'Already claimed today', description: 'Come back tomorrow.' });
        setRow((r) => (r ? { ...r, last_claimed_date: todayUTC() } : r));
      }
    } catch (e: any) {
      toast({ title: 'Could not claim', description: e.message, variant: 'destructive' });
    } finally {
      setClaiming(false);
    }
  };

  if (loading) return null;

  return (
    <button
      onClick={handleClaim}
      disabled={alreadyClaimed || claiming}
      className={`w-full h-full flex flex-col justify-between p-2.5 rounded-2xl border text-left active:scale-[0.98] transition-all min-h-[72px] ${
        alreadyClaimed
          ? 'bg-card/40 border-border/20'
          : 'bg-gradient-to-br from-primary/15 via-primary/5 to-transparent border-primary/30'
      }`}
    >
      <div className={`w-6 h-6 rounded-md flex items-center justify-center ${alreadyClaimed ? 'bg-muted' : 'bg-primary/20'}`}>
        {nextIsBonus && !alreadyClaimed ? (
          <Gift className="h-3 w-3 text-primary" />
        ) : (
          <Coins className={`h-3 w-3 ${alreadyClaimed ? 'text-muted-foreground' : 'text-primary'}`} />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold text-foreground truncate leading-tight">
          {alreadyClaimed ? 'Claimed today' : `Claim ${nextIsBonus ? '6' : '1'} coin${nextIsBonus ? 's' : ''}`}
        </p>
        <p className="text-[9px] text-muted-foreground flex items-center gap-1 truncate leading-tight">
          <Flame className="h-2.5 w-2.5 text-primary flex-shrink-0" />
          {streak > 0 ? `Day ${streak}` : 'Start streak'}
        </p>
      </div>
    </button>
  );
}
