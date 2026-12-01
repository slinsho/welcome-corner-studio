import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Eye, MousePointer, Plus, Coins, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { getCoinBalance } from '@/lib/coinService';
import { useNavigate } from 'react-router-dom';

interface Song {
  id: string;
  title: string;
  artist: string | null;
  cover_url: string | null;
}

interface Promotion {
  id: string;
  content_id: string;
  content_type: string;
  duration_days: number;
  coin_cost: number;
  views: number;
  clicks: number;
  status: string;
  start_date: string;
  end_date: string;
  created_at: string;
}

export default function CreatorPromotions() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [stats, setStats] = useState({ totalViews: 0, totalClicks: 0, totalSpent: 0 });
  const [loading, setLoading] = useState(true);
  const [coinBalance, setCoinBalance] = useState(0);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const { data: promoData, error: promoError } = await supabase
        .from('promotions')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (promoError) throw promoError;

      const { data: songData, error: songError } = await supabase
        .from('songs')
        .select('id, title, artist, cover_url')
        .eq('user_id', user?.id);

      if (songError) throw songError;

      const balance = await getCoinBalance(user?.id || '');
      setCoinBalance(balance);

      const totalViews = promoData?.reduce((sum, p) => sum + (p.views || 0), 0) || 0;
      const totalClicks = promoData?.reduce((sum, p) => sum + (p.clicks || 0), 0) || 0;
      const totalSpent = promoData?.reduce((sum, p) => sum + Number(p.coin_cost), 0) || 0;

      setStats({ totalViews, totalClicks, totalSpent });
      setPromotions(promoData || []);
      setSongs(songData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const getSongDetails = (contentId: string) => {
    return songs.find(s => s.id === contentId);
  };

  const getStatusBadge = (promo: Promotion) => {
    if (promo.status === 'pending') {
      return <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/30">Pending</Badge>;
    }
    if (promo.status === 'rejected') {
      return <Badge variant="destructive">Rejected</Badge>;
    }
    if (promo.status === 'active' && new Date(promo.end_date) > new Date()) {
      return <Badge className="bg-green-500/20 text-green-500 border-green-500/30">Active</Badge>;
    }
    return <Badge variant="outline" className="text-music-text-muted">Expired</Badge>;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-music-bg pb-6">
        <div className="px-4 pt-6 pb-4">
          <div className="h-8 bg-music-card-hover rounded-lg w-48 animate-pulse mb-2"></div>
          <div className="h-4 bg-music-card-hover rounded w-32 animate-pulse"></div>
        </div>
        <div className="px-4 space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-music-card rounded-2xl p-4 animate-pulse">
              <div className="h-20 bg-music-card-hover rounded-xl"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-music-bg pb-6">
      {/* Header */}
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <span className="text-xs font-semibold text-primary uppercase tracking-wider">
            Marketing
          </span>
        </div>
        <h1 className="text-3xl font-bold text-music-text mb-1">Promotions</h1>
        <p className="text-sm text-music-text-muted">Boost your songs with Xenco Coins</p>
      </div>

      <div className="px-4 space-y-6">
        {/* Stats Cards */}
        <div className="space-y-3">
          {/* Coin Balance Card */}
          <Card className="bg-gradient-primary rounded-2xl p-5 shadow-primary">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/80 font-medium mb-1">Coin Balance</p>
                <p className="text-3xl font-bold text-white">{coinBalance.toFixed(2)}</p>
              </div>
              <Coins className="w-10 h-10 text-white/80" />
            </div>
          </Card>

          {/* ROI Stats Grid */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="bg-music-card border border-border rounded-2xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <Eye className="w-4 h-4 text-primary" />
                <p className="text-[10px] uppercase tracking-wider text-music-text-muted">Impressions</p>
              </div>
              <p className="text-2xl font-bold text-music-text">{stats.totalViews}</p>
            </Card>
            <Card className="bg-music-card border border-border rounded-2xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <MousePointer className="w-4 h-4 text-primary" />
                <p className="text-[10px] uppercase tracking-wider text-music-text-muted">Clicks</p>
              </div>
              <p className="text-2xl font-bold text-music-text">{stats.totalClicks}</p>
            </Card>
            <Card className="bg-music-card border border-border rounded-2xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-primary" />
                <p className="text-[10px] uppercase tracking-wider text-music-text-muted">CTR</p>
              </div>
              <p className="text-2xl font-bold text-music-text">
                {stats.totalViews > 0 ? ((stats.totalClicks / stats.totalViews) * 100).toFixed(1) : '0.0'}%
              </p>
            </Card>
            <Card className="bg-music-card border border-border rounded-2xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <Coins className="w-4 h-4 text-primary" />
                <p className="text-[10px] uppercase tracking-wider text-music-text-muted">Cost / Click</p>
              </div>
              <p className="text-2xl font-bold text-music-text">
                {stats.totalClicks > 0 ? (stats.totalSpent / stats.totalClicks).toFixed(2) : '—'}
              </p>
            </Card>
          </div>
          <Card className="bg-primary/5 border border-primary/20 rounded-2xl p-3">
            <p className="text-[11px] text-music-text-muted leading-relaxed">
              <span className="font-bold text-primary">ROI tip:</span>{' '}
              {stats.totalViews === 0
                ? 'Run your first promotion to start collecting performance data.'
                : stats.totalClicks / Math.max(stats.totalViews, 1) > 0.05
                ? 'Strong CTR — your covers and titles are converting. Consider extending duration.'
                : 'Low CTR. Try a brighter cover or a hook in the first 10 seconds.'}
            </p>
          </Card>
        </div>

        {/* Promote Button */}
        <Button 
          onClick={() => navigate('/creator/promote-song')}
          className="w-full h-14 text-base font-bold gap-2 bg-gradient-primary shadow-primary rounded-2xl"
        >
          <Plus className="w-5 h-5" />
          Promote a Song
        </Button>

        {/* Promotions List */}
        <div>
          <h2 className="text-xl font-bold text-music-text mb-3">Your Promotions</h2>
          
          {promotions.length === 0 ? (
            <Card className="bg-music-card border border-border rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-bold text-music-text mb-2">No promotions yet</h3>
              <p className="text-sm text-music-text-muted mb-4">Boost your content to reach more listeners — every coin earned per click is your ROI.</p>
              <Button
                onClick={() => navigate('/creator/promote-song')}
                className="bg-gradient-primary shadow-primary rounded-full px-6 gap-2"
              >
                <Plus className="w-4 h-4" /> Start your first promotion
              </Button>
            </Card>
          ) : (
            <div className="space-y-3">
              {promotions.map((promo) => {
                const song = getSongDetails(promo.content_id);
                const ctr = promo.views > 0 ? ((promo.clicks / promo.views) * 100).toFixed(1) : '0.0';
                return (
                  <Card 
                    key={promo.id} 
                    className="bg-music-card border border-border rounded-2xl p-4 hover:bg-music-card-hover transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <img 
                        src={song?.cover_url || '/placeholder.svg'}
                        alt={song?.title || 'Song'}
                        className="w-14 h-14 rounded-xl object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-music-text truncate">
                          {song?.title || 'Unknown Song'}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-music-text-muted mt-1">
                          <Clock className="w-3 h-3" />
                          <span>{promo.duration_days >= 1 ? `${promo.duration_days} days` : '10 hours'}</span>
                          <span>•</span>
                          <span>{Number(promo.coin_cost).toFixed(2)} coins</span>
                        </div>
                        <div className="flex items-center gap-3 mt-2">
                          <span className="text-[11px] text-music-text-muted">
                            <Eye className="w-3 h-3 inline mr-1" />{promo.views}
                          </span>
                          <span className="text-[11px] text-music-text-muted">
                            <MousePointer className="w-3 h-3 inline mr-1" />{promo.clicks}
                          </span>
                          <span className="text-[11px] text-primary font-semibold">
                            CTR {ctr}%
                          </span>
                        </div>
                      </div>
                      {getStatusBadge(promo)}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}