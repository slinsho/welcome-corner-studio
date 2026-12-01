import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAudio } from '@/contexts/AudioContext';
import QueueSheet from '@/components/QueueSheet';
import AudioWaveform from '@/components/AudioWaveform';

const NowPlayingBar = () => {
  const { currentSong, isPlaying, currentTime, duration, togglePlay, seek, playNext, playPrevious } = useAudio();
  const navigate = useNavigate();

  if (!currentSong) return null;

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    seek(percentage * duration);
  };

  return (
    <div className="fixed bottom-16 lg:bottom-0 left-0 right-0 glass-heavy border-t border-border/20 z-50 pb-safe">
      {/* Waveform Visualization */}
      <div 
        className="px-3 pt-1.5 cursor-pointer"
        onClick={handleProgressClick}
      >
        <AudioWaveform barCount={60} className="h-5" />
      </div>

      {/* Player Controls */}
      <div className="px-4 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Song Info */}
          <div 
            className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer touch-feedback rounded-xl"
            onClick={() => navigate(`/song/${currentSong.id}`)}
          >
            <img 
              src={currentSong.cover_url || '/placeholder.svg'} 
              alt={currentSong.title}
              className="w-11 h-11 rounded-xl object-cover flex-shrink-0 shadow-card"
            />
            <div className="min-w-0 flex-1">
              <p className="text-music-text font-semibold truncate text-sm">
                {currentSong.title}
              </p>
              <p className="text-music-text-muted text-xs truncate">
                {currentSong.artist}
              </p>
            </div>
          </div>

          {/* Controls - always visible including on mobile */}
          <div className="flex items-center gap-1 flex-shrink-0">
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-9 w-9 rounded-full touch-feedback"
              onClick={playPrevious}
            >
              <SkipBack className="h-4 w-4 text-music-text" />
            </Button>
            
            <Button 
              onClick={togglePlay}
              size="icon"
              className="h-11 w-11 rounded-full bg-primary hover:bg-primary/90 shadow-primary touch-feedback"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" />
              )}
            </Button>
            
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-9 w-9 rounded-full touch-feedback"
              onClick={playNext}
            >
              <SkipForward className="h-4 w-4 text-music-text" />
            </Button>

            <div className="hidden sm:block ml-1">
              <QueueSheet />
            </div>
          </div>

          {/* Time Display */}
          <div className="hidden md:flex items-center gap-1.5 flex-shrink-0 text-xs text-music-text-muted tabular-nums">
            <span>{formatTime(currentTime)}</span>
            <span className="text-border">/</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NowPlayingBar;
