import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, Trash2, Play, Music } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useListenHistory } from '@/hooks/useListenHistory';
import { useAudio } from '@/contexts/AudioContext';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';
import { formatDistanceToNow } from 'date-fns';
import { toast } from '@/hooks/use-toast';

interface HistorySong {
  id: string;
  title: string;
  artist?: string;
  cover_url?: string;
  audio_url?: string;
  user_id?: string;
  genre?: string;
  listened_at: string;
}

const ListenHistoryPage = () => {
  const [history, setHistory] = useState<HistorySong[]>([]);
  const [loading, setLoading] = useState(true);
  const { fetchHistory, clearHistory } = useListenHistory();
  const { playSong, currentSong, isPlaying } = useAudio();
  const navigate = useNavigate();

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setLoading(true);
    const data = await fetchHistory(50);
    setHistory(data);
    setLoading(false);
  };

  const handleClear = async () => {
    await clearHistory();
    setHistory([]);
    toast({ title: 'History cleared' });
  };

  const handlePlayAll = () => {
    if (history.length > 0) {
      playSong(history[0], history);
    }
  };

  const isCurrentlyPlaying = (songId: string) => currentSong?.id === songId && isPlaying;

  return (
    <div className="min-h-screen bg-music-bg pb-40">
      <Navigation />
      <div className="max-w-lg mx-auto px-4 pt-2">
        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-10 w-10 rounded-full touch-feedback"
          >
            <ArrowLeft className="h-5 w-5 text-music-text" />
          </Button>
          <h1 className="text-lg font-bold text-music-text">Recently Played</h1>
        </div>

        {/* Action Bar */}
        {history.length > 0 && (
          <div className="flex items-center justify-between mb-4 px-1">
            <p className="text-sm text-music-text-muted">{history.length} songs</p>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handlePlayAll}
                className="bg-primary hover:bg-primary/90 rounded-full px-5 h-9 text-sm font-semibold shadow-primary touch-feedback"
              >
                <Play className="h-4 w-4 mr-1.5 fill-current" /> Play All
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleClear}
                className="rounded-full h-9 w-9 p-0 text-music-text-muted hover:text-destructive touch-feedback"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Songs List */}
        {loading ? (
          <div className="space-y-1">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-2xl animate-pulse">
                <div className="w-14 h-14 bg-music-card rounded-xl" />
                <div className="flex-1">
                  <div className="h-4 bg-music-card rounded-full w-3/4 mb-2" />
                  <div className="h-3 bg-music-card rounded-full w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 rounded-full bg-music-card flex items-center justify-center mx-auto mb-5">
              <Clock className="h-10 w-10 text-music-text-muted" />
            </div>
            <h2 className="text-lg font-semibold text-music-text mb-2">No history yet</h2>
            <p className="text-sm text-music-text-muted">Songs you listen to will appear here</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {history.map((song, index) => {
              const playing = isCurrentlyPlaying(song.id);
              return (
                <div
                  key={`${song.id}-${song.listened_at}`}
                  className={`flex items-center gap-3 p-2.5 rounded-2xl touch-feedback transition-all duration-200 ${
                    playing ? 'bg-primary/10 border border-primary/20' : 'active:bg-music-card'
                  }`}
                  onClick={() => playSong(song, history)}
                >
                  {/* Index / Playing indicator */}
                  <div className="w-6 text-center flex-shrink-0">
                    {playing ? (
                      <div className="flex items-center justify-center gap-[2px]">
                        <span className="w-[3px] h-3 bg-primary rounded-full animate-pulse" />
                        <span className="w-[3px] h-4 bg-primary rounded-full animate-pulse" style={{ animationDelay: '0.15s' }} />
                        <span className="w-[3px] h-2.5 bg-primary rounded-full animate-pulse" style={{ animationDelay: '0.3s' }} />
                      </div>
                    ) : (
                      <span className="text-xs text-music-text-muted font-medium">{index + 1}</span>
                    )}
                  </div>

                  {/* Cover */}
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 shadow-card">
                    <img
                      src={song.cover_url || '/placeholder.svg'}
                      alt={song.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold truncate ${playing ? 'text-primary' : 'text-music-text'}`}>
                      {song.title}
                    </p>
                    <p className="text-xs text-music-text-muted truncate mt-0.5">
                      {song.artist || 'Unknown'}
                    </p>
                  </div>

                  {/* Time ago */}
                  <span className="text-[11px] text-music-text-muted flex-shrink-0">
                    {formatDistanceToNow(new Date(song.listened_at), { addSuffix: false })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default ListenHistoryPage;
