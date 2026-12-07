import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Camera, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StoryViewer from './StoryViewer';

interface StoryGroup {
  user_id: string;
  username: string;
  avatar_url: string;
  stories: {
    id: string;
    media_url: string;
    media_type: string;
    caption: string | null;
    created_at: string;
  }[];
}

const StoriesStrip = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [storyGroups, setStoryGroups] = useState<StoryGroup[]>([]);
  const [viewingGroup, setViewingGroup] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStories();
  }, []);

  const loadStories = async () => {
    try {
      const { data: stories } = await supabase
        .from('stories')
        .select('id, user_id, media_url, media_type, caption, created_at')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });

      if (!stories || stories.length === 0) { setLoading(false); return; }

      const userIds = [...new Set(stories.map(s => s.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, artist_name, username, avatar_url')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      const groups: StoryGroup[] = [];
      const seen = new Set<string>();
      for (const story of stories) {
        if (!seen.has(story.user_id)) {
          seen.add(story.user_id);
          const profile = profileMap.get(story.user_id);
          groups.push({
            user_id: story.user_id,
            username: profile?.artist_name || profile?.username || 'User',
            avatar_url: profile?.avatar_url || '/placeholder.svg',
            stories: stories.filter(s => s.user_id === story.user_id),
          });
        }
      }
      setStoryGroups(groups);
    } catch (error) {
      console.error('Error loading stories:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return null;

  return (
    <>
      <section aria-labelledby="stories-heading" className="px-4 pt-1 pb-0">
        <div className="mb-1.5 flex items-center justify-between">
          <h2 id="stories-heading" className="text-base font-bold text-foreground">Stories</h2>
          {storyGroups.length > 0 && <span className="text-xs text-muted-foreground">From the community</span>}
        </div>
        <div className="flex min-h-20 gap-3 overflow-x-auto scrollbar-hide">
          {/* Add story button */}
          {user && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate('/creator')}
              className="h-auto w-16 shrink-0 flex-col gap-1 p-0 hover:bg-transparent"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-primary/60 bg-secondary">
                <Plus className="h-6 w-6 text-primary" />
              </div>
              <span className="w-16 truncate text-center text-[10px] font-medium text-muted-foreground">Your story</span>
            </Button>
          )}

          {/* Story groups */}
          {storyGroups.map((group, i) => (
            <Button
              key={group.user_id}
              type="button"
              variant="ghost"
              onClick={() => setViewingGroup(i)}
              className="h-auto w-16 shrink-0 flex-col gap-1 p-0 hover:bg-transparent"
            >
              <div className="h-16 w-16 rounded-full bg-primary p-[2px]">
                <img
                  src={group.avatar_url}
                  alt={group.username}
                  className="h-full w-full rounded-full border-2 border-background object-cover"
                />
              </div>
              <span className="w-16 truncate text-center text-[10px] font-medium text-muted-foreground">{group.username}</span>
            </Button>
          ))}

          {storyGroups.length === 0 && (
            <div className="flex min-w-0 flex-1 items-center gap-2 pl-1 text-sm text-muted-foreground">
              <Camera className="h-4 w-4 shrink-0" />
              <span>No new stories</span>
            </div>
          )}
        </div>
      </section>

      {viewingGroup !== null && (
        <StoryViewer
          groups={storyGroups}
          initialGroupIndex={viewingGroup}
          onClose={() => setViewingGroup(null)}
        />
      )}
    </>
  );
};

export default StoriesStrip;
