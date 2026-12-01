import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Coins, TrendingUp, TrendingDown, Users, Swords, Megaphone, Wallet } from 'lucide-react';

export default function AdminCoins() {
  const [stats, setStats] = useState({
    totalCirculation: 0,
    totalEarned: 0,
    totalSpent: 0,
    activeUsers: 0,
    battleCommission: 0,
    promotionRevenue: 0,
    adminTotalProfit: 0,
  });
  const [topEarners, setTopEarners] = useState<any[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch coin stats
      const { data: balances } = await supabase
        .from('coin_balances')
        .select('balance, total_earned, total_spent');

      // Fetch admin commission & promotion revenue from transactions
      const { data: commissionTx } = await supabase
        .from('coin_transactions')
        .select('amount, transaction_type')
        .in('transaction_type', ['battle_admin_fee', 'spend_promotion']);

      const battleCommission = (commissionTx || [])
        .filter(t => t.transaction_type === 'battle_admin_fee')
        .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);
      const promotionRevenue = (commissionTx || [])
        .filter(t => t.transaction_type === 'spend_promotion')
        .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);
      const adminTotalProfit = battleCommission + promotionRevenue;

      if (balances) {
        const totalCirculation = balances.reduce((sum, b) => sum + Number(b.balance), 0);
        const totalEarned = balances.reduce((sum, b) => sum + Number(b.total_earned), 0);
        const totalSpent = balances.reduce((sum, b) => sum + Number(b.total_spent), 0);
        
        setStats({
          totalCirculation,
          totalEarned,
          totalSpent,
          activeUsers: balances.length,
          battleCommission,
          promotionRevenue,
          adminTotalProfit,
        });
      }

      // Fetch top earners with user_id reference to profiles
      const { data: earners } = await supabase
        .from('coin_balances')
        .select('*, user_id')
        .order('total_earned', { ascending: false })
        .limit(10);

      // Fetch profile info for top earners
      if (earners && earners.length > 0) {
        const userIds = earners.map(e => e.user_id);
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, username, avatar_url')
          .in('id', userIds);

        const profilesMap = new Map(profilesData?.map(p => [p.id, p]) || []);
        const earnersWithProfiles = earners.map(e => ({
          ...e,
          profiles: profilesMap.get(e.user_id) || null
        }));
        setTopEarners(earnersWithProfiles);
      } else {
        setTopEarners([]);
      }

      // Fetch recent transactions (skip legacy "noop" placeholders)
      const { data: transactions } = await supabase
        .from('coin_transactions')
        .select('*, user_id')
        .neq('transaction_type', 'noop')
        .order('created_at', { ascending: false })
        .limit(20);

      // Fetch profile info for transactions
      if (transactions && transactions.length > 0) {
        const userIds = [...new Set(transactions.map(t => t.user_id))];
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, username')
          .in('id', userIds);

        const profilesMap = new Map(profilesData?.map(p => [p.id, p]) || []);
        const transactionsWithProfiles = transactions.map(t => ({
          ...t,
          profiles: profilesMap.get(t.user_id) || null
        }));
        setRecentTransactions(transactionsWithProfiles);
      } else {
        setRecentTransactions([]);
      }
    } catch (error) {
      console.error('Error fetching coin data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Coin Management</h1>
        <p className="text-muted-foreground">Monitor Xenco Coin economy</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Circulation</CardTitle>
            <Coins className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCirculation.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Earned</CardTitle>
            <TrendingUp className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalEarned.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
            <TrendingDown className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSpent.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeUsers}</div>
          </CardContent>
        </Card>
      </div>

      <div className="mb-8">
        <h2 className="text-xl font-bold mb-3">Admin Revenue Breakdown</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Coins the platform retains as commission. Battle fees come from the 5% admin cut on every settled battle's prize pool. Promotion revenue is what creators pay to boost their songs.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-primary/40">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Battle Commission (5%)</CardTitle>
              <Swords className="w-4 h-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.battleCommission.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">From settled music battles</p>
            </CardContent>
          </Card>

          <Card className="border-primary/40">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Promotion Revenue</CardTitle>
              <Megaphone className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.promotionRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">From song promotion purchases</p>
            </CardContent>
          </Card>

          <Card className="border-primary bg-primary/5">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Admin Profit</CardTitle>
              <Wallet className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{stats.adminTotalProfit.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">Battle + Promotion combined</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top Earners</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Earned</TableHead>
                  <TableHead>Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topEarners.map((earner) => (
                  <TableRow key={earner.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {earner.profiles?.avatar_url && (
                          <img src={earner.profiles.avatar_url} alt="" className="w-8 h-8 rounded-full" />
                        )}
                        {earner.profiles?.username || 'Unknown'}
                      </div>
                    </TableCell>
                    <TableCell>{Number(earner.total_earned).toFixed(2)}</TableCell>
                    <TableCell>{Number(earner.balance).toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentTransactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell>{tx.profiles?.username || 'Unknown'}</TableCell>
                    <TableCell className="text-sm">{(tx.transaction_type || '').replace(/_/g, ' ') || '—'}</TableCell>
                    <TableCell className={tx.amount > 0 ? 'text-green-500' : 'text-red-500'}>
                      {tx.amount > 0 ? '+' : ''}{Number(tx.amount).toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
