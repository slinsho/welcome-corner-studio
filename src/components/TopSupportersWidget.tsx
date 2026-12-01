import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Heart, User, Trophy, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface TopSupporter {
  from_user_id: string;
  totalAmount: number;
  profile: {
    username: string | null;
    artist_name: string | null;
    avatar_url: string | null;
  } | null;
}

export default function TopSupportersWidget() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [topSupporters, setTopSupporters] = useState<TopSupporter[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchTopSupporters();
    }
  }, [user]);

  const fetchTopSupporters = async () => {
    try {
      // Fetch all supports for the artist
      const { data: supportsData, error: supportsError } = await supabase
        .from('supports')
        .select('from_user_id, amount')
        .eq('to_user_id', user?.id);

      if (supportsError) throw supportsError;

      // Aggregate by supporter
      const aggregated: Record<string, number> = {};
      (supportsData || []).forEach(s => {
        if (!aggregated[s.from_user_id]) {
          aggregated[s.from_user_id] = 0;
        }
        aggregated[s.from_user_id] += Number(s.amount);
      });

      // Get top 3 supporter IDs
      const sortedSupporters = Object.entries(aggregated)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3);

      if (sortedSupporters.length === 0) {
        setTopSupporters([]);
        setLoading(false);
        return;
      }

      // Fetch profiles for top supporters
      const userIds = sortedSupporters.map(([id]) => id);
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, username, artist_name, avatar_url')
        .in('id', userIds);

      const profileMap: Record<string, any> = {};
      (profilesData || []).forEach(p => {
        profileMap[p.id] = p;
      });

      const formattedSupporters: TopSupporter[] = sortedSupporters.map(([id, amount]) => ({
        from_user_id: id,
        totalAmount: amount,
        profile: profileMap[id] || null,
      }));

      setTopSupporters(formattedSupporters);
    } catch (error) {
      console.error('Error fetching top supporters:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDisplayName = (profile: TopSupporter['profile']) => {
    return profile?.artist_name || profile?.username || 'Anonymous';
  };

  const getRankStyle = (index: number) => {
    switch (index) {
      case 0:
        return 'bg-yellow-500 text-black';
      case 1:
        return 'bg-gray-400 text-black';
      case 2:
        return 'bg-amber-700 text-white';
      default:
        return 'bg-music-card-hover text-music-text-muted';
    }
  };

  if (loading) {
    return (
      <Card className="bg-music-card border border-border rounded-2xl p-4 animate-pulse">
        <div className="h-20 bg-music-card-hover rounded-xl"></div>
      </Card>
    );
  }

  return (
    <Card 
      className="bg-music-card border border-border rounded-2xl p-4 hover:bg-music-card-hover transition-colors cursor-pointer"
      onClick={() => navigate('/creator/supporters')}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-gradient-primary">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-xs text-music-text-muted font-medium">Top Supporters</p>
            <p className="text-sm font-bold text-music-text">Leaderboard</p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-music-text-muted" />
      </div>

      {topSupporters.length === 0 ? (
        <div className="text-center py-4">
          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-2">
            <Heart className="w-5 h-5 text-primary" />
          </div>
          <p className="text-xs text-music-text-muted">No supporters yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {topSupporters.map((supporter, index) => (
            <div 
              key={supporter.from_user_id}
              className="flex items-center gap-2 p-2 bg-music-card-hover rounded-xl"
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${getRankStyle(index)}`}>
                {index + 1}
              </div>
              <Avatar className="w-8 h-8">
                <AvatarImage src={supporter.profile?.avatar_url || ''} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs">
                  <User className="w-3 h-3" />
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-xs text-music-text truncate">
                  {getDisplayName(supporter.profile)}
                </p>
              </div>
              <p className="font-bold text-xs text-primary">
                {supporter.totalAmount.toFixed(2)}
              </p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
