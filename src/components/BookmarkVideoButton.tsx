import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export default function BookmarkVideoButton({ videoId, className = '' }: { videoId: string; className?: string }) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || !videoId) return;
    (async () => {
      const { data } = await (supabase as any).from('video_bookmarks').select('id').eq('user_id', user.id).eq('video_id', videoId).maybeSingle();
      setSaved(!!data);
    })();
  }, [user, videoId]);

  const toggle = async (e?: any) => {
    e?.stopPropagation?.();
    if (!user) { toast.error('Sign in to save'); return; }
    if (busy) return;
    setBusy(true);
    try {
      if (saved) {
        await (supabase as any).from('video_bookmarks').delete().eq('user_id', user.id).eq('video_id', videoId);
        setSaved(false);
        toast.success('Removed from Watch Later');
      } else {
        await (supabase as any).from('video_bookmarks').insert({ user_id: user.id, video_id: videoId });
        setSaved(true);
        toast.success('Saved to Watch Later');
      }
    } finally { setBusy(false); }
  };

  return (
    <button onClick={toggle} className={`flex flex-col items-center text-white ${className}`} aria-label="Save video">
      {saved ? <BookmarkCheck className="w-6 h-6 text-primary" fill="currentColor" /> : <Bookmark className="w-6 h-6" />}
      <span className="text-[10px] mt-0.5">{saved ? 'Saved' : 'Save'}</span>
    </button>
  );
}
