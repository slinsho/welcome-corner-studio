import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Coins } from 'lucide-react';

export function useRealtimeSupportNotifications() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    // Subscribe to real-time inserts on supports table where current user is the artist
    const channel = supabase
      .channel('support-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'supports',
          filter: `to_user_id=eq.${user.id}`,
        },
        async (payload) => {
          const support = payload.new as any;
          
          // Fetch supporter's profile
          const { data: profile } = await supabase
            .from('profiles')
            .select('username, artist_name')
            .eq('id', support.from_user_id)
            .maybeSingle();

          const supporterName = profile?.artist_name || profile?.username || 'A fan';
          const amount = Number(support.amount).toFixed(2);

          // Show toast notification
          toast.success(
            `${supporterName} just supported you with ${amount} Xenco Coins! 🎉`,
            {
              duration: 6000,
              icon: <Coins className="w-5 h-5 text-primary" />,
              description: support.message ? `"${support.message}"` : undefined,
            }
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);
}
