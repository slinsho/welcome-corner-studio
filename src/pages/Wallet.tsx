import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowLeft, Coins, ArrowUpRight, ArrowDownRight, Music, Trophy, Heart, Gift,
  Banknote, Smartphone, CreditCard, Loader2,
} from 'lucide-react';
import { COIN_USD_VALUE, MIN_PAYOUT_COINS, coinsToUsd } from '@/lib/coinService';

interface Balance {
  balance: number;
  total_earned: number;
  total_spent: number;
}

interface Tx {
  id: string;
  amount: number;
  transaction_type: string;
  description: string | null;
  created_at: string;
}

interface PayoutRow {
  id: string;
  amount: number;
  method: string;
  status: string;
  created_at: string;
}

const MIN_PAYOUT = MIN_PAYOUT_COINS; // ~15,385 coins ≈ $20

const breakdownIcon = (key: string) => {
  if (key.includes('listen') || key.includes('stream')) return Music;
  if (key.includes('battle')) return Trophy;
  if (key.includes('support') || key.includes('tip') || key.includes('gift')) return Heart;
  if (key.includes('daily')) return Gift;
  return Coins;
};

export default function Wallet() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [balance, setBalance] = useState<Balance>({ balance: 0, total_earned: 0, total_spent: 0 });
  const [txs, setTxs] = useState<Tx[]>([]);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Cash-out dialog state
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'orange_money' | 'mtn_momo' | 'bank_transfer'>('orange_money');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    load();
  }, [user]);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const [b, t, p] = await Promise.all([
      supabase.from('coin_balances').select('balance, total_earned, total_spent').eq('user_id', user.id).maybeSingle(),
      supabase.from('coin_transactions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
      supabase.from('payout_requests' as any).select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
    ]);
    if (b.data) setBalance({ balance: Number(b.data.balance), total_earned: Number(b.data.total_earned), total_spent: Number(b.data.total_spent) });
    setTxs(t.data || []);
    setPayouts((p.data as any) || []);
    setLoading(false);
  };

  // Earnings breakdown by transaction_type
  const breakdown = txs.reduce<Record<string, number>>((acc, t) => {
    if (t.amount > 0) acc[t.transaction_type] = (acc[t.transaction_type] || 0) + t.amount;
    return acc;
  }, {});

  const submitPayout = async () => {
    const amt = Number(amount);
    if (!amt || amt < MIN_PAYOUT) {
      toast({ title: `Minimum ${MIN_PAYOUT} coins`, variant: 'destructive' });
      return;
    }
    if (amt > balance.balance) {
      toast({ title: 'Insufficient balance', variant: 'destructive' });
      return;
    }
    if (accountName.trim().length < 2 || accountNumber.trim().length < 4) {
      toast({ title: 'Enter account details', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.rpc('request_payout' as any, {
        p_amount: amt,
        p_method: method,
        p_account_name: accountName.trim(),
        p_account_number: accountNumber.trim(),
      });
      if (error) throw error;
      toast({ title: 'Cash-out requested', description: 'We\'ll process it within 1-3 business days.' });
      setOpen(false);
      setAmount(''); setAccountName(''); setAccountNumber('');
      load();
    } catch (e: any) {
      toast({ title: 'Request failed', description: e.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-40 text-foreground">
      {/* Header */}
      <div className="px-4 pt-5 pb-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-card border border-border/30 flex items-center justify-center">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-lg font-bold">Wallet</h1>
      </div>

      {/* Balance hero */}
      <div className="mx-4 rounded-3xl p-6 bg-gradient-to-br from-primary via-primary/80 to-primary/60 text-primary-foreground shadow-[0_20px_60px_-20px_hsl(var(--primary)/0.6)]">
        <div className="flex items-center gap-2 opacity-90 text-xs uppercase tracking-[0.2em]">
          <Coins className="h-4 w-4" /> Available balance
        </div>
        <p className="text-5xl font-bold mt-2 mb-1">{balance.balance.toFixed(2)}</p>
        <p className="text-sm opacity-80">Xenco Coins · ≈ ${coinsToUsd(balance.balance).toFixed(2)} USD</p>
        <p className="text-[10px] opacity-60 mt-0.5">1 coin = ${COIN_USD_VALUE} USD</p>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              size="lg"
              className="mt-5 w-full bg-foreground text-background hover:bg-foreground/90 font-bold"
              disabled={balance.balance < MIN_PAYOUT}
            >
              <ArrowUpRight className="h-5 w-5" />
              {balance.balance < MIN_PAYOUT ? `Cash out — need ${MIN_PAYOUT.toLocaleString()}+ coins ($20)` : 'Cash out'}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Request cash-out</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Amount (coins)</Label>
                <Input
                  type="number" inputMode="decimal" min={MIN_PAYOUT} max={balance.balance}
                  value={amount} onChange={(e) => setAmount(e.target.value)}
                  placeholder={`Min ${MIN_PAYOUT.toLocaleString()} (~$20)`}
                />
                {amount && Number(amount) > 0 && (
                  <p className="text-xs text-muted-foreground mt-1">
                    ≈ ${coinsToUsd(Number(amount)).toFixed(2)} USD
                  </p>
                )}
              </div>
              <div>
                <Label className="mb-2 block">Method</Label>
                <RadioGroup value={method} onValueChange={(v) => setMethod(v as any)} className="grid gap-2">
                  {[
                    { v: 'orange_money', label: 'Orange Money', icon: Smartphone },
                    { v: 'mtn_momo', label: 'MTN MoMo', icon: Smartphone },
                    { v: 'bank_transfer', label: 'Bank Transfer', icon: CreditCard },
                  ].map(({ v, label, icon: Icon }) => (
                    <label key={v} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${method === v ? 'border-primary bg-primary/5' : 'border-border'}`}>
                      <RadioGroupItem value={v} />
                      <Icon className="h-4 w-4" />
                      <span className="text-sm font-medium">{label}</span>
                    </label>
                  ))}
                </RadioGroup>
              </div>
              <div>
                <Label>Account name</Label>
                <Input value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="Full name on account" />
              </div>
              <div>
                <Label>{method === 'bank_transfer' ? 'Account number' : 'Phone number'}</Label>
                <Input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder={method === 'bank_transfer' ? 'Account number' : '+231 ...'} />
              </div>
              <p className="text-xs text-muted-foreground">
                Processed manually within 1-3 business days. Coins are held when you submit.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={submitPayout} disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Submit request'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Lifetime stats */}
      <div className="grid grid-cols-2 gap-3 px-4 mt-4">
        <Card className="p-4 bg-card border-border/20">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><ArrowDownRight className="h-3.5 w-3.5 text-green-500" />Earned</div>
          <p className="text-xl font-bold mt-1">{balance.total_earned.toFixed(2)}</p>
        </Card>
        <Card className="p-4 bg-card border-border/20">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><ArrowUpRight className="h-3.5 w-3.5 text-destructive" />Spent</div>
          <p className="text-xl font-bold mt-1">{balance.total_spent.toFixed(2)}</p>
        </Card>
      </div>

      {/* Earnings breakdown */}
      {Object.keys(breakdown).length > 0 && (
        <div className="px-4 mt-6">
          <h2 className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">Earnings breakdown</h2>
          <Card className="divide-y divide-border/10 bg-card border-border/20">
            {Object.entries(breakdown)
              .sort(([, a], [, b]) => b - a)
              .slice(0, 6)
              .map(([type, sum]) => {
                const Icon = breakdownIcon(type);
                return (
                  <div key={type} className="flex items-center gap-3 p-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <p className="text-sm flex-1 capitalize">{type.replace(/_/g, ' ')}</p>
                    <p className="text-sm font-bold">+{sum.toFixed(2)}</p>
                  </div>
                );
              })}
          </Card>
        </div>
      )}

      {/* Payout history */}
      <div className="px-4 mt-6">
        <h2 className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">Cash-out requests</h2>
        {payouts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No cash-outs yet.</p>
        ) : (
          <Card className="divide-y divide-border/10 bg-card border-border/20">
            {payouts.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3">
                <div>
                  <p className="text-sm font-semibold">{p.amount.toFixed(2)} coins · {p.method.replace('_', ' ')}</p>
                  <p className="text-[11px] text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</p>
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full ${
                  p.status === 'paid' ? 'bg-green-500/15 text-green-500' :
                  p.status === 'approved' ? 'bg-blue-500/15 text-blue-500' :
                  p.status === 'rejected' ? 'bg-destructive/15 text-destructive' :
                  'bg-muted text-muted-foreground'
                }`}>{p.status}</span>
              </div>
            ))}
          </Card>
        )}
      </div>

      {/* Recent transactions */}
      <div className="px-4 mt-6">
        <h2 className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">Recent activity</h2>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : txs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <Card className="divide-y divide-border/10 bg-card border-border/20">
            {txs.slice(0, 20).map((t) => (
              <div key={t.id} className="flex items-center justify-between p-3">
                <div className="min-w-0">
                  <p className="text-sm truncate">{t.description || t.transaction_type.replace(/_/g, ' ')}</p>
                  <p className="text-[11px] text-muted-foreground">{new Date(t.created_at).toLocaleDateString()}</p>
                </div>
                <p className={`text-sm font-bold ${t.amount > 0 ? 'text-green-500' : 'text-destructive'}`}>
                  {t.amount > 0 ? '+' : ''}{t.amount.toFixed(2)}
                </p>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
