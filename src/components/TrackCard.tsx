import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Play, Pause, Heart, MoreHorizontal, Clock, ListMusic, Share2, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAudio } from "@/contexts/AudioContext";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import album1 from '@/assets/album-1.jpg';
import album2 from '@/assets/album-2.jpg';
import album3 from '@/assets/album-3.jpg';
import album4 from '@/assets/album-4.jpg';

interface TrackCardProps {
  title: string;
  artist: string;
  duration: string;
  plays: string;
  imageUrl?: string;
  songId?: string;
  audio_url?: string;
}

const TrackCard = ({ title, artist, duration, plays, imageUrl, songId, audio_url }: TrackCardProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const navigate = useNavigate();
  const { currentSong, isPlaying, playSong, togglePlay, addToQueue } = useAudio();
  
  const defaultImages = [album1, album2, album3, album4];
  const displayImage = imageUrl || defaultImages[Math.floor(Math.random() * defaultImages.length)];

  const isCurrentSong = currentSong?.id === songId;
  const showPlayButton = isHovered || isCurrentSong;

  const handleCardClick = () => {
    if (songId) {
      navigate(`/song/${songId}`);
    }
  };

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrentSong) {
      togglePlay();
    } else if (songId && audio_url) {
      playSong({
        id: songId,
        title,
        artist,
        cover_url: imageUrl,
        audio_url
      });
    }
  };

  return (
    <Card 
      className="bg-music-card hover:bg-music-card-hover border-border transition-smooth shadow-card group cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleCardClick}
    >
      <div className="p-4">
        {/* Track Image */}
        <div className="relative mb-4">
          <div className="aspect-square bg-gradient-secondary rounded-lg overflow-hidden">
            <img src={displayImage} alt={title} className="w-full h-full object-cover" />
          </div>
          
          {/* Play Button Overlay */}
          <div className={`absolute inset-0 flex items-center justify-center transition-smooth ${
            showPlayButton ? 'opacity-100' : 'opacity-0'
          }`}>
            <Button 
              onClick={handlePlayClick}
              className={`w-12 h-12 rounded-full bg-gradient-primary hover:shadow-primary transition-bounce ${
                isCurrentSong ? 'scale-100' : 'scale-95 group-hover:scale-100'
              }`}
            >
              {isCurrentSong && isPlaying ? (
                <Pause className="h-6 w-6" />
              ) : (
                <Play className="h-6 w-6 ml-1" />
              )}
            </Button>
          </div>

          {/* Playing Indicator */}
          {isCurrentSong && isPlaying && (
            <div className="absolute bottom-2 left-2 right-2">
              <div className="h-1 bg-primary/30 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-primary animate-pulse" style={{ width: '60%' }}></div>
              </div>
            </div>
          )}
        </div>

        {/* Track Info */}
        <div className="space-y-2">
          <h3 className="font-semibold text-music-text truncate">{title}</h3>
          <p className="text-music-text-muted text-sm truncate">{artist}</p>
          
          {/* Stats */}
          <div className="flex items-center justify-between text-xs text-music-text-muted">
            <div className="flex items-center space-x-1">
              <Clock className="h-3 w-3" />
              <span>{duration}</span>
            </div>
            <span>{plays} plays</span>
          </div>

          {/* Actions */}
          <div className={`flex items-center justify-between transition-smooth ${
            isHovered ? 'opacity-100' : 'opacity-0'
          }`}>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setIsLiked(!isLiked);
              }}
              className={`${isLiked ? 'text-primary' : 'text-music-text-muted'} hover:text-primary transition-smooth`}
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-music-text-muted hover:text-music-text transition-smooth"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); if (songId) { playSong({ id: songId, title, artist, cover_url: imageUrl, audio_url }); } }}>
                  <Play className="h-4 w-4 mr-2" /> Play
                </DropdownMenuItem>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); if (songId) { addToQueue({ id: songId, title, artist, cover_url: imageUrl, audio_url }); toast.success('Added to queue'); } }}>
                  <ListMusic className="h-4 w-4 mr-2" /> Add to queue
                </DropdownMenuItem>
                <DropdownMenuItem onClick={async (e) => { e.stopPropagation(); const url = `${window.location.origin}/song/${songId}`; try { if (navigator.share) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); toast.success('Link copied'); } } catch {} }}>
                  <Share2 className="h-4 w-4 mr-2" /> Share
                </DropdownMenuItem>
                {songId && (
                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(`/song/${songId}`); }}>
                    <ChevronRight className="h-4 w-4 mr-2" /> Open
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default TrackCard;