import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Music, Video, Film, Gift } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface Buckets {
  stream: number;
  reel: number;
  libtube: number;
  gifts: number;
}

export default function CreatorEarningsBreakdown() {
  const { user } = useAuth();
  const [b, setB] = useState<Buckets>({ stream: 0, reel: 0, libtube: 0, gifts: 0 });

  useEffect(() => {
    if (!user) return;
    (async () => {
      // Pull positive earnings, then split video_play by is_libtube of related video
      const { data: tx } = await supabase
        .from('coin_transactions')
        .select('amount, transaction_type, description')
        .eq('user_id', user.id)
        .gt('amount', 0)
        .in('transaction_type', [
          'earn_stream', 'stream_earn', 'earn_video_play',
          'gift_received', 'video_gift_received', 'support_received', 'tip_received',
        ])
        .limit(2000);

      let stream = 0, reel = 0, libtube = 0, gifts = 0;
      for (const t of (tx as any[]) || []) {
        const amt = Number(t.amount) || 0;
        const type = t.transaction_type as string;
        if (type === 'earn_stream' || type === 'stream_earn') stream += amt;
        else if (type === 'earn_video_play') {
          // heuristic: description contains "Lib-Tube" when from long-form
          if ((t.description || '').toLowerCase().includes('lib-tube')) libtube += amt;
          else reel += amt;
        } else gifts += amt;
      }
      setB({ stream, reel, libtube, gifts });
    })();
  }, [user]);

  const Item = ({ icon: Icon, label, value, tone }: any) => (
    <Card className="bg-music-card border border-border rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <div className={`p-2 rounded-lg ${tone}`}><Icon className="w-4 h-4 text-white" /></div>
        <p className="text-xs text-music-text-muted font-medium">{label}</p>
      </div>
      <p className="text-2xl font-bold text-music-text">{value.toFixed(2)}</p>
      <p className="text-[10px] text-music-text-muted">Xenco Coins</p>
    </Card>
  );

  return (
    <div>
      <h2 className="text-xl font-bold text-music-text mb-3">Earnings by content</h2>
      <div className="grid grid-cols-2 gap-3">
        <Item icon={Music} label="Song streams" value={b.stream} tone="bg-gradient-primary" />
        <Item icon={Video} label="Reel plays" value={b.reel} tone="bg-gradient-secondary" />
        <Item icon={Film} label="Lib-Tube plays" value={b.libtube} tone="bg-gradient-primary" />
        <Item icon={Gift} label="Gifts & tips" value={b.gifts} tone="bg-gradient-secondary" />
      </div>
    </div>
  );
}
