import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Bell, Heart, UserPlus, Music, ChevronLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import MobileBottomNav from '@/components/MobileBottomNav';
import defaultAvatar from '@/assets/default-avatar.png';

interface Notification {
  id: string;
  type: 'follow' | 'like' | 'playlist_add';
  message: string;
  is_read: boolean;
  created_at: string;
  from_user_id?: string;
  song_id?: string;
  profiles?: {
    id: string;
    artist_name?: string;
    full_name?: string;
    avatar_url?: string;
  };
  songs?: {
    id: string;
    title: string;
  };
}

const Notifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      loadNotifications();
      
      const channel = supabase
        .channel('notifications')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`
          },
          () => loadNotifications()
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const loadNotifications = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data: notificationsData, error } = await supabase
        .from('notifications')
        .select('id, type, message, is_read, created_at, from_user_id, song_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const notificationsWithDetails = await Promise.all(
        (notificationsData || []).map(async (n) => {
          let profiles = null;
          let songs = null;

          if (n.from_user_id) {
            const { data: profileData } = await supabase
              .from('profiles')
              .select('id, artist_name, full_name, avatar_url')
              .eq('id', n.from_user_id)
              .single();
            profiles = profileData;
          }

          if (n.song_id) {
            const { data: songData } = await supabase
              .from('songs')
              .select('id, title')
              .eq('id', n.song_id)
              .single();
            songs = songData;
          }

          return {
            ...n,
            type: n.type as 'follow' | 'like' | 'playlist_add',
            profiles,
            songs
          };
        })
      );

      setNotifications(notificationsWithDetails);
      setUnreadCount(notificationsWithDetails.filter(n => !n.is_read).length);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    await markAsRead(notification.id);
    
    if (notification.type === 'follow' && notification.from_user_id) {
      navigate(`/profile/${notification.from_user_id}`);
    } else if (notification.type === 'like' && notification.song_id) {
      navigate(`/song/${notification.song_id}`);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    if (!user) return;

    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);

      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'follow':
        return <div className="bg-gradient-primary p-2 rounded-full"><UserPlus className="h-4 w-4 text-white" /></div>;
      case 'like':
        return <div className="bg-gradient-to-br from-red-500 to-pink-500 p-2 rounded-full"><Heart className="h-4 w-4 text-white" /></div>;
      case 'playlist_add':
        return <div className="bg-gradient-to-br from-green-500 to-emerald-500 p-2 rounded-full"><Music className="h-4 w-4 text-white" /></div>;
      default:
        return <div className="bg-music-card p-2 rounded-full"><Bell className="h-4 w-4 text-music-text-muted" /></div>;
    }
  };

  const formatNotificationMessage = (notification: Notification) => {
    const fromUserName = notification.profiles?.artist_name || 
                        notification.profiles?.full_name || 
                        'Someone';
    
    if (notification.type === 'like' && notification.songs) {
      return `${fromUserName} liked your song "${notification.songs.title}"`;
    }
    
    return `${fromUserName} ${notification.message}`;
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-music-bg flex items-center justify-center">
        <div className="text-center">
          <Bell className="h-16 w-16 text-music-text-muted mx-auto mb-4" />
          <p className="text-music-text-muted">Sign in to view notifications</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-music-bg pb-40">
      {/* Header */}
      <div className="sticky top-0 glass-heavy border-b border-border/20 z-10 pt-safe">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="h-10 w-10 rounded-full glass-card touch-feedback"
            >
              <ChevronLeft className="h-5 w-5 text-music-text" />
            </Button>
            <div>
              <h1 className="text-xl font-bold text-music-text tracking-tight">Notifications</h1>
              {unreadCount > 0 && (
                <p className="text-xs text-primary">{unreadCount} unread</p>
              )}
            </div>
          </div>
          
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              className="text-primary hover:text-primary text-xs rounded-full"
            >
              Mark all read
            </Button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <div className="px-4 pt-2">
        {loading ? (
          <div className="space-y-3">
            {[...Array(6)].map((_, index) => (
              <div key={index} className="bg-music-card/30 rounded-2xl p-4 animate-pulse">
                <div className="flex gap-3">
                  <div className="w-12 h-12 rounded-full bg-music-card-hover" />
                  <div className="flex-1">
                    <div className="h-4 bg-music-card-hover rounded-lg mb-2 w-3/4" />
                    <div className="h-3 bg-music-card-hover rounded-lg w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-20">
            <div className="bg-music-card/30 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
              <Bell className="h-10 w-10 text-music-text-muted" />
            </div>
            <h3 className="text-lg font-bold text-music-text mb-2">No notifications yet</h3>
            <p className="text-sm text-music-text-muted">We'll notify you when something happens</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`glass-card border border-border/20 rounded-2xl p-4 cursor-pointer touch-feedback ${
                    !notification.is_read ? 'bg-primary/5 border-primary/20' : ''
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="flex gap-3">
                  <div className="relative flex-shrink-0">
                    <Avatar className="h-12 w-12 border-2 border-border">
                      <AvatarImage src={notification.profiles?.avatar_url || defaultAvatar} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {notification.profiles?.artist_name?.[0] || 
                         notification.profiles?.full_name?.[0] || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-1 -right-1">
                      {getNotificationIcon(notification.type)}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-music-text leading-relaxed mb-1">
                      {formatNotificationMessage(notification)}
                    </p>
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-music-text-muted">
                        {formatTimeAgo(notification.created_at)}
                      </p>
                      {!notification.is_read && (
                        <div className="w-2 h-2 bg-primary rounded-full" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <MobileBottomNav />
    </div>
  );
};

export default Notifications;