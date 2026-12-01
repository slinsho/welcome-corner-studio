import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAdminCheck } from '@/hooks/useAdminCheck';
import { Card } from '@/components/ui/card';
import { Users, Music, Album, ListMusic, Coins, AlertCircle, Play, Heart, UserPlus, TrendingUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface DashboardStats {
  totalUsers: number;
  totalSongs: number;
  totalAlbums: number;
  totalPlaylists: number;
  totalCoins: number;
  totalStreams: number;
}

interface RecentActivity {
  id: string;
  type: 'play' | 'like' | 'follow' | 'song' | 'promotion';
  message: string;
  created_at: string;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { isAdmin, loading } = useAdminCheck();
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalSongs: 0,
    totalAlbums: 0,
    totalPlaylists: 0,
    totalCoins: 0,
    totalStreams: 0,
  });
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);

  useEffect(() => {
    if (!loading && !isAdmin) {
      navigate('/');
    }
  }, [isAdmin, loading, navigate]);

  useEffect(() => {
    if (isAdmin) {
      loadStats();
      loadRecentActivity();
    }
  }, [isAdmin]);

  const loadStats = async () => {
    try {
      const [usersRes, songsRes, albumsRes, playlistsRes, coinsRes, playsRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('songs').select('id', { count: 'exact', head: true }),
        supabase.from('albums').select('id', { count: 'exact', head: true }),
        supabase.from('playlists').select('id', { count: 'exact', head: true }),
        supabase.from('coin_balances').select('balance'),
        supabase.from('plays').select('id', { count: 'exact', head: true }),
      ]);

      const totalCoins = coinsRes.data?.reduce((sum, b) => sum + Number(b.balance), 0) || 0;

      setStats({
        totalUsers: usersRes.count || 0,
        totalSongs: songsRes.count || 0,
        totalAlbums: albumsRes.count || 0,
        totalPlaylists: playlistsRes.count || 0,
        totalCoins,
        totalStreams: playsRes.count || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadRecentActivity = async () => {
    try {
      const activities: RecentActivity[] = [];

      // Get recent plays
      const { data: playsData } = await supabase
        .from('plays')
        .select('id, created_at, song_id')
        .order('created_at', { ascending: false })
        .limit(5);

      if (playsData) {
        const songIds = playsData.map(p => p.song_id);
        const { data: songsData } = await supabase
          .from('songs')
          .select('id, title')
          .in('id', songIds);
        
        const songsMap = new Map(songsData?.map(s => [s.id, s.title]) || []);
        
        playsData.forEach(play => {
          activities.push({
            id: `play-${play.id}`,
            type: 'play',
            message: `Song "${songsMap.get(play.song_id) || 'Unknown'}" was played`,
            created_at: play.created_at,
          });
        });
      }

      // Get recent likes
      const { data: likesData } = await supabase
        .from('likes')
        .select('id, created_at, song_id')
        .order('created_at', { ascending: false })
        .limit(5);

      if (likesData) {
        const songIds = likesData.map(l => l.song_id);
        const { data: songsData } = await supabase
          .from('songs')
          .select('id, title')
          .in('id', songIds);
        
        const songsMap = new Map(songsData?.map(s => [s.id, s.title]) || []);
        
        likesData.forEach(like => {
          activities.push({
            id: `like-${like.id}`,
            type: 'like',
            message: `Song "${songsMap.get(like.song_id) || 'Unknown'}" received a like`,
            created_at: like.created_at || new Date().toISOString(),
          });
        });
      }

      // Get recent follows
      const { data: followsData } = await supabase
        .from('follows')
        .select('id, created_at, follower_id, following_id')
        .order('created_at', { ascending: false })
        .limit(5);

      if (followsData) {
        followsData.forEach(follow => {
          activities.push({
            id: `follow-${follow.id}`,
            type: 'follow',
            message: 'New follow activity',
            created_at: follow.created_at || new Date().toISOString(),
          });
        });
      }

      // Get recent promotions
      const { data: promotionsData } = await supabase
        .from('promotions')
        .select('id, created_at, content_id, status')
        .order('created_at', { ascending: false })
        .limit(5);

      if (promotionsData) {
        const songIds = promotionsData.map(p => p.content_id);
        const { data: songsData } = await supabase
          .from('songs')
          .select('id, title')
          .in('id', songIds);
        
        const songsMap = new Map(songsData?.map(s => [s.id, s.title]) || []);
        
        promotionsData.forEach(promo => {
          activities.push({
            id: `promo-${promo.id}`,
            type: 'promotion',
            message: `Promotion for "${songsMap.get(promo.content_id) || 'Unknown'}" (${promo.status})`,
            created_at: promo.created_at || new Date().toISOString(),
          });
        });
      }

      // Sort by date and take top 10
      activities.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setRecentActivity(activities.slice(0, 10));
    } catch (error) {
      console.error('Error loading recent activity:', error);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'play': return <Play className="w-4 h-4 text-blue-500" />;
      case 'like': return <Heart className="w-4 h-4 text-red-500" />;
      case 'follow': return <UserPlus className="w-4 h-4 text-green-500" />;
      case 'promotion': return <TrendingUp className="w-4 h-4 text-purple-500" />;
      default: return <Music className="w-4 h-4 text-muted-foreground" />;
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!isAdmin) return null;

  const StatCard = ({ icon: Icon, label, value, color }: any) => (
    <Card className="p-6">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{value.toLocaleString()}</p>
        </div>
      </div>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-8">
        <h1 className="text-4xl font-bold mb-8">Admin Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <StatCard icon={Users} label="Total Users" value={stats.totalUsers} color="bg-blue-500" />
          <StatCard icon={Music} label="Total Songs" value={stats.totalSongs} color="bg-purple-500" />
          <StatCard icon={Album} label="Total Albums" value={stats.totalAlbums} color="bg-pink-500" />
          <StatCard icon={ListMusic} label="Total Playlists" value={stats.totalPlaylists} color="bg-green-500" />
          <StatCard icon={Coins} label="Total Coins" value={stats.totalCoins.toFixed(2)} color="bg-yellow-500" />
          <StatCard icon={AlertCircle} label="Total Streams" value={stats.totalStreams} color="bg-red-500" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h2 className="text-xl font-bold mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <button
                onClick={() => navigate('/admin/users')}
                className="w-full text-left px-4 py-2 rounded-lg hover:bg-accent transition-colors"
              >
                Manage Users
              </button>
              <button
                onClick={() => navigate('/admin/songs')}
                className="w-full text-left px-4 py-2 rounded-lg hover:bg-accent transition-colors"
              >
                Manage Songs
              </button>
              <button
                onClick={() => navigate('/admin/reports')}
                className="w-full text-left px-4 py-2 rounded-lg hover:bg-accent transition-colors"
              >
                View Reports
              </button>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-bold mb-4">Recent Activity</h2>
            {recentActivity.length === 0 ? (
              <p className="text-muted-foreground">No recent activity.</p>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3 py-2 border-b border-border last:border-0">
                    <div className="mt-1">{getActivityIcon(activity.type)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground truncate">{activity.message}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
