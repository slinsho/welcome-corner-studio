import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Music, Album, ListMusic, Coins, TrendingUp, ChevronRight, Sparkles, Trash2, Play, Eye, Heart, MessageCircle, Gift } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import TopSupportersWidget from '@/components/TopSupportersWidget';
import { useRealtimeSupportNotifications } from '@/hooks/useRealtimeSupportNotifications';
import PromotionAnalyticsChart from '@/components/PromotionAnalyticsChart';

interface CreatorStats {
  totalSongs: number;
  totalStreams: number;
  totalAlbums: number;
  totalPlaylists: number;
  coinBalance: number;
  topSong: string;
}

interface Promotion {
  id: string;
  views: number;
  clicks: number;
  start_date: string;
  end_date: string;
  status: string;
  content_id: string;
  song?: {
    title: string;
    cover_url: string | null;
  };
}

export default function CreatorDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState<CreatorStats>({
    totalSongs: 0,
    totalStreams: 0,
    totalAlbums: 0,
    totalPlaylists: 0,
    coinBalance: 0,
    topSong: 'N/A',
  });
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [reels, setReels] = useState<any[]>([]);
  const [openReel, setOpenReel] = useState<any | null>(null);

  // Enable real-time support notifications
  useRealtimeSupportNotifications();

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }
    loadStats();
    loadPromotions();
    loadReels();
  }, [user]);

  const loadReels = async () => {
    if (!user) return;
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data } = await supabase.from('video_posts').select('*').eq('user_id', user.id).gte('created_at', since).order('created_at', { ascending: false });
    setReels(data || []);
  };

  const deleteReel = async (id: string) => {
    if (!confirm('Delete this reel?')) return;
    const { error } = await supabase.from('video_posts').delete().eq('id', id);
    if (error) { toast.error('Failed'); return; }
    toast.success('Deleted');
    loadReels();
  };

  const loadStats = async () => {
    if (!user) return;

    try {
      const [songsRes, albumsRes, playlistsRes, coinsRes, playsRes] = await Promise.all([
        supabase.from('songs').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('albums').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('playlists').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('coin_balances').select('balance').eq('user_id', user.id).maybeSingle(),
        supabase.from('plays').select('id', { count: 'exact' }).eq('user_id', user.id),
      ]);

      const topSongRes = await supabase
        .from('songs')
        .select('title, play_count')
        .eq('user_id', user.id)
        .order('play_count', { ascending: false })
        .limit(1)
        .maybeSingle();

      setStats({
        totalSongs: songsRes.count || 0,
        totalStreams: playsRes.count || 0,
        totalAlbums: albumsRes.count || 0,
        totalPlaylists: playlistsRes.count || 0,
        coinBalance: Number(coinsRes.data?.balance || 0),
        topSong: topSongRes.data?.title || 'N/A',
      });
    } catch (error) {
      console.error('Error loading creator stats:', error);
    }
  };

  const loadPromotions = async () => {
    if (!user) return;

    try {
      // Fetch promotions
      const { data: promoData, error: promoError } = await supabase
        .from('promotions')
        .select('*')
        .eq('user_id', user.id)
        .eq('content_type', 'song')
        .order('created_at', { ascending: false });

      if (promoError) throw promoError;

      if (!promoData || promoData.length === 0) {
        setPromotions([]);
        return;
      }

      // Fetch associated songs
      const songIds = [...new Set(promoData.map(p => p.content_id))];
      const { data: songsData } = await supabase
        .from('songs')
        .select('id, title, cover_url')
        .in('id', songIds);

      // Combine data
      const enrichedPromotions: Promotion[] = promoData.map(promo => ({
        ...promo,
        song: songsData?.find(s => s.id === promo.content_id)
      }));

      setPromotions(enrichedPromotions);
    } catch (error) {
      console.error('Error loading promotions:', error);
    }
  };

  const StatCard = ({ icon: Icon, label, value, gradient }: any) => (
    <div className="bg-music-card border border-border rounded-2xl p-4 shadow-card">
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-xl ${gradient}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <p className="text-xs text-music-text-muted font-medium">{label}</p>
      </div>
      <p className="text-2xl font-bold text-music-text">{value}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-music-bg pb-6">
      {/* Header */}
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <span className="text-xs font-semibold text-primary uppercase tracking-wider">
            Creator Studio
          </span>
        </div>
        <h1 className="text-3xl font-bold text-music-text mb-1">Dashboard</h1>
        <p className="text-sm text-music-text-muted">Manage your content and earnings</p>
      </div>

      <div className="px-4 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard icon={Music} label="Total Songs" value={stats.totalSongs} gradient="bg-gradient-primary" />
          <StatCard icon={TrendingUp} label="Total Streams" value={stats.totalStreams} gradient="bg-gradient-secondary" />
          <StatCard icon={Album} label="Total Albums" value={stats.totalAlbums} gradient="bg-gradient-primary" />
          <StatCard icon={ListMusic} label="Playlists" value={stats.totalPlaylists} gradient="bg-gradient-secondary" />
        </div>

        {/* Xenco Coins Card */}
        <Card className="bg-music-card border border-border rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-primary">
                <Coins className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs text-music-text-muted font-medium">Xenco Coins</p>
                <p className="text-3xl font-bold text-music-text">{stats.coinBalance.toFixed(2)}</p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-music-text-muted" />
          </div>
        </Card>

        {/* Top Song Card */}
        <Card className="bg-music-card border border-border rounded-2xl p-5 shadow-card">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-gradient-primary">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-xs text-music-text-muted font-medium">Top Performing</p>
              <p className="text-lg font-bold text-music-text truncate">{stats.topSong}</p>
            </div>
          </div>
        </Card>

        {/* Promotion Analytics Chart */}
        <PromotionAnalyticsChart promotions={promotions} />

        {/* Top Supporters Widget */}
        <TopSupportersWidget />

        {/* My Reels (last 24h) */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold text-music-text">My Reels</h2>
            <button onClick={() => navigate('/feed')} className="text-xs text-primary font-semibold">View feed →</button>
          </div>
          {reels.length === 0 ? (
            <Card className="p-6 text-center text-sm text-music-text-muted">
              No reels in the last 24 hours. Post a 40s video on the feed!
            </Card>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {reels.map(r => (
                <div key={r.id} className="relative aspect-[9/16] rounded-xl overflow-hidden bg-black group cursor-pointer" onClick={() => setOpenReel(r)}>
                  <video src={r.video_url} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                  <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent text-white text-[10px] space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1"><Heart className="w-2.5 h-2.5" />{r.like_count}</span>
                      <span className="flex items-center gap-1"><Coins className="w-2.5 h-2.5" />{Number(r.coins_earned).toFixed(0)}</span>
                    </div>
                    <div className="flex items-center justify-between opacity-80">
                      <span className="flex items-center gap-1"><MessageCircle className="w-2.5 h-2.5" />{r.comment_count}</span>
                      <span className="flex items-center gap-1"><Gift className="w-2.5 h-2.5" />{r.gift_count}</span>
                    </div>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); deleteReel(r.id); }} className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reel detail modal */}
        <Dialog open={!!openReel} onOpenChange={(o) => !o && setOpenReel(null)}>
          <DialogContent className="max-w-md p-0 overflow-hidden bg-black">
            <DialogHeader className="px-4 pt-4">
              <DialogTitle className="text-white">Reel analytics</DialogTitle>
            </DialogHeader>
            {openReel && (
              <div className="space-y-3">
                <video src={openReel.video_url} controls autoPlay className="w-full max-h-[55vh] object-contain bg-black" />
                <div className="px-4 pb-4 grid grid-cols-2 gap-2 text-white">
                  <div className="bg-white/10 rounded-lg p-3">
                    <p className="text-xs opacity-70 flex items-center gap-1"><Heart className="w-3 h-3" /> Likes</p>
                    <p className="text-xl font-bold">{openReel.like_count}</p>
                  </div>
                  <div className="bg-white/10 rounded-lg p-3">
                    <p className="text-xs opacity-70 flex items-center gap-1"><MessageCircle className="w-3 h-3" /> Comments</p>
                    <p className="text-xl font-bold">{openReel.comment_count}</p>
                  </div>
                  <div className="bg-white/10 rounded-lg p-3">
                    <p className="text-xs opacity-70 flex items-center gap-1"><Gift className="w-3 h-3" /> Gifts</p>
                    <p className="text-xl font-bold">{openReel.gift_count}</p>
                  </div>
                  <div className="bg-yellow-500/20 rounded-lg p-3">
                    <p className="text-xs opacity-70 flex items-center gap-1"><Coins className="w-3 h-3" /> Coins earned</p>
                    <p className="text-xl font-bold">{Number(openReel.coins_earned).toFixed(2)}</p>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Quick Actions */}
        <div>
          <h2 className="text-xl font-bold text-music-text mb-3">Quick Actions</h2>
          <div className="space-y-2">
            <button 
              onClick={() => navigate('/creator/songs')} 
              className="w-full bg-music-card border border-border rounded-xl p-4 flex items-center justify-between hover:bg-music-card-hover transition-smooth group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Music className="w-5 h-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-music-text font-medium">Manage My Songs</p>
                  <p className="text-xs text-music-text-muted">View and edit your tracks</p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-music-text-muted group-hover:text-primary transition-smooth" />
            </button>

            <button 
              onClick={() => navigate('/creator/coins')} 
              className="w-full bg-music-card border border-border rounded-xl p-4 flex items-center justify-between hover:bg-music-card-hover transition-smooth group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Coins className="w-5 h-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-music-text font-medium">View Coin History</p>
                  <p className="text-xs text-music-text-muted">Track your earnings</p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-music-text-muted group-hover:text-primary transition-smooth" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
