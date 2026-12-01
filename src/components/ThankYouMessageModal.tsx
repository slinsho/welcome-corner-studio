import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Heart, Send, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

interface ThankYouMessageModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supporterId: string;
  supporterName: string;
  supportAmount: number;
  supportId: string;
  onSent?: () => void;
}

export default function ThankYouMessageModal({
  open,
  onOpenChange,
  supporterId,
  supporterName,
  supportAmount,
  supportId,
  onSent,
}: ThankYouMessageModalProps) {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!message.trim() || !user) {
      toast.error('Please enter a message');
      return;
    }

    setSending(true);

    try {
      // Get artist name for the notification message
      const { data: artistProfile } = await supabase
        .from('profiles')
        .select('artist_name, username')
        .eq('id', user.id)
        .maybeSingle();

      const artistName = artistProfile?.artist_name || artistProfile?.username || 'An artist';

      // Create notification for the supporter
      const { error } = await supabase.from('notifications').insert({
        user_id: supporterId,
        from_user_id: user.id,
        type: 'thank_you',
        message: `${artistName} sent you a thank you message: "${message}"`,
      });

      if (error) {
        console.error('Notification insert error:', error);
        throw error;
      }

      toast.success('Thank you message sent!');
      setMessage('');
      onOpenChange(false);
      onSent?.();
    } catch (error) {
      console.error('Error sending thank you message:', error);
      toast.error('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-music-card border-border max-w-sm mx-4 rounded-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Heart className="w-5 h-5 text-primary fill-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg text-music-text">Send Thank You</DialogTitle>
              <DialogDescription className="text-xs">
                To {supporterName} for {supportAmount.toFixed(2)} coins
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="p-3 bg-primary/5 rounded-xl border border-primary/10">
            <p className="text-xs text-music-text-muted flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-primary" />
              Your personalized thank you message will be sent as a notification
            </p>
          </div>

          <div>
            <label className="text-sm font-medium text-music-text mb-2 block">
              Your Message
            </label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Thank you so much ${supporterName} for your amazing support! Your encouragement means the world to me...`}
              rows={4}
              className="bg-music-card-hover border-border resize-none"
              maxLength={500}
            />
            <p className="text-xs text-music-text-muted mt-1 text-right">
              {message.length}/500
            </p>
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-xl"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={sending || !message.trim()}
            className="flex-1 bg-gradient-primary rounded-xl gap-2"
          >
            <Send className="w-4 h-4" />
            {sending ? 'Sending...' : 'Send'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
