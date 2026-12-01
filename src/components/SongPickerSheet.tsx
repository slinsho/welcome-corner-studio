import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Search, X, Music2, Check } from 'lucide-react';

export interface PickerSong {
  id: string;
  title: string;
  artist: string | null;
  cover_url: string | null;
  audio_url: string | null;
}

interface SongPickerSheetProps {
  open: boolean;
  onClose: () => void;
  onSelect: (song: PickerSong) => void;
}

/**
 * Full-page song picker used to attach a song to a Reel.
 * Loads all songs (excluding album tracks) with a live search bar.
 */
const SongPickerSheet = ({ open, onClose, onSelect }: SongPickerSheetProps) => {
  const [songs, setSongs] = useState<PickerSong[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    supabase
      .from('songs')
      .select('id, title, artist, cover_url, audio_url')
      .is('album_id', null)
      .order('play_count', { ascending: false })
      .limit(500)
      .then(({ data }) => {
        setSongs((data as any) || []);
        setLoading(false);
      });
  }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return songs;
    return songs.filter(
      (s) =>
        s.title?.toLowerCase().includes(q) ||
        (s.artist || '').toLowerCase().includes(q),
    );
  }, [songs, search]);

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="bottom"
        className="h-[100dvh] max-h-[100dvh] p-0 flex flex-col bg-background border-0 rounded-none"
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border/30 safe-area-top">
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-card border border-border/30 flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
          <h2 className="text-base font-bold flex-1">Add a song</h2>
        </div>

        <div className="px-4 py-3 border-b border-border/20">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              autoFocus
              placeholder="Search songs or artists"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 rounded-full"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-2">
          {loading ? (
            <p className="text-center text-sm text-muted-foreground py-10">Loading songs…</p>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Music2 className="h-10 w-10 mx-auto opacity-30 mb-2" />
              <p className="text-sm">No songs found</p>
            </div>
          ) : (
            filtered.map((s) => (
              <button
                key={s.id}
                onClick={() => { onSelect(s); onClose(); }}
                className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-card/60 active:scale-[0.99] transition text-left"
              >
                <img
                  src={s.cover_url || '/placeholder.svg'}
                  alt={s.title}
                  className="w-12 h-12 rounded-lg object-cover"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{s.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{s.artist}</p>
                </div>
                <Check className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100" />
              </button>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default SongPickerSheet;
