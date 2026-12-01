import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart3, TrendingUp, Heart, MessageCircle, Coins, Music, MapPin, Globe } from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { format, subDays, subWeeks, subMonths, startOfDay, startOfWeek, startOfMonth } from 'date-fns';
import ReelAttributionCard from '@/components/ReelAttributionCard';

type TimeRange = 'daily' | 'weekly' | 'monthly';

interface StreamDataPoint {
  date: string;
  streams: number;
}

interface EngagementData {
  totalLikes: number;
  totalComments: number;
  totalStreams: number;
  engagementRate: string;
}

interface RevenueData {
  streamCoins: number;
  supportCoins: number;
  promotionCoins: number;
  total: number;
}

interface GeoDataPoint {
  location: string;
  listeners: number;
  percentage: number;
}

export default function CreatorAnalytics() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [timeRange, setTimeRange] = useState<TimeRange>('daily');
  const [streamData, setStreamData] = useState<StreamDataPoint[]>([]);
  const [engagement, setEngagement] = useState<EngagementData>({ totalLikes: 0, totalComments: 0, totalStreams: 0, engagementRate: '0' });
  const [revenue, setRevenue] = useState<RevenueData>({ streamCoins: 0, supportCoins: 0, promotionCoins: 0, total: 0 });
  const [geoData, setGeoData] = useState<GeoDataPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadAllData();
  }, [user, timeRange]);

  const loadAllData = async () => {
    if (!user) return;
    setLoading(true);
    await Promise.all([loadStreamData(), loadEngagement(), loadRevenue(), loadGeoData()]);
    setLoading(false);
  };

  const loadStreamData = async () => {
    if (!user) return;

    // Get all user's song IDs
    const { data: songs } = await supabase
      .from('songs')
      .select('id')
      .eq('user_id', user.id);

    if (!songs?.length) { setStreamData([]); return; }

    const songIds = songs.map(s => s.id);
    let startDate: Date;
    const now = new Date();

    if (timeRange === 'daily') startDate = subDays(now, 30);
    else if (timeRange === 'weekly') startDate = subWeeks(now, 12);
    else startDate = subMonths(now, 12);

    const { data: plays } = await supabase
      .from('plays')
      .select('created_at')
      .in('song_id', songIds)
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: true });

    if (!plays?.length) { setStreamData([]); return; }

    // Group by period
    const grouped: Record<string, number> = {};

    plays.forEach(play => {
      const d = new Date(play.created_at);
      let key: string;
      if (timeRange === 'daily') key = format(startOfDay(d), 'MMM dd');
      else if (timeRange === 'weekly') key = format(startOfWeek(d), 'MMM dd');
      else key = format(startOfMonth(d), 'MMM yyyy');
      grouped[key] = (grouped[key] || 0) + 1;
    });

    setStreamData(Object.entries(grouped).map(([date, streams]) => ({ date, streams })));
  };

  const loadEngagement = async () => {
    if (!user) return;

    const { data: songs } = await supabase
      .from('songs')
      .select('id')
      .eq('user_id', user.id);

    if (!songs?.length) return;
    const songIds = songs.map(s => s.id);

    const [likesRes, commentsRes, playsRes] = await Promise.all([
      supabase.from('likes').select('id', { count: 'exact' }).in('song_id', songIds),
      supabase.from('comments').select('id', { count: 'exact' }).in('song_id', songIds),
      supabase.from('plays').select('id', { count: 'exact' }).in('song_id', songIds),
    ]);

    const totalLikes = likesRes.count || 0;
    const totalComments = commentsRes.count || 0;
    const totalStreams = playsRes.count || 0;
    const rate = totalStreams > 0 ? (((totalLikes + totalComments) / totalStreams) * 100).toFixed(1) : '0';

    setEngagement({ totalLikes, totalComments, totalStreams, engagementRate: rate });
  };

  const loadRevenue = async () => {
    if (!user) return;

    const { data: transactions } = await supabase
      .from('coin_transactions')
      .select('amount, transaction_type')
      .eq('user_id', user.id);

    if (!transactions?.length) {
      setRevenue({ streamCoins: 0, supportCoins: 0, promotionCoins: 0, total: 0 });
      return;
    }

    let streamCoins = 0, supportCoins = 0, promotionCoins = 0;
    transactions.forEach(tx => {
      const amt = Number(tx.amount);
      if (amt <= 0) return;
      if (tx.transaction_type === 'stream_earning' || tx.transaction_type === 'play_earning' || tx.transaction_type === 'milestone_bonus') {
        streamCoins += amt;
      } else if (tx.transaction_type === 'support_received' || tx.transaction_type === 'tip_received') {
        supportCoins += amt;
      } else if (tx.transaction_type === 'promotion_refund' || tx.transaction_type.includes('promo')) {
        promotionCoins += amt;
      } else {
        streamCoins += amt; // default bucket
      }
    });

    setRevenue({ streamCoins, supportCoins, promotionCoins, total: streamCoins + supportCoins + promotionCoins });
  };

  const loadGeoData = async () => {
    if (!user) return;

    const { data: songs } = await supabase
      .from('songs')
      .select('id')
      .eq('user_id', user.id);

    if (!songs?.length) { setGeoData([]); return; }
    const songIds = songs.map(s => s.id);

    // Get unique listener user_ids from plays
    const { data: plays } = await supabase
      .from('plays')
      .select('user_id')
      .in('song_id', songIds)
      .not('user_id', 'is', null);

    if (!plays?.length) { setGeoData([]); return; }

    const uniqueUserIds = [...new Set(plays.map(p => p.user_id).filter(Boolean))] as string[];

    // Get profiles with hometown
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, hometown')
      .in('id', uniqueUserIds.slice(0, 500));

    if (!profiles?.length) { setGeoData([]); return; }

    // Count by location
    const locationCounts = new Map<string, number>();
    let totalWithLocation = 0;

    profiles.forEach(p => {
      const loc = p.hometown?.trim();
      if (loc) {
        // Count how many plays this user has
        const userPlays = plays.filter(pl => pl.user_id === p.id).length;
        locationCounts.set(loc, (locationCounts.get(loc) || 0) + userPlays);
        totalWithLocation += userPlays;
      }
    });

    const sorted = Array.from(locationCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([location, listeners]) => ({
        location,
        listeners,
        percentage: totalWithLocation > 0 ? Math.round((listeners / totalWithLocation) * 100) : 0,
      }));

    setGeoData(sorted);
  };

  const GEO_COLORS = [
    'hsl(142, 70%, 45%)', 'hsl(217, 91%, 60%)', 'hsl(45, 93%, 47%)',
    'hsl(280, 65%, 55%)', 'hsl(0, 84%, 60%)', 'hsl(190, 80%, 45%)',
    'hsl(330, 70%, 55%)', 'hsl(160, 60%, 45%)', 'hsl(30, 90%, 50%)',
    'hsl(250, 60%, 55%)',
  ];

  const COLORS = ['hsl(142, 70%, 45%)', 'hsl(217, 91%, 60%)', 'hsl(45, 93%, 47%)'];

  const pieData = [
    { name: t('analytics.streamRevenue'), value: revenue.streamCoins },
    { name: t('analytics.support'), value: revenue.supportCoins },
    { name: t('analytics.promotionRevenue'), value: revenue.promotionCoins },
  ].filter(d => d.value > 0);

  return (
    <div className="min-h-screen bg-background pb-6">
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center gap-2 mb-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          <span className="text-xs font-semibold text-primary uppercase tracking-wider">{t('creator.analytics')}</span>
        </div>
        <h1 className="text-3xl font-bold mb-1">{t('analytics.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('analytics.deepInsights')}</p>
      </div>

      <div className="px-4 space-y-6">
        {/* Engagement Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="bg-card border">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Music className="w-4 h-4 text-primary" />
                <span className="text-xs text-muted-foreground">{t('analytics.streams')}</span>
              </div>
              <p className="text-2xl font-bold">{engagement.totalStreams.toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card className="bg-card border">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Heart className="w-4 h-4 text-destructive" />
                <span className="text-xs text-muted-foreground">{t('analytics.likes')}</span>
              </div>
              <p className="text-2xl font-bold">{engagement.totalLikes.toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card className="bg-card border">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <MessageCircle className="w-4 h-4 text-primary" />
                <span className="text-xs text-muted-foreground">{t('analytics.comments')}</span>
              </div>
              <p className="text-2xl font-bold">{engagement.totalComments.toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card className="bg-card border">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-primary" />
                <span className="text-xs text-muted-foreground">{t('analytics.engagementRate')}</span>
              </div>
              <p className="text-2xl font-bold">{engagement.engagementRate}%</p>
            </CardContent>
          </Card>
        </div>

        {/* Streams Over Time */}
        <Card className="bg-card border">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{t('analytics.streamsOverTime')}</CardTitle>
              <Tabs value={timeRange} onValueChange={(v) => setTimeRange(v as TimeRange)}>
                <TabsList className="h-8">
                  <TabsTrigger value="daily" className="text-xs px-2 h-6">{t('analytics.daily')}</TabsTrigger>
                  <TabsTrigger value="weekly" className="text-xs px-2 h-6">{t('analytics.weekly')}</TabsTrigger>
                  <TabsTrigger value="monthly" className="text-xs px-2 h-6">{t('analytics.monthly')}</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>
          <CardContent>
            {streamData.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">{t('analytics.noData')}</div>
            ) : (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={streamData}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11 }} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="streams"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--primary))', r: 3 }}
                      name={t('analytics.streams')}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Revenue Breakdown */}
        <Card className="bg-card border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Coins className="w-5 h-5 text-primary" />
              {t('analytics.revenueBreakdown')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {revenue.total === 0 ? (
              <div className="text-center py-12 text-muted-foreground">{t('analytics.noData')}</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {pieData.map((_, index) => (
                          <Cell key={index} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => `${value.toFixed(2)} coins`}
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                        }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-4 flex flex-col justify-center">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[0] }} />
                      <span className="text-sm">{t('analytics.streamEarnings')}</span>
                    </div>
                    <span className="font-bold">{revenue.streamCoins.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[1] }} />
                      <span className="text-sm">{t('analytics.support')}</span>
                    </div>
                    <span className="font-bold">{revenue.supportCoins.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[2] }} />
                      <span className="text-sm">{t('analytics.promotionRevenue')}</span>
                    </div>
                    <span className="font-bold">{revenue.promotionCoins.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-primary/10 border border-primary/20">
                    <span className="font-medium">{t('analytics.totalRevenue')}</span>
                    <span className="text-xl font-bold text-primary">{revenue.total.toFixed(2)} coins</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Geographic Listener Data */}
        <Card className="bg-card border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Globe className="w-5 h-5 text-primary" />
              {t('analytics.geographic')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {geoData.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">{t('analytics.noGeoData')}</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={geoData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis dataKey="location" type="category" tick={{ fontSize: 11 }} width={100} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                        }}
                        formatter={(value: number) => [`${value} ${t('analytics.listeners')}`, t('analytics.streams')]}
                      />
                      <Bar dataKey="listeners" radius={[0, 6, 6, 0]}>
                        {geoData.map((_, index) => (
                          <Cell key={index} fill={GEO_COLORS[index % GEO_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-muted-foreground mb-3">{t('analytics.topLocations')}</h3>
                  {geoData.map((item, i) => (
                    <div key={item.location} className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/50">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold bg-primary/10 text-primary">
                        {i + 1}
                      </div>
                      <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-sm flex-1 font-medium">{item.location}</span>
                      <span className="text-xs text-muted-foreground">{item.listeners} {t('analytics.listeners')}</span>
                      <span className="text-xs font-semibold text-primary">{item.percentage}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Engagement Bar Chart */}
        <Card className="bg-card border">
          <CardHeader>
            <CardTitle className="text-lg">{t('analytics.engagementBreakdown')}</CardTitle>
          </CardHeader>
          <CardContent>
            {engagement.totalStreams === 0 ? (
              <div className="text-center py-12 text-muted-foreground">{t('analytics.noData')}</div>
            ) : (
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[
                    { name: t('analytics.streams'), value: engagement.totalStreams },
                    { name: t('analytics.likes'), value: engagement.totalLikes },
                    { name: t('analytics.comments'), value: engagement.totalComments },
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {[
                        { fill: 'hsl(142, 70%, 45%)' },
                        { fill: 'hsl(0, 84%, 60%)' },
                        { fill: 'hsl(217, 91%, 60%)' },
                      ].map((entry, index) => (
                        <Cell key={index} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <ReelAttributionCard />
      </div>
    </div>
  );
}
