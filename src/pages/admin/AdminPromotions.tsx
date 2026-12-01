import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Eye, MousePointerClick, Clock, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface Promotion {
  id: string;
  content_id: string;
  content_type: string;
  user_id: string;
  coin_cost: number;
  duration_days: number;
  start_date: string;
  end_date: string;
  status: string;
  views: number;
  clicks: number;
  created_at: string;
  song?: {
    id: string;
    title: string;
    cover_url: string | null;
    artist: string | null;
  };
  profile?: {
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
  };
}

export default function AdminPromotions() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [expiringPromotions, setExpiringPromotions] = useState(false);

  useEffect(() => {
    fetchPromotions();
  }, []);

  const fetchPromotions = async () => {
    setLoading(true);
    try {
      // Fetch all promotions
      const { data: promoData, error: promoError } = await supabase
        .from('promotions')
        .select('*')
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
        .select('id, title, cover_url, artist')
        .in('id', songIds);

      // Fetch associated profiles
      const userIds = [...new Set(promoData.map(p => p.user_id))];
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .in('id', userIds);

      // Combine data
      const enrichedPromotions: Promotion[] = promoData.map(promo => ({
        ...promo,
        song: songsData?.find(s => s.id === promo.content_id),
        profile: profilesData?.find(p => p.id === promo.user_id)
      }));

      setPromotions(enrichedPromotions);
    } catch (error) {
      console.error('Error fetching promotions:', error);
      toast.error('Failed to fetch promotions');
    } finally {
      setLoading(false);
    }
  };

  const handleExpirePromotions = async () => {
    setExpiringPromotions(true);
    try {
      // Find expired promotions
      const { data: expired, error: fetchError } = await supabase
        .from('promotions')
        .select('id, content_id')
        .eq('status', 'active')
        .lt('end_date', new Date().toISOString());

      if (fetchError) throw fetchError;

      if (!expired || expired.length === 0) {
        toast.info('No expired promotions found');
        return;
      }

      // Update promotions to expired
      const { error: updateError } = await supabase
        .from('promotions')
        .update({ status: 'expired' })
        .in('id', expired.map(p => p.id));

      if (updateError) throw updateError;

      // Remove is_featured flag from songs
      const { error: songError } = await supabase
        .from('songs')
        .update({ is_featured: false })
        .in('id', expired.map(p => p.content_id));

      if (songError) throw songError;

      toast.success(`${expired.length} promotion(s) expired successfully`);
      fetchPromotions();
    } catch (error) {
      console.error('Error expiring promotions:', error);
      toast.error('Failed to expire promotions');
    } finally {
      setExpiringPromotions(false);
    }
  };

  const getStatusBadge = (promo: Promotion) => {
    const now = new Date();
    const endDate = new Date(promo.end_date);
    
    if (promo.status === 'expired' || endDate < now) {
      return <Badge variant="secondary">Expired</Badge>;
    }
    if (promo.status === 'active') {
      return <Badge className="bg-green-500">Active</Badge>;
    }
    if (promo.status === 'pending') {
      return <Badge variant="outline">Pending</Badge>;
    }
    return <Badge variant="outline">{promo.status}</Badge>;
  };

  const isExpired = (promo: Promotion) => {
    return new Date(promo.end_date) < new Date();
  };

  // Stats
  const activeCount = promotions.filter(p => p.status === 'active' && !isExpired(p)).length;
  const expiredCount = promotions.filter(p => p.status === 'expired' || isExpired(p)).length;
  const totalViews = promotions.reduce((sum, p) => sum + (p.views || 0), 0);
  const totalClicks = promotions.reduce((sum, p) => sum + (p.clicks || 0), 0);

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Promotion Management</h1>
          <p className="text-muted-foreground">Monitor all promotions (auto-approved on payment)</p>
        </div>
        <Button 
          onClick={handleExpirePromotions} 
          disabled={expiringPromotions}
          variant="outline"
          className="gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${expiringPromotions ? 'animate-spin' : ''}`} />
          Expire Ended Promotions
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active</p>
                <p className="text-2xl font-bold">{activeCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Clock className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Expired</p>
                <p className="text-2xl font-bold">{expiredCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Eye className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Views</p>
                <p className="text-2xl font-bold">{totalViews.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <MousePointerClick className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Clicks</p>
                <p className="text-2xl font-bold">{totalClicks.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Promotions</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Song</TableHead>
                <TableHead>Creator</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Views</TableHead>
                <TableHead>Clicks</TableHead>
                <TableHead>End Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {promotions.map((promo) => (
                <TableRow key={promo.id} className={isExpired(promo) ? 'opacity-60' : ''}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {promo.song?.cover_url && (
                        <img src={promo.song.cover_url} alt="" className="w-12 h-12 rounded" />
                      )}
                      <div>
                        <div className="font-medium">{promo.song?.title || 'Unknown'}</div>
                        <div className="text-sm text-muted-foreground">{promo.song?.artist}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {promo.profile?.avatar_url && (
                        <img src={promo.profile.avatar_url} alt="" className="w-8 h-8 rounded-full" />
                      )}
                      <span>{promo.profile?.username || promo.profile?.full_name || 'Unknown'}</span>
                    </div>
                  </TableCell>
                  <TableCell>{promo.duration_days} day(s)</TableCell>
                  <TableCell>{Number(promo.coin_cost).toFixed(2)} Coins</TableCell>
                  <TableCell>{promo.views || 0}</TableCell>
                  <TableCell>{promo.clicks || 0}</TableCell>
                  <TableCell>
                    <span className={isExpired(promo) ? 'text-red-500' : ''}>
                      {format(new Date(promo.end_date), 'MMM d, yyyy h:mm a')}
                    </span>
                  </TableCell>
                  <TableCell>{getStatusBadge(promo)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {promotions.length === 0 && (
            <div className="text-center py-8">
              <TrendingUp className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No promotions yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
