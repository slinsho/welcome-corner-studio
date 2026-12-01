import { useState, useEffect, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface Story {
  id: string;
  media_url: string;
  media_type: string;
  caption: string | null;
  created_at: string;
}

interface StoryGroup {
  user_id: string;
  username: string;
  avatar_url: string;
  stories: Story[];
}

interface StoryViewerProps {
  groups: StoryGroup[];
  initialGroupIndex: number;
  onClose: () => void;
}

const StoryViewer = ({ groups, initialGroupIndex, onClose }: StoryViewerProps) => {
  const [groupIndex, setGroupIndex] = useState(initialGroupIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];
  const duration = story?.media_type === 'video' ? 15000 : 5000;

  const goNext = useCallback(() => {
    if (storyIndex < group.stories.length - 1) {
      setStoryIndex(s => s + 1);
      setProgress(0);
    } else if (groupIndex < groups.length - 1) {
      setGroupIndex(g => g + 1);
      setStoryIndex(0);
      setProgress(0);
    } else {
      onClose();
    }
  }, [storyIndex, groupIndex, group, groups.length, onClose]);

  const goPrev = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex(s => s - 1);
      setProgress(0);
    } else if (groupIndex > 0) {
      setGroupIndex(g => g - 1);
      setStoryIndex(0);
      setProgress(0);
    }
  }, [storyIndex, groupIndex]);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(p => {
        if (p >= 100) { goNext(); return 0; }
        return p + (100 / (duration / 50));
      });
    }, 50);
    return () => clearInterval(interval);
  }, [duration, goNext]);

  if (!story) return null;

  const timeAgo = (date: string) => {
    const mins = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
    if (mins < 60) return `${mins}m ago`;
    return `${Math.floor(mins / 60)}h ago`;
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center" onClick={e => e.stopPropagation()}>
      {/* Progress bars */}
      <div className="absolute top-2 left-3 right-3 flex gap-1 z-10">
        {group.stories.map((_, i) => (
          <div key={i} className="flex-1 h-[3px] bg-white/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-none"
              style={{ width: `${i < storyIndex ? 100 : i === storyIndex ? progress : 0}%` }}
            />
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="absolute top-5 left-3 right-3 flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <img src={group.avatar_url} className="w-8 h-8 rounded-full object-cover border border-white/30" alt="" />
          <div>
            <p className="text-white text-sm font-semibold">{group.username}</p>
            <p className="text-white/60 text-[10px]">{timeAgo(story.created_at)}</p>
          </div>
        </div>
        <button onClick={onClose} className="text-white p-1">
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Tap zones */}
      <div className="absolute inset-0 flex z-[5]">
        <div className="w-1/3" onClick={goPrev} />
        <div className="w-1/3" />
        <div className="w-1/3" onClick={goNext} />
      </div>

      {/* Media */}
      {story.media_type === 'video' ? (
        <video src={story.media_url} className="w-full h-full object-contain" autoPlay muted playsInline />
      ) : (
        <img src={story.media_url} className="w-full h-full object-contain" alt="" />
      )}

      {/* Caption */}
      {story.caption && (
        <div className="absolute bottom-12 left-4 right-4 z-10">
          <p className="text-white text-sm bg-black/50 backdrop-blur-sm rounded-xl px-4 py-2">
            {story.caption}
          </p>
        </div>
      )}

      {/* Nav arrows (desktop) */}
      {groupIndex > 0 && (
        <button onClick={goPrev} className="absolute left-2 top-1/2 -translate-y-1/2 hidden lg:flex w-10 h-10 items-center justify-center bg-white/10 backdrop-blur rounded-full z-10">
          <ChevronLeft className="w-5 h-5 text-white" />
        </button>
      )}
      {groupIndex < groups.length - 1 && (
        <button onClick={goNext} className="absolute right-2 top-1/2 -translate-y-1/2 hidden lg:flex w-10 h-10 items-center justify-center bg-white/10 backdrop-blur rounded-full z-10">
          <ChevronRight className="w-5 h-5 text-white" />
        </button>
      )}
    </div>
  );
};

export default StoryViewer;
