import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Download, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import Navigation from '@/components/Navigation';
import MobileBottomNav from '@/components/MobileBottomNav';

interface DownloadedSong {
  id: string;
  created_at: string;
  song: {
    id: string;
    title: string;
    artist?: string;
    cover_url?: string;
    audio_url?: string;
    duration?: number;
  };
}

const Downloads = () => {
  const [downloads, setDownloads] = useState<DownloadedSong[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      loadDownloads();
    }
  }, [user]);

  const loadDownloads = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('downloads')
        .select(`
          id, created_at,
          song:song_id (
            id, title, artist, cover_url, audio_url, duration
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDownloads(data || []);
    } catch (error) {
      console.error('Error loading downloads:', error);
      toast({
        title: "Error",
        description: "Failed to load your downloads.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRedownload = (song: any) => {
    if (!song.audio_url) {
      toast({
        title: "Download Unavailable",
        description: "This song's audio file is no longer available.",
        variant: "destructive"
      });
      return;
    }

    const link = document.createElement('a');
    link.href = song.audio_url;
    link.download = `${song.title}.mp3`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Download Started",
      description: "Your song is being downloaded again."
    });
  };

  const handleRemoveFromDownloads = async (downloadId: string) => {
    try {
      const { error } = await supabase
        .from('downloads')
        .delete()
        .eq('id', downloadId);

      if (error) throw error;

      setDownloads(prev => prev.filter(d => d.id !== downloadId));
      
      toast({
        title: "Removed",
        description: "Song removed from your downloads."
      });
    } catch (error) {
      console.error('Error removing download:', error);
      toast({
        title: "Error",
        description: "Failed to remove song from downloads.",
        variant: "destructive"
      });
    }
  };

  const playAudio = (audioUrl: string) => {
    const audio = new Audio(audioUrl);
    audio.play();
  };

  if (loading) {
  return (
    <div className="min-h-screen bg-music-bg pb-40 lg:pb-8">
      <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-music-text-muted">Loading your downloads...</p>
        </div>
        <MobileBottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-music-bg pb-40 lg:pb-0">
      <Navigation />
      
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8">
        <Card className="bg-music-card border-border">
          <div className="p-4 md:p-6">
            <div className="mb-4 md:mb-6">
              <h2 className="text-xl md:text-2xl font-bold text-music-text flex items-center">
                <Download className="h-5 w-5 md:h-6 md:w-6 mr-2 md:mr-3" />
                My Downloads
              </h2>
              <p className="text-sm md:text-base text-music-text-muted mt-1 md:mt-2">
                Access and manage your downloaded songs for offline listening
              </p>
            </div>
            {downloads.length === 0 ? (
              <div className="text-center py-12">
                <Download className="h-12 w-12 md:h-16 md:w-16 text-music-text-muted mx-auto mb-4" />
                <h3 className="text-lg md:text-xl font-semibold text-music-text mb-2">No Downloads Yet</h3>
                <p className="text-sm md:text-base text-music-text-muted">
                  Download songs from the player to access them offline
                </p>
              </div>
            ) : (
              <div className="space-y-3 md:space-y-4">
                {downloads.map((download) => (
                  <div 
                    key={download.id}
                    className="flex items-center space-x-3 md:space-x-4 p-3 md:p-4 bg-music-card-hover rounded-lg hover:bg-music-card transition-smooth"
                  >
                    <img 
                      src={download.song.cover_url || '/placeholder.svg'}
                      alt={download.song.title}
                      className="w-14 h-14 md:w-16 md:h-16 rounded-lg object-cover flex-shrink-0"
                    />
                    
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm md:text-base text-music-text truncate">
                        {download.song.title}
                      </h4>
                      <p className="text-music-text-muted text-xs md:text-sm truncate">
                        {download.song.artist}
                      </p>
                      <p className="text-music-text-muted text-xs">
                        {new Date(download.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center space-x-1 md:space-x-2 flex-shrink-0">
                      {download.song.audio_url && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => playAudio(download.song.audio_url!)}
                          className="hidden sm:flex"
                        >
                          <Play className="h-4 w-4 mr-1" />
                          <span className="hidden lg:inline">Play</span>
                        </Button>
                      )}
                      
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRedownload(download.song)}
                        className="hidden sm:flex"
                      >
                        <Download className="h-4 w-4 mr-1" />
                        <span className="hidden lg:inline">Download</span>
                      </Button>
                      
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRemoveFromDownloads(download.id)}
                        className="text-red-500 hover:text-red-600 hover:bg-red-50/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default Downloads;