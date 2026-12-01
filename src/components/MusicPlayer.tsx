import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, SkipBack, SkipForward, Volume2, Heart, Repeat, Shuffle } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const MusicPlayer = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [volume, setVolume] = useState([75]);
  const [progress, setProgress] = useState([30]);
  const navigate = useNavigate();

  const handlePlayerClick = () => {
    navigate('/song/sample-song-id');
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-music-player-bg border-t border-border shadow-player z-40">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Currently Playing */}
          <div 
            onClick={handlePlayerClick}
            className="flex items-center space-x-4 w-1/3 cursor-pointer hover:bg-music-card-hover rounded-lg p-2 transition-smooth"
          >
            <div className="w-14 h-14 bg-gradient-primary rounded-lg flex items-center justify-center">
              <div className="w-12 h-12 bg-music-card rounded-lg"></div>
            </div>
            <div>
              <h4 className="text-music-text font-semibold">Midnight Vibes</h4>
              <p className="text-music-text-muted text-sm">Alex Rivera</p>
            </div>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setIsLiked(!isLiked)}
              className={`${isLiked ? 'text-primary' : 'text-music-text-muted'} hover:text-primary transition-smooth`}
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
            </Button>
          </div>

          {/* Player Controls */}
          <div className="flex flex-col items-center space-y-2 w-1/3">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" className="text-music-text-muted hover:text-music-text transition-smooth">
                <Shuffle className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" className="text-music-text-muted hover:text-music-text transition-smooth">
                <SkipBack className="h-5 w-5" />
              </Button>
              <Button 
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-10 h-10 bg-gradient-primary hover:shadow-primary transition-smooth rounded-full"
              >
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-1" />}
              </Button>
              <Button variant="ghost" size="sm" className="text-music-text-muted hover:text-music-text transition-smooth">
                <SkipForward className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-music-text-muted hover:text-music-text transition-smooth">
                <Repeat className="h-4 w-4" />
              </Button>
            </div>
            
            {/* Progress Bar */}
            <div className="flex items-center space-x-2 w-full max-w-md">
              <span className="text-xs text-music-text-muted">1:23</span>
              <Slider
                value={progress}
                onValueChange={setProgress}
                max={100}
                step={1}
                className="flex-1"
              />
              <span className="text-xs text-music-text-muted">3:45</span>
            </div>
          </div>

          {/* Volume Control */}
          <div className="flex items-center justify-end space-x-2 w-1/3">
            <Volume2 className="h-4 w-4 text-music-text-muted" />
            <Slider
              value={volume}
              onValueChange={setVolume}
              max={100}
              step={1}
              className="w-24"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MusicPlayer;