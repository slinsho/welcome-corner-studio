import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { Button } from '@/components/ui/button';
import { Crown, Medal, Award, Users, Coins, Check } from 'lucide-react';
import { toast } from 'sonner';

interface FanClub {
  id: string;
  artist_id: string;
  name: string;
  description: string | null;
  bronze_price: number;
  silver_price: number;
  gold_price: number;
  bronze_perks: string[];
  silver_perks: string[];
  gold_perks: string[];
}

interface Membership {
  tier: string;
  coins_paid: number;
}

const tierConfig = {
  bronze: { icon: Medal, color: 'from-amber-600 to-amber-800', label: 'Bronze', bg: 'bg-amber-500/10 text-amber-600' },
  silver: { icon: Award, color: 'from-slate-400 to-slate-600', label: 'Silver', bg: 'bg-slate-400/10 text-slate-500' },
  gold: { icon: Crown, color: 'from-yellow-400 to-yellow-600', label: 'Gold', bg: 'bg-yellow-400/10 text-yellow-600' },
};

const FanClub = () => {
  const { artistId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [club, setClub] = useState<FanClub | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [memberCount, setMemberCount] = useState(0);
  const [artist, setArtist] = useState<{ artist_name?: string; avatar_url?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => { if (artistId) loadClub(); }, [artistId, user]);

  const loadClub = async () => {
    try {
      const [clubRes, artistRes] = await Promise.all([
        supabase.from('fan_clubs').select('*').eq('artist_id', artistId!).single(),
        supabase.from('profiles').select('artist_name, avatar_url').eq('id', artistId!).single(),
      ]);

      if (clubRes.data) {
        setClub(clubRes.data as FanClub);
        const { count } = await supabase.from('fan_club_members').select('*', { count: 'exact', head: true }).eq('fan_club_id', clubRes.data.id);
        setMemberCount(count || 0);

        if (user) {
          const { data: mem } = await supabase.from('fan_club_members').select('tier, coins_paid').eq('fan_club_id', clubRes.data.id).eq('user_id', user.id).maybeSingle();
          if (mem) setMembership(mem);
        }
      }
      if (artistRes.data) setArtist(artistRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (tier: 'bronze' | 'silver' | 'gold') => {
    if (!user) { toast.error('Please log in'); return; }
    if (!club) return;

    const price = club[`${tier}_price`];
    setJoining(true);
    try {
      const { data: success } = await supabase.rpc('deduct_coins_from_user', {
        target_user_id: user.id,
        coin_amount: price,
        transaction_type_param: 'fan_club_join',
        related_user_id_param: club.artist_id,
        description_param: `Joined ${club.name} - ${tier} tier`,
      });

      if (!success) { toast.error('Insufficient Xenco Coins'); return; }

      await supabase.rpc('add_coins_to_user', {
        target_user_id: club.artist_id,
        coin_amount: price,
        transaction_type_param: 'fan_club_income',
        related_user_id_param: user.id,
        description_param: `Fan club ${tier} membership from supporter`,
      });

      if (membership) {
        await supabase.from('fan_club_members').update({ tier, coins_paid: price }).eq('fan_club_id', club.id).eq('user_id', user.id);
      } else {
        await supabase.from('fan_club_members').insert({ fan_club_id: club.id, user_id: user.id, tier, coins_paid: price });
      }

      toast.success(`Welcome to the ${tier} tier! 🎉`);
      loadClub();
    } catch (e) {
      toast.error('Failed to join');
    } finally {
      setJoining(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-background"><Navigation /><div className="flex items-center justify-center h-[60vh]"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div><MobileBottomNav /></div>
  );

  if (!club) return (
    <div className="min-h-screen bg-background pb-40">
      <Navigation />
      <div className="text-center py-20">
        <Crown className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
        <h3 className="text-lg font-semibold">No Fan Club Yet</h3>
        <p className="text-sm text-muted-foreground">This artist hasn't created a fan club</p>
      </div>
      <MobileBottomNav />
    </div>
  );

  const tiers = [
    { key: 'bronze' as const, price: club.bronze_price, perks: club.bronze_perks },
    { key: 'silver' as const, price: club.silver_price, perks: club.silver_perks },
    { key: 'gold' as const, price: club.gold_price, perks: club.gold_perks },
  ];

  return (
    <div className="min-h-screen bg-background pb-40 lg:pb-0">
      <Navigation />
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="text-center mb-8">
          <img src={artist?.avatar_url || '/placeholder.svg'} className="w-20 h-20 rounded-full mx-auto object-cover border-4 border-primary/20 mb-3" alt="" />
          <h1 className="text-2xl font-bold text-foreground">{club.name}</h1>
          {club.description && <p className="text-sm text-muted-foreground mt-1">{club.description}</p>}
          <div className="flex items-center justify-center gap-1.5 mt-2 text-sm text-muted-foreground">
            <Users className="w-4 h-4" /> {memberCount} members
          </div>
        </div>

        {/* Tier cards */}
        <div className="space-y-4">
          {tiers.map(({ key, price, perks }) => {
            const config = tierConfig[key];
            const Icon = config.icon;
            const isCurrent = membership?.tier === key;
            const tierOrder = ['bronze', 'silver', 'gold'];
            const canUpgrade = !membership || tierOrder.indexOf(key) > tierOrder.indexOf(membership.tier);

            return (
              <div key={key} className={`rounded-2xl border overflow-hidden ${isCurrent ? 'border-primary shadow-lg' : 'border-border/30'}`}>
                <div className={`bg-gradient-to-r ${config.color} p-4 flex items-center justify-between`}>
                  <div className="flex items-center gap-2 text-white">
                    <Icon className="w-6 h-6" />
                    <span className="text-lg font-bold">{config.label}</span>
                  </div>
                  <div className="flex items-center gap-1 text-white/90">
                    <Coins className="w-4 h-4" />
                    <span className="font-bold">{price} coins</span>
                  </div>
                </div>
                <div className="p-4 bg-card">
                  <ul className="space-y-2 mb-4">
                    {perks.map((perk, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Check className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                        <span className="text-muted-foreground">{perk}</span>
                      </li>
                    ))}
                  </ul>
                  {isCurrent ? (
                    <Button disabled className="w-full" variant="secondary">Current Tier ✓</Button>
                  ) : canUpgrade ? (
                    <Button onClick={() => handleJoin(key)} disabled={joining} className="w-full">
                      {joining ? 'Processing...' : membership ? `Upgrade to ${config.label}` : `Join ${config.label}`}
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default FanClub;
