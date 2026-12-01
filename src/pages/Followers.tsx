import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import defaultAvatar from '@/assets/default-avatar.png';

interface UserType {
  id: string;
  artist_name?: string;
  full_name?: string;
  avatar_url?: string;
}

const Followers = () => {
  const { userId, type } = useParams<{ userId: string; type: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [profileName, setProfileName] = useState('');

  const targetId = userId || user?.id;
  const isFollowers = type === 'followers';

  useEffect(() => {
    if (!targetId) return;
    loadData();
  }, [targetId, type]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Get profile name
      const { data: profile } = await supabase.from('profiles').select('artist_name, full_name').eq('id', targetId!).single();
      setProfileName(profile?.artist_name || profile?.full_name || 'User');

      if (isFollowers) {
        const { data } = await supabase
          .from('follows')
          .select('follower:profiles!follower_id(id, artist_name, full_name, avatar_url)')
          .eq('following_id', targetId!);
        setUsers(data?.map((f: any) => f.follower).filter(Boolean) || []);
      } else {
        const { data } = await supabase
          .from('follows')
          .select('following:profiles!following_id(id, artist_name, full_name, avatar_url)')
          .eq('follower_id', targetId!);
        setUsers(data?.map((f: any) => f.following).filter(Boolean) || []);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background pb-40">
      <Navigation />
      <div className="max-w-2xl mx-auto px-4 pt-4">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-lg font-bold text-foreground">{isFollowers ? 'Followers' : 'Following'}</h1>
            <p className="text-xs text-muted-foreground">{profileName} · {users.length} {isFollowers ? 'followers' : 'following'}</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2 animate-pulse">
                <div className="w-16 h-16 bg-muted rounded-full" />
                <div className="h-3 bg-muted rounded w-14" />
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-sm">No {isFollowers ? 'followers' : 'following'} yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-4">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex flex-col items-center gap-2 cursor-pointer touch-feedback hover:bg-muted/40 rounded-xl p-3 transition-smooth"
                onClick={() => navigate(`/profile/${u.id}`)}
              >
                <Avatar className="h-16 w-16 border-2 border-border">
                  <AvatarImage src={u.avatar_url || defaultAvatar} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">
                    {u.artist_name?.[0] || u.full_name?.[0] || 'U'}
                  </AvatarFallback>
                </Avatar>
                <span className="text-xs font-medium text-foreground text-center truncate w-full">
                  {u.artist_name || u.full_name || 'User'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default Followers;
