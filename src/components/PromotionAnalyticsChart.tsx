import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Eye, MousePointerClick } from 'lucide-react';

interface Promotion {
  id: string;
  views: number;
  clicks: number;
  start_date: string;
  end_date: string;
  status: string;
  song?: {
    title: string;
    cover_url: string | null;
  };
}

interface PromotionAnalyticsChartProps {
  promotions: Promotion[];
}

export default function PromotionAnalyticsChart({ promotions }: PromotionAnalyticsChartProps) {
  // Filter active promotions only
  const activePromotions = promotions.filter(
    (p) => p.status === 'active' && new Date(p.end_date) > new Date()
  );

  if (activePromotions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="w-5 h-5" />
            Promotion Analytics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            No active promotions to display analytics for.
          </div>
        </CardContent>
      </Card>
    );
  }

  // Create chart data from promotions
  const chartData = activePromotions.map((promo) => ({
    name: promo.song?.title?.substring(0, 20) || 'Unknown',
    views: promo.views || 0,
    clicks: promo.clicks || 0,
    ctr: promo.views > 0 ? ((promo.clicks / promo.views) * 100).toFixed(1) : '0',
  }));

  // Calculate totals
  const totalViews = activePromotions.reduce((sum, p) => sum + (p.views || 0), 0);
  const totalClicks = activePromotions.reduce((sum, p) => sum + (p.clicks || 0), 0);
  const avgCTR = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(2) : '0';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Eye className="w-5 h-5" />
          Promotion Analytics
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Stats Summary */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <div className="flex items-center justify-center gap-2 text-blue-600 dark:text-blue-400 mb-1">
              <Eye className="w-4 h-4" />
              <span className="text-sm font-medium">Total Views</span>
            </div>
            <p className="text-2xl font-bold">{totalViews.toLocaleString()}</p>
          </div>
          <div className="text-center p-4 bg-purple-50 dark:bg-purple-950 rounded-lg">
            <div className="flex items-center justify-center gap-2 text-purple-600 dark:text-purple-400 mb-1">
              <MousePointerClick className="w-4 h-4" />
              <span className="text-sm font-medium">Total Clicks</span>
            </div>
            <p className="text-2xl font-bold">{totalClicks.toLocaleString()}</p>
          </div>
          <div className="text-center p-4 bg-green-50 dark:bg-green-950 rounded-lg">
            <div className="flex items-center justify-center gap-2 text-green-600 dark:text-green-400 mb-1">
              <span className="text-sm font-medium">Avg CTR</span>
            </div>
            <p className="text-2xl font-bold">{avgCTR}%</p>
          </div>
        </div>

        {/* Chart */}
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis 
                dataKey="name" 
                tick={{ fontSize: 12 }}
                tickLine={false}
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                tickLine={false}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="views" 
                stroke="hsl(217, 91%, 60%)" 
                strokeWidth={2}
                dot={{ fill: 'hsl(217, 91%, 60%)', strokeWidth: 2 }}
                name="Views"
              />
              <Line 
                type="monotone" 
                dataKey="clicks" 
                stroke="hsl(271, 91%, 65%)" 
                strokeWidth={2}
                dot={{ fill: 'hsl(271, 91%, 65%)', strokeWidth: 2 }}
                name="Clicks"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Promotion Details */}
        <div className="mt-6 space-y-3">
          <h4 className="font-medium text-sm text-muted-foreground">Active Promotions</h4>
          {activePromotions.map((promo) => (
            <div 
              key={promo.id} 
              className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"
            >
              {promo.song?.cover_url && (
                <img 
                  src={promo.song.cover_url} 
                  alt="" 
                  className="w-10 h-10 rounded"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{promo.song?.title || 'Unknown'}</p>
                <p className="text-xs text-muted-foreground">
                  Ends: {new Date(promo.end_date).toLocaleDateString()}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="text-blue-600">{promo.views || 0} views</p>
                <p className="text-purple-600">{promo.clicks || 0} clicks</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}