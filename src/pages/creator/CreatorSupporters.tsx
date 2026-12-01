import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Heart, Coins, Music, User, MessageSquare, TrendingUp, Sparkles, Send } from 'lucide-react';
import { format } from 'date-fns';
import ThankYouMessageModal from '@/components/ThankYouMessageModal';
import { useRealtimeSupportNotifications } from '@/hooks/useRealtimeSupportNotifications';

interface Supporter {
  id: string;
  from_user_id: string;
  amount: number;
  message: string | null;
  song_id: string | null;
  album_id: string | null;
  playlist_id: string | null;
  created_at: string;
  profile: {
    username: string | null;
    artist_name: string | null;
    avatar_url: string | null;
  } | null;
  song: {
    title: string;
  } | null;
}

interface AggregatedSupporter {
  from_user_id: string;
  totalAmount: number;
  supportCount: number;
  lastMessage: string | null;
  lastSupportDate: string;
  profile: {
    username: string | null;
    artist_name: string | null;
    avatar_url: string | null;
  } | null;
}

export default function CreatorSupporters() {
  const { user } = useAuth();
  const [supporters, setSupporters] = useState<Supporter[]>([]);
  const [aggregatedSupporters, setAggregatedSupporters] = useState<AggregatedSupporter[]>([]);
  const [totalReceived, setTotalReceived] = useState(0);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'all' | 'top'>('all');
  const [thankYouModal, setThankYouModal] = useState<{
    open: boolean;
    supporterId: string;
    supporterName: string;
    supportAmount: number;
    supportId: string;
  }>({
    open: false,
    supporterId: '',
    supporterName: '',
    supportAmount: 0,
    supportId: '',
  });

  // Enable real-time support notifications
  useRealtimeSupportNotifications();

  useEffect(() => {
    if (user) {
      fetchSupporters();
    }
  }, [user]);

  const fetchSupporters = async () => {
    try {
      // Fetch supports
      const { data: supportsData, error: supportsError } = await supabase
        .from('supports')
        .select('*, song:songs(title)')
        .eq('to_user_id', user?.id)
        .order('created_at', { ascending: false });

      if (supportsError) throw supportsError;

      // Get unique user IDs for profile lookup
      const userIds = [...new Set((supportsData || []).map(s => s.from_user_id))];
      
      // Fetch profiles separately
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, username, artist_name, avatar_url')
        .in('id', userIds);

      // Create profile lookup map
      const profileMap: Record<string, any> = {};
      (profilesData || []).forEach(p => {
        profileMap[p.id] = p;
      });

      // Format data with profiles
      const formattedData = (supportsData || []).map(item => ({
        ...item,
        profile: profileMap[item.from_user_id] || null,
        song: Array.isArray(item.song) ? item.song[0] : item.song,
      }));

      setSupporters(formattedData);

      // Calculate total received
      const total = formattedData.reduce((sum, s) => sum + Number(s.amount), 0);
      setTotalReceived(total);

      // Aggregate by supporter
      const aggregated: Record<string, AggregatedSupporter> = {};
      formattedData.forEach(s => {
        if (!aggregated[s.from_user_id]) {
          aggregated[s.from_user_id] = {
            from_user_id: s.from_user_id,
            totalAmount: 0,
            supportCount: 0,
            lastMessage: null,
            lastSupportDate: s.created_at,
            profile: s.profile,
          };
        }
        aggregated[s.from_user_id].totalAmount += Number(s.amount);
        aggregated[s.from_user_id].supportCount += 1;
        if (s.message && !aggregated[s.from_user_id].lastMessage) {
          aggregated[s.from_user_id].lastMessage = s.message;
        }
      });

      const sortedAggregated = Object.values(aggregated).sort((a, b) => b.totalAmount - a.totalAmount);
      setAggregatedSupporters(sortedAggregated);
    } catch (error) {
      console.error('Error fetching supporters:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDisplayName = (profile: AggregatedSupporter['profile']) => {
    return profile?.artist_name || profile?.username || 'Anonymous';
  };

  const openThankYouModal = (support: Supporter) => {
    setThankYouModal({
      open: true,
      supporterId: support.from_user_id,
      supporterName: getDisplayName(support.profile),
      supportAmount: Number(support.amount),
      supportId: support.id,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-music-bg pb-24">
        <div className="px-4 pt-6 pb-4">
          <div className="h-8 bg-music-card-hover rounded-lg w-48 animate-pulse mb-2"></div>
          <div className="h-4 bg-music-card-hover rounded w-32 animate-pulse"></div>
        </div>
        <div className="px-4 space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-music-card rounded-2xl p-4 animate-pulse">
              <div className="h-16 bg-music-card-hover rounded-xl"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-music-bg pb-24">
      {/* Header */}
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center gap-2 mb-2">
          <Heart className="h-5 w-5 text-primary fill-primary" />
          <span className="text-xs font-semibold text-primary uppercase tracking-wider">
            Fan Support
          </span>
        </div>
        <h1 className="text-3xl font-bold text-music-text mb-1">Supporters</h1>
        <p className="text-sm text-music-text-muted">Fans who have supported you</p>
      </div>

      <div className="px-4 space-y-6">
        {/* Stats Card */}
        <Card className="bg-gradient-primary rounded-2xl p-5 shadow-primary">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-white/80 font-medium mb-1">Total Received</p>
              <p className="text-3xl font-bold text-white">{totalReceived.toFixed(2)}</p>
              <p className="text-xs text-white/60 mt-1">Xenco Coins</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Coins className="w-10 h-10 text-white/80" />
              <p className="text-xs text-white/60">{aggregatedSupporters.length} fans</p>
            </div>
          </div>
        </Card>

        {/* View Toggle */}
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('top')}
            className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-all ${
              viewMode === 'top'
                ? 'bg-primary text-white'
                : 'bg-music-card text-music-text hover:bg-music-card-hover'
            }`}
          >
            <TrendingUp className="w-4 h-4 inline mr-2" />
            Top Supporters
          </button>
          <button
            onClick={() => setViewMode('all')}
            className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-all ${
              viewMode === 'all'
                ? 'bg-primary text-white'
                : 'bg-music-card text-music-text hover:bg-music-card-hover'
            }`}
          >
            <Sparkles className="w-4 h-4 inline mr-2" />
            All Activity
          </button>
        </div>

        {/* Top Supporters View */}
        {viewMode === 'top' && (
          <div>
            <h2 className="text-xl font-bold text-music-text mb-3">Top Supporters</h2>
            {aggregatedSupporters.length === 0 ? (
              <Card className="bg-music-card border border-border rounded-2xl p-8 text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-bold text-music-text mb-2">No supporters yet</h3>
                <p className="text-sm text-music-text-muted">
                  When fans support your music, they'll appear here!
                </p>
              </Card>
            ) : (
              <div className="space-y-3">
                {aggregatedSupporters.map((supporter, index) => (
                  <Card 
                    key={supporter.from_user_id} 
                    className="bg-music-card border border-border rounded-2xl p-4 hover:bg-music-card-hover transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {/* Rank Badge */}
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                        index === 0 ? 'bg-yellow-500 text-black' :
                        index === 1 ? 'bg-gray-400 text-black' :
                        index === 2 ? 'bg-amber-700 text-white' :
                        'bg-music-card-hover text-music-text-muted'
                      }`}>
                        {index + 1}
                      </div>
                      
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={supporter.profile?.avatar_url || ''} />
                        <AvatarFallback className="bg-primary/10 text-primary">
                          <User className="w-5 h-5" />
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-music-text truncate">
                          {getDisplayName(supporter.profile)}
                        </p>
                        <p className="text-xs text-music-text-muted">
                          {supporter.supportCount} support{supporter.supportCount > 1 ? 's' : ''}
                        </p>
                        {supporter.lastMessage && (
                          <p className="text-xs text-primary/80 mt-1 truncate flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            "{supporter.lastMessage}"
                          </p>
                        )}
                      </div>
                      
                      <div className="text-right">
                        <p className="font-bold text-primary">{supporter.totalAmount.toFixed(2)}</p>
                        <p className="text-[10px] text-music-text-muted">coins</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* All Activity View */}
        {viewMode === 'all' && (
          <div>
            <h2 className="text-xl font-bold text-music-text mb-3">Recent Activity</h2>
            {supporters.length === 0 ? (
              <Card className="bg-music-card border border-border rounded-2xl p-8 text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-bold text-music-text mb-2">No support yet</h3>
                <p className="text-sm text-music-text-muted">
                  When fans support your music, their activity will appear here!
                </p>
              </Card>
            ) : (
              <div className="space-y-3">
                {supporters.map((support) => (
                  <Card 
                    key={support.id} 
                    className="bg-music-card border border-border rounded-2xl p-4 hover:bg-music-card-hover transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={support.profile?.avatar_url || ''} />
                        <AvatarFallback className="bg-primary/10 text-primary">
                          <User className="w-4 h-4" />
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-bold text-sm text-music-text truncate">
                            {getDisplayName(support.profile)}
                          </p>
                          <span className="font-bold text-primary text-sm">
                            +{Number(support.amount).toFixed(2)}
                          </span>
                        </div>
                        
                        {support.song && (
                          <p className="text-xs text-music-text-muted flex items-center gap-1 mb-1">
                            <Music className="w-3 h-3" />
                            Supported on "{support.song.title}"
                          </p>
                        )}
                        
                        {support.message && (
                          <div className="bg-primary/5 rounded-xl p-2 mt-2 border border-primary/10">
                            <p className="text-xs text-music-text italic">"{support.message}"</p>
                          </div>
                        )}
                        
                        <div className="flex items-center justify-between mt-2">
                          <p className="text-[10px] text-music-text-muted">
                            {format(new Date(support.created_at), 'MMM d, yyyy • h:mm a')}
                          </p>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openThankYouModal(support)}
                            className="h-7 px-2 text-xs text-primary hover:text-primary hover:bg-primary/10"
                          >
                            <Send className="w-3 h-3 mr-1" />
                            Thank
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Thank You Modal */}
      <ThankYouMessageModal
        open={thankYouModal.open}
        onOpenChange={(open) => setThankYouModal(prev => ({ ...prev, open }))}
        supporterId={thankYouModal.supporterId}
        supporterName={thankYouModal.supporterName}
        supportAmount={thankYouModal.supportAmount}
        supportId={thankYouModal.supportId}
      />
    </div>
  );
}
