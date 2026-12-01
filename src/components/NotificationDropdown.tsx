import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Bell, Heart, UserPlus, Music, Coins, MessageCircleHeart } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import defaultAvatar from '@/assets/default-avatar.png';

interface Notification {
  id: string;
  type: string;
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

const NotificationDropdown: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      loadNotifications();
      
      // Set up real-time subscription for ALL notification types
      const channel = supabase
        .channel('notifications-realtime')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`
          },
          (payload) => {
            console.log('New notification received:', payload);
            loadNotifications();
          }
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
      const { data: notificationsData, error } = await supabase
        .from('notifications')
        .select('id, type, message, is_read, created_at, from_user_id, song_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      // Fetch related profiles and songs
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
            profiles,
            songs
          };
        })
      );

      setNotifications(notificationsWithDetails);
      setUnreadCount(notificationsWithDetails.filter(n => !n.is_read).length);
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    await markAsRead(notification.id);
    
    if (notification.type === 'follow' && notification.from_user_id) {
      navigate(`/profile/${notification.from_user_id}`);
      setIsOpen(false);
    } else if ((notification.type === 'like' || notification.type === 'support') && notification.song_id) {
      navigate(`/song/${notification.song_id}`);
      setIsOpen(false);
    } else if (notification.type === 'thank_you' && notification.from_user_id) {
      navigate(`/profile/${notification.from_user_id}`);
      setIsOpen(false);
    } else {
      setIsOpen(false);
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
        return <UserPlus className="h-4 w-4 text-primary" />;
      case 'like':
        return <Heart className="h-4 w-4 text-red-500" />;
      case 'playlist_add':
        return <Music className="h-4 w-4 text-green-500" />;
      case 'support':
        return <Coins className="h-4 w-4 text-yellow-500" />;
      case 'thank_you':
        return <MessageCircleHeart className="h-4 w-4 text-pink-500" />;
      default:
        return <Bell className="h-4 w-4 text-music-text-muted" />;
    }
  };

  if (!user) return null;

  const handleViewAll = () => {
    navigate('/notifications');
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative text-music-text-muted hover:text-primary transition-smooth">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-gradient-to-br from-red-500 to-pink-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold shadow-lg animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-80 p-0 bg-music-card/95 backdrop-blur-lg border-border/50 rounded-2xl shadow-xl" align="end">
        <div className="p-4 border-b border-border/50 flex items-center justify-between">
          <h3 className="font-bold text-music-text">Notifications</h3>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={markAllAsRead}
              className="text-primary hover:text-primary text-xs"
            >
              Mark all read
            </Button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="h-12 w-12 text-music-text-muted mx-auto mb-3 opacity-50" />
              <p className="text-sm text-music-text-muted">No notifications yet</p>
            </div>
          ) : (
            <>
              {notifications.slice(0, 5).map((notification) => (
                <div 
                  key={notification.id}
                  className={`p-4 border-b border-border/30 hover:bg-music-card-hover cursor-pointer transition-smooth active:scale-[0.98] ${
                    !notification.is_read ? 'bg-primary/5' : ''
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex space-x-3">
                    <Avatar className="h-10 w-10 flex-shrink-0 border-2 border-border">
                      <AvatarImage src={notification.profiles?.avatar_url || defaultAvatar} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {notification.profiles?.artist_name?.[0] || 
                         notification.profiles?.full_name?.[0] || 'U'}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start space-x-2">
                        {getNotificationIcon(notification.type)}
                        <div className="flex-1">
                          <p className="text-sm text-music-text leading-relaxed line-clamp-2">
                            {notification.message}
                          </p>
                          <p className="text-xs text-music-text-muted mt-1">
                            {new Date(notification.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        {!notification.is_read && (
                          <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-1 animate-pulse" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {notifications.length > 5 && (
                <div className="p-3 text-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleViewAll}
                    className="text-primary hover:text-primary w-full rounded-xl"
                  >
                    View all {notifications.length} notifications
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationDropdown;