import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shuffle, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDailyMixes } from '@/hooks/useListenHistory';
import { useAudio } from '@/contexts/AudioContext';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';

interface MixSong {
  id: string;
  title: string;
  artist?: string;
  cover_url?: string;
  audio_url?: string;
  user_id?: string;
  genre?: string;
}

interface DailyMix {
  id: string;
  name: string;
  genre: string;
  songs: MixSong[];
  cover_urls: (string | null)[];
}

const DailyMixes = () => {
  const [mixes, setMixes] = useState<DailyMix[]>([]);
  const [selectedMix, setSelectedMix] = useState<DailyMix | null>(null);
  const [loading, setLoading] = useState(true);
  const { generateMixes } = useDailyMixes();
  const { playSong } = useAudio();
  const navigate = useNavigate();

  useEffect(() => {
    loadMixes();
  }, []);

  const loadMixes = async () => {
    setLoading(true);
    const data = await generateMixes();
    setMixes(data);
    setLoading(false);
  };

  const handlePlayMix = (mix: DailyMix) => {
    if (mix.songs.length > 0) {
      playSong(mix.songs[0], mix.songs);
    }
  };

  if (selectedMix) {
    return (
      <div className="min-h-screen bg-music-bg pb-40">
        <Navigation />
        <div className="max-w-3xl mx-auto px-4 pt-4">
          <div className="flex items-center gap-3 mb-6">
            <Button variant="ghost" size="icon" onClick={() => setSelectedMix(null)}>
              <ArrowLeft className="h-5 w-5 text-music-text" />
            </Button>
            <div className="flex-1">
              <h1 className="text-xl font-bold text-music-text">{selectedMix.name}</h1>
              <p className="text-sm text-primary">{selectedMix.genre} • {selectedMix.songs.length} songs</p>
            </div>
            <Button size="sm" className="bg-primary" onClick={() => handlePlayMix(selectedMix)}>
              <Play className="h-4 w-4 mr-1" /> Play All
            </Button>
          </div>

          <div className="space-y-1">
            {selectedMix.songs.map((song, i) => (
              <div
                key={song.id}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-music-card cursor-pointer transition-smooth"
                onClick={() => playSong(song, selectedMix.songs)}
              >
                <span className="text-sm text-music-text-muted w-6 text-center">{i + 1}</span>
                <img
                  src={song.cover_url || '/placeholder.svg'}
                  alt={song.title}
                  className="w-10 h-10 rounded object-cover"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-music-text truncate">{song.title}</p>
                  <p className="text-xs text-music-text-muted truncate">{song.artist || 'Unknown'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <MobileBottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-music-bg pb-40">
      <Navigation />
      <div className="max-w-3xl mx-auto px-4 pt-4">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 text-music-text" />
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-music-text flex items-center gap-2">
              <Shuffle className="h-5 w-5 text-primary" />
              Daily Mixes
            </h1>
            <p className="text-sm text-music-text-muted">Personalized playlists based on your taste</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-music-card rounded-xl p-4 animate-pulse">
                <div className="aspect-square bg-music-card-hover rounded-lg mb-3" />
                <div className="h-4 bg-music-card-hover rounded mb-1" />
                <div className="h-3 bg-music-card-hover rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : mixes.length === 0 ? (
          <div className="text-center py-16">
            <Shuffle className="h-16 w-16 text-music-text-muted mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-music-text mb-2">No mixes yet</h2>
            <p className="text-music-text-muted">Listen to more songs to generate personalized mixes</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {mixes.map((mix) => (
              <div
                key={mix.id}
                className="bg-music-card rounded-xl overflow-hidden cursor-pointer hover:bg-music-card-hover transition-smooth group"
                onClick={() => setSelectedMix(mix)}
              >
                {/* 2x2 Cover Grid */}
                <div className="aspect-square grid grid-cols-2 grid-rows-2">
                  {[0, 1, 2, 3].map((idx) => (
                    <img
                      key={idx}
                      src={mix.cover_urls[idx] || '/placeholder.svg'}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ))}
                </div>
                <div className="p-3">
                  <h3 className="font-semibold text-sm text-music-text truncate">{mix.name}</h3>
                  <p className="text-xs text-primary truncate">{mix.genre}</p>
                  <p className="text-xs text-music-text-muted">{mix.songs.length} songs</p>
                </div>
                <div className="px-3 pb-3">
                  <Button
                    size="sm"
                    className="w-full bg-primary opacity-0 group-hover:opacity-100 transition-smooth"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePlayMix(mix);
                    }}
                  >
                    <Play className="h-3 w-3 mr-1" /> Play
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default DailyMixes;
