import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Plus, ListMusic, Trash2, Lock, Unlock, ChevronRight, Music } from 'lucide-react';
import { toast } from 'sonner';
import CreatePlaylistModal from '@/components/CreatePlaylistModal';

export default function CreatorPlaylists() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [playlists, setPlaylists] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    if (user) {
      fetchPlaylists();
    }
  }, [user]);

  const fetchPlaylists = async () => {
    try {
      const { data, error } = await supabase
        .from('playlists')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPlaylists(data || []);
    } catch (error) {
      console.error('Error fetching playlists:', error);
      toast.error('Failed to fetch playlists');
    } finally {
      setLoading(false);
    }
  };

  const toggleVisibility = async (e: React.MouseEvent, playlistId: string, isPublic: boolean) => {
    e.stopPropagation();
    try {
      const { error } = await supabase
        .from('playlists')
        .update({ is_public: !isPublic })
        .eq('id', playlistId);

      if (error) throw error;
      toast.success(isPublic ? 'Playlist made private' : 'Playlist made public');
      fetchPlaylists();
    } catch (error) {
      console.error('Error updating playlist:', error);
      toast.error('Failed to update playlist');
    }
  };

  const deletePlaylist = async (e: React.MouseEvent, playlistId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this playlist?')) return;

    try {
      const { error } = await supabase
        .from('playlists')
        .delete()
        .eq('id', playlistId);

      if (error) throw error;
      toast.success('Playlist deleted');
      fetchPlaylists();
    } catch (error) {
      console.error('Error deleting playlist:', error);
      toast.error('Failed to delete playlist');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-music-bg pb-6">
        <div className="px-4 pt-6 pb-4">
          <div className="h-8 bg-music-card-hover rounded-lg w-48 animate-pulse mb-2"></div>
          <div className="h-4 bg-music-card-hover rounded w-32 animate-pulse"></div>
        </div>
        <div className="px-4 grid grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-music-card rounded-2xl p-3 animate-pulse">
              <div className="aspect-square bg-music-card-hover rounded-xl mb-3"></div>
              <div className="h-4 bg-music-card-hover rounded mb-2"></div>
              <div className="h-3 bg-music-card-hover rounded w-3/4"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-music-bg pb-6">
      {/* Header */}
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center gap-2 mb-2">
          <ListMusic className="h-5 w-5 text-primary" />
          <span className="text-xs font-semibold text-primary uppercase tracking-wider">
            Collection
          </span>
        </div>
        <h1 className="text-3xl font-bold text-music-text mb-1">My Playlists</h1>
        <p className="text-sm text-music-text-muted">Organize your music collection</p>
      </div>

      <div className="px-4 space-y-6">
        {/* Create Button */}
        <Button 
          onClick={() => setShowCreateModal(true)} 
          className="w-full h-14 text-base font-bold gap-2 bg-gradient-primary shadow-primary rounded-2xl"
        >
          <Plus className="w-5 h-5" />
          Create New Playlist
        </Button>

        {/* Playlists Grid */}
        {playlists.length === 0 ? (
          <Card className="bg-music-card border border-border rounded-2xl p-8 text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <ListMusic className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-bold text-music-text mb-2">No playlists yet</h3>
            <p className="text-sm text-music-text-muted mb-4">Create your first playlist to organize your music</p>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {playlists.map((playlist) => (
              <Card 
                key={playlist.id}
                className="bg-music-card border border-border rounded-2xl overflow-hidden active:scale-[0.98] transition-transform cursor-pointer"
                onClick={() => navigate(`/playlist/${playlist.id}`)}
              >
                <div className="relative">
                  {playlist.cover_url ? (
                    <img 
                      src={playlist.cover_url} 
                      alt={playlist.name} 
                      className="w-full aspect-square object-cover"
                    />
                  ) : (
                    <div className="w-full aspect-square bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                      <Music className="w-12 h-12 text-primary/50" />
                    </div>
                  )}
                  
                  {/* Visibility Badge */}
                  <div className="absolute top-2 left-2">
                    <div className={`px-2 py-1 rounded-full text-[10px] font-semibold flex items-center gap-1 ${
                      playlist.is_public 
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                        : 'bg-music-card/80 text-music-text-muted border border-border'
                    }`}>
                      {playlist.is_public ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      {playlist.is_public ? 'Public' : 'Private'}
                    </div>
                  </div>
                </div>
                
                <div className="p-3">
                  <h3 className="font-bold text-sm text-music-text truncate mb-1">
                    {playlist.name}
                  </h3>
                  {playlist.description && (
                    <p className="text-xs text-music-text-muted line-clamp-1 mb-2">
                      {playlist.description}
                    </p>
                  )}
                  
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => toggleVisibility(e, playlist.id, playlist.is_public)}
                      className="flex-1 h-8 text-xs rounded-xl"
                    >
                      {playlist.is_public ? 'Make Private' : 'Make Public'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => deletePlaylist(e, playlist.id)}
                      className="h-8 w-8 p-0 text-destructive rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <CreatePlaylistModal 
        isOpen={showCreateModal} 
        onClose={() => setShowCreateModal(false)} 
        onCreated={() => fetchPlaylists()} 
      />
    </div>
  );
}
