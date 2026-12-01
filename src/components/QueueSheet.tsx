import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ListMusic, X, Shuffle, Trash2, Music2 } from 'lucide-react';
import { useAudio } from '@/contexts/AudioContext';

const QueueSheet = () => {
  const { queue, currentSong, playlist, removeFromQueue, clearQueue, shuffleQueue, playSong } = useAudio();

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 relative">
          <ListMusic className="h-4 w-4 text-music-text" />
          {queue.length > 0 && (
            <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
              {queue.length}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="bg-music-card border-border w-80 p-0">
        <SheetHeader className="px-4 pt-4 pb-2">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-music-text text-lg">Queue</SheetTitle>
            <div className="flex gap-1">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={shuffleQueue} 
                className="h-8 w-8 text-music-text-muted hover:text-primary"
                disabled={queue.length < 2}
              >
                <Shuffle className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={clearQueue} 
                className="h-8 w-8 text-music-text-muted hover:text-destructive"
                disabled={queue.length === 0}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </SheetHeader>
        
        <div className="px-4 pb-4 overflow-y-auto max-h-[calc(100vh-80px)]">
          {/* Now Playing */}
          {currentSong && (
            <div className="mb-4">
              <p className="text-[10px] text-primary font-semibold uppercase tracking-widest mb-2">Now Playing</p>
              <div className="flex items-center gap-3 p-2 rounded-xl bg-primary/10 border border-primary/20">
                <img 
                  src={currentSong.cover_url || '/placeholder.svg'} 
                  alt="" 
                  className="w-10 h-10 rounded-lg object-cover flex-shrink-0" 
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-music-text font-medium truncate">{currentSong.title}</p>
                  <p className="text-xs text-music-text-muted truncate">{currentSong.artist}</p>
                </div>
                <div className="flex-shrink-0">
                  <Music2 className="h-4 w-4 text-primary animate-pulse" />
                </div>
              </div>
            </div>
          )}

          {/* Queue Items */}
          <div>
            <p className="text-[10px] text-music-text-muted font-semibold uppercase tracking-widest mb-2">
              Next Up · {queue.length} {queue.length === 1 ? 'song' : 'songs'}
            </p>
            {queue.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <ListMusic className="h-10 w-10 text-music-text-muted/30 mb-3" />
                <p className="text-sm text-music-text-muted mb-1">Queue is empty</p>
                <p className="text-xs text-music-text-muted/60">Add songs to play next</p>
              </div>
            ) : (
              <div className="space-y-1">
                {queue.map((song, index) => (
                  <div 
                    key={`${song.id}-${index}`} 
                    className="flex items-center gap-3 p-2 rounded-xl hover:bg-music-card-hover transition-smooth group cursor-pointer"
                    onClick={() => playSong(song)}
                  >
                    <span className="text-xs text-music-text-muted w-4 text-center flex-shrink-0">
                      {index + 1}
                    </span>
                    <img 
                      src={song.cover_url || '/placeholder.svg'} 
                      alt="" 
                      className="w-10 h-10 rounded-lg object-cover flex-shrink-0" 
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-music-text font-medium truncate">{song.title}</p>
                      <p className="text-xs text-music-text-muted truncate">{song.artist}</p>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-smooth flex-shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromQueue(index);
                      }}
                    >
                      <X className="h-3 w-3 text-music-text-muted" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Up Next from Playlist */}
          {playlist.length > 0 && currentSong && (
            <div className="mt-4">
              <p className="text-[10px] text-music-text-muted font-semibold uppercase tracking-widest mb-2">
                Up Next from Playlist
              </p>
              <div className="space-y-1">
                {playlist
                  .slice(
                    playlist.findIndex(s => s.id === currentSong.id) + 1,
                    playlist.findIndex(s => s.id === currentSong.id) + 6
                  )
                  .map((song, index) => (
                    <div 
                      key={`playlist-${song.id}-${index}`}
                      className="flex items-center gap-3 p-2 rounded-xl hover:bg-music-card-hover transition-smooth cursor-pointer opacity-60"
                      onClick={() => playSong(song)}
                    >
                      <img 
                        src={song.cover_url || '/placeholder.svg'} 
                        alt="" 
                        className="w-8 h-8 rounded object-cover flex-shrink-0" 
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-music-text font-medium truncate">{song.title}</p>
                        <p className="text-[10px] text-music-text-muted truncate">{song.artist}</p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default QueueSheet;
