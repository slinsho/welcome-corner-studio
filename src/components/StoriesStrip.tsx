import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Plus } from 'lucide-react';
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

  if (loading || storyGroups.length === 0) return null;

  return (
    <>
      <div className="px-4 py-3">
        <div className="flex gap-3 overflow-x-auto scrollbar-hide">
          {/* Add story button */}
          {user && (
            <button
              onClick={() => navigate('/creator')}
              className="flex flex-col items-center gap-1 flex-shrink-0"
            >
              <div className="w-16 h-16 rounded-full bg-secondary border-2 border-dashed border-primary/40 flex items-center justify-center">
                <Plus className="w-6 h-6 text-primary" />
              </div>
              <span className="text-[10px] text-muted-foreground font-medium w-16 text-center truncate">
                Your Story
              </span>
            </button>
          )}

          {/* Story groups */}
          {storyGroups.map((group, i) => (
            <button
              key={group.user_id}
              onClick={() => setViewingGroup(i)}
              className="flex flex-col items-center gap-1 flex-shrink-0"
            >
              <div className="w-16 h-16 rounded-full p-[2px] bg-gradient-to-tr from-primary via-accent to-primary">
                <img
                  src={group.avatar_url}
                  alt={group.username}
                  className="w-full h-full rounded-full object-cover border-2 border-background"
                />
              </div>
              <span className="text-[10px] text-muted-foreground font-medium w-16 text-center truncate">
                {group.username}
              </span>
            </button>
          ))}
        </div>
      </div>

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
