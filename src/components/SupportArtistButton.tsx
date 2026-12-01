import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Coins, TrendingUp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { deductCoins, getCoinBalance } from '@/lib/coinService';

interface SupportArtistButtonProps {
  artistId: string;
  artistName: string;
  songId?: string;
  albumId?: string;
  playlistId?: string;
}

export default function SupportArtistButton({
  artistId,
  artistName,
  songId,
  albumId,
  playlistId,
}: SupportArtistButtonProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSupport = async () => {
    if (!user) {
      toast.error('Please log in to support artists');
      setOpen(false);
      return;
    }

    const coinAmount = parseFloat(amount);
    if (isNaN(coinAmount) || coinAmount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setLoading(true);

    try {
      // Check balance
      const balance = await getCoinBalance(user.id);
      if (balance < coinAmount) {
        toast.error('Insufficient Xenco Coins');
        setLoading(false);
        return;
      }

      // Deduct from supporter
      await deductCoins(user.id, coinAmount, 'support_sent', {
        related_user_id: artistId,
        related_song_id: songId,
        related_album_id: albumId,
        related_playlist_id: playlistId,
        description: `Supported ${artistName} with ${coinAmount} coins`,
      });

      // Add coins to artist using the secure database function
      // This bypasses RLS to credit the artist's account
      const { error: addCoinError } = await supabase.rpc('add_coins_to_user', {
        target_user_id: artistId,
        coin_amount: coinAmount,
        transaction_type_param: 'support_received',
        related_user_id_param: user.id,
        related_song_id_param: songId || null,
        related_album_id_param: albumId || null,
        related_playlist_id_param: playlistId || null,
        description_param: message 
          ? `Received ${coinAmount} coins from supporter: "${message}"`
          : `Received ${coinAmount} coins from supporter`,
      });

      if (addCoinError) throw addCoinError;

      // Create support record
      await supabase.from('supports').insert({
        from_user_id: user.id,
        to_user_id: artistId,
        amount: coinAmount,
        song_id: songId,
        album_id: albumId,
        playlist_id: playlistId,
        message,
      });

      // Create notification for the artist
      await supabase.from('notifications').insert({
        user_id: artistId,
        from_user_id: user.id,
        type: 'support',
        message: message 
          ? `Someone supported you with ${coinAmount} Xenco Coins: "${message}"`
          : `Someone supported you with ${coinAmount} Xenco Coins!`,
        song_id: songId,
      });

      toast.success(`Successfully supported ${artistName}!`);
      setOpen(false);
      setAmount('');
      setMessage('');
    } catch (error) {
      console.error('Error supporting artist:', error);
      toast.error('Failed to send support');
    } finally {
      setLoading(false);
    }
  };

  // Don't show if viewing own content
  if (user?.id === artistId) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="default" 
          disabled={!user}
          className="w-full gap-2 bg-gradient-primary hover:opacity-90 shadow-primary h-12 text-base font-semibold disabled:opacity-50"
          onClick={() => {
            if (!user) {
              toast.info('Please log in to support artists');
            }
          }}
        >
          <TrendingUp className="w-5 h-5" />
          Support Artist with Xenco Coins
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card">
        <DialogHeader>
          <DialogTitle>Support {artistName}</DialogTitle>
          <DialogDescription>
            Show your appreciation by sending Xenco Coins to this artist
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Quick tip</label>
            <div className="grid grid-cols-4 gap-2 mb-3">
              {['5', '10', '25', '50'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className={`h-11 rounded-xl text-sm font-bold border transition-all active:scale-95 ${
                    amount === preset
                      ? 'bg-primary text-primary-foreground border-primary shadow-primary'
                      : 'bg-card text-foreground border-border/40 hover:border-primary/50'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <label className="text-xs text-muted-foreground mb-1.5 block">Custom amount</label>
            <div className="relative">
              <Coins className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="pl-10"
              />
            </div>
          </div>


          <div>
            <label className="text-sm font-medium mb-2 block">Message (Optional)</label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Leave a nice message for the artist..."
              rows={3}
            />
            <p className="text-xs text-muted-foreground mt-1">
              The artist will see your message in their transaction history
            </p>
          </div>

          <Button
            onClick={handleSupport}
            disabled={loading || !amount}
            className="w-full"
          >
            {loading ? 'Processing...' : `Send ${amount || '0'} Coins`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
