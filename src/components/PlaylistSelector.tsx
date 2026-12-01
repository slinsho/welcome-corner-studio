import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Music } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import CreatePlaylistModal from './CreatePlaylistModal';

interface Playlist {
  id: string;
  name: string;
  cover_url?: string;
  song_count: number;
}

interface PlaylistSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  songId: string;
}

const PlaylistSelector: React.FC<PlaylistSelectorProps> = ({ isOpen, onClose, songId }) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && user) {
      loadPlaylists();
    }
  }, [isOpen, user]);

  const loadPlaylists = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('playlists')
        .select(`
          id, name, cover_url,
          playlist_songs(count)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const playlistsWithCount = data?.map(playlist => ({
        ...playlist,
        song_count: playlist.playlist_songs?.[0]?.count || 0
      })) || [];

      setPlaylists(playlistsWithCount);
    } catch (error) {
      console.error('Error loading playlists:', error);
      toast({
        title: "Error",
        description: "Failed to load playlists.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const addToPlaylist = async (playlistId: string) => {
    if (!user || !songId) return;

    try {
      // Check if song is already in playlist
      const { data: existing } = await supabase
        .from('playlist_songs')
        .select('id')
        .eq('playlist_id', playlistId)
        .eq('song_id', songId)
        .single();

      if (existing) {
        toast({
          title: "Already Added",
          description: "This song is already in the playlist.",
          variant: "destructive"
        });
        return;
      }

      // Get the next position
      const { count } = await supabase
        .from('playlist_songs')
        .select('*', { count: 'exact' })
        .eq('playlist_id', playlistId);

      // Add song to playlist
      const { error } = await supabase
        .from('playlist_songs')
        .insert({
          playlist_id: playlistId,
          song_id: songId,
          position: (count || 0) + 1
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Song added to playlist!"
      });

      onClose();
    } catch (error) {
      console.error('Error adding to playlist:', error);
      toast({
        title: "Error",
        description: "Failed to add song to playlist.",
        variant: "destructive"
      });
    }
  };

  const handleCreatePlaylist = () => {
    setShowCreateModal(true);
  };

  const handlePlaylistCreated = () => {
    loadPlaylists();
    setShowCreateModal(false);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="bg-music-card border-border max-w-md">
          <DialogHeader>
            <DialogTitle className="text-music-text">Add to Playlist</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 max-h-96 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-music-text-muted">Loading playlists...</p>
              </div>
            ) : playlists.length > 0 ? (
              <>
                {playlists.map((playlist) => (
                  <Card 
                    key={playlist.id}
                    className="bg-music-card-hover border-border cursor-pointer hover:bg-music-card transition-smooth"
                    onClick={() => addToPlaylist(playlist.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gradient-secondary rounded-lg flex items-center justify-center">
                          <Music className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-music-text">{playlist.name}</h4>
                          <p className="text-music-text-muted text-sm">{playlist.song_count} songs</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </>
            ) : (
              <div className="text-center py-8">
                <Music className="h-12 w-12 text-music-text-muted mx-auto mb-4" />
                <p className="text-music-text-muted mb-4">No playlists found</p>
              </div>
            )}

            <Button 
              onClick={handleCreatePlaylist}
              variant="outline"
              className="w-full border-dashed border-2 border-border text-music-text hover:bg-music-card-hover"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create New Playlist
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <CreatePlaylistModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={handlePlaylistCreated}
        songId={songId}
      />
    </>
  );
};

export default PlaylistSelector;