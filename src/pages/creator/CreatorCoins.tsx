import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Coins, TrendingUp, TrendingDown, Music, Wallet as WalletIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import CreatorEarningsBreakdown from '@/components/CreatorEarningsBreakdown';

interface Transaction {
  id: string;
  amount: number;
  transaction_type: string;
  description: string;
  created_at: string;
}

export default function CreatorCoins() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [totalEarned, setTotalEarned] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }
    loadCoinData();
    
    // Refresh coin data every 30 seconds
    const interval = setInterval(loadCoinData, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const loadCoinData = async () => {
    if (!user) return;
    try {
      const { data: balanceData } = await supabase.from('coin_balances').select('balance, total_earned, total_spent').eq('user_id', user.id).maybeSingle();
      if (balanceData) {
        setBalance(Number(balanceData.balance));
        setTotalEarned(Number(balanceData.total_earned));
        setTotalSpent(Number(balanceData.total_spent));
      }
      const { data: transactionsData } = await supabase.from('coin_transactions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
      setTransactions(transactionsData || []);
    } catch (error) {
      console.error('Error loading coin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTransactionIcon = (type: string) => {
    if (type.includes('earn')) return <TrendingUp className="w-5 h-5 text-green-500" />;
    if (type.includes('spend')) return <TrendingDown className="w-5 h-5 text-red-500" />;
    return <Music className="w-5 h-5" />;
  };

  return (
    <div className="min-h-screen bg-music-bg pb-6">
      {/* Header */}
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center gap-2 mb-2">
          <Coins className="h-5 w-5 text-primary" />
          <span className="text-xs font-semibold text-primary uppercase tracking-wider">
            Earnings
          </span>
        </div>
        <h1 className="text-3xl font-bold text-music-text mb-1">Xenco Coins</h1>
        <p className="text-sm text-music-text-muted">Track your coin balance and history</p>
        <Button onClick={() => navigate('/wallet')} className="mt-3 w-full" size="lg">
          <WalletIcon className="h-4 w-4" /> Open Wallet & Cash out
        </Button>
      </div>

      <div className="px-4 space-y-6">
        {/* Balance Cards */}
        <div className="space-y-3">
          {/* Current Balance - Large Card */}
          <Card className="bg-gradient-primary rounded-2xl p-5 shadow-primary">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Coins className="w-6 h-6 text-white" />
                <p className="text-sm text-white/80 font-medium">Current Balance</p>
              </div>
            </div>
            <p className="text-4xl font-bold text-white">{balance.toFixed(2)}</p>
            <p className="text-xs text-white/60 mt-1">Xenco Coins</p>
          </Card>

          {/* Earned and Spent */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="bg-music-card border border-border rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-2 rounded-lg bg-primary/10">
                  <TrendingUp className="w-4 h-4 text-primary" />
                </div>
              </div>
              <p className="text-2xl font-bold text-music-text">{totalEarned.toFixed(2)}</p>
              <p className="text-xs text-music-text-muted">Total Earned</p>
            </Card>

            <Card className="bg-music-card border border-border rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-2 rounded-lg bg-destructive/10">
                  <TrendingDown className="w-4 h-4 text-destructive" />
                </div>
              </div>
              <p className="text-2xl font-bold text-music-text">{totalSpent.toFixed(2)}</p>
              <p className="text-xs text-music-text-muted">Total Spent</p>
            </Card>
          </div>
        </div>

        <CreatorEarningsBreakdown />

        {/* Transaction History */}
        <div>
          <h2 className="text-xl font-bold text-music-text mb-3">Transaction History</h2>
          
          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="bg-music-card border border-border rounded-xl p-4 animate-pulse">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-music-card-hover rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-music-card-hover rounded mb-2 w-3/4"></div>
                      <div className="h-3 bg-music-card-hover rounded w-1/2"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <Card className="bg-music-card border border-border rounded-2xl p-8 text-center">
              <Coins className="w-12 h-12 text-music-text-muted mx-auto mb-3" />
              <p className="text-music-text-muted">No transactions yet</p>
            </Card>
          ) : (
            <div className="space-y-2">
              {transactions.map((transaction) => (
                <div 
                  key={transaction.id} 
                  className="bg-music-card border border-border rounded-xl p-4 hover:bg-music-card-hover transition-smooth"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className={`p-2 rounded-full ${transaction.amount > 0 ? 'bg-primary/10' : 'bg-destructive/10'}`}>
                        {getTransactionIcon(transaction.transaction_type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-music-text text-sm truncate">
                          {transaction.description || transaction.transaction_type}
                        </p>
                        <p className="text-xs text-music-text-muted">
                          {new Date(transaction.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <p className={`text-lg font-bold ml-2 ${transaction.amount > 0 ? 'text-primary' : 'text-destructive'}`}>
                      {transaction.amount > 0 ? '+' : ''}{transaction.amount.toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
