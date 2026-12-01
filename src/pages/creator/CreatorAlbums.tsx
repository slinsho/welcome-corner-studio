import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Plus, Music, Trash2, Disc3, Play } from 'lucide-react';
import { toast } from 'sonner';
import AlbumUploadModal from '@/components/AlbumUploadModal';

export default function CreatorAlbums() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [albums, setAlbums] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);

  useEffect(() => {
    if (user) {
      fetchAlbums();
    }
  }, [user]);

  const fetchAlbums = async () => {
    try {
      const { data, error } = await supabase
        .from('albums')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAlbums(data || []);
    } catch (error) {
      console.error('Error fetching albums:', error);
      toast.error('Failed to fetch albums');
    } finally {
      setLoading(false);
    }
  };

  const deleteAlbum = async (e: React.MouseEvent, albumId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this album?')) return;

    try {
      const { error } = await supabase
        .from('albums')
        .delete()
        .eq('id', albumId);

      if (error) throw error;
      toast.success('Album deleted');
      fetchAlbums();
    } catch (error) {
      console.error('Error deleting album:', error);
      toast.error('Failed to delete album');
    }
  };

  const formatPlays = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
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
          <Disc3 className="h-5 w-5 text-primary" />
          <span className="text-xs font-semibold text-primary uppercase tracking-wider">
            Discography
          </span>
        </div>
        <h1 className="text-3xl font-bold text-music-text mb-1">My Albums</h1>
        <p className="text-sm text-music-text-muted">Manage your album collection</p>
      </div>

      <div className="px-4 space-y-6">
        {/* Create Button */}
        <Button 
          onClick={() => setShowUploadModal(true)} 
          className="w-full h-14 text-base font-bold gap-2 bg-gradient-primary shadow-primary rounded-2xl"
        >
          <Plus className="w-5 h-5" />
          Create New Album
        </Button>

        {/* Albums Grid */}
        {albums.length === 0 ? (
          <Card className="bg-music-card border border-border rounded-2xl p-8 text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Disc3 className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-bold text-music-text mb-2">No albums yet</h3>
            <p className="text-sm text-music-text-muted mb-4">Create your first album to get started</p>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {albums.map((album) => (
              <Card 
                key={album.id}
                className="bg-music-card border border-border rounded-2xl overflow-hidden active:scale-[0.98] transition-transform cursor-pointer group"
                onClick={() => navigate(`/album/${album.id}`)}
              >
                <div className="relative">
                  {album.cover_url ? (
                    <img 
                      src={album.cover_url} 
                      alt={album.title} 
                      className="w-full aspect-square object-cover"
                    />
                  ) : (
                    <div className="w-full aspect-square bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                      <Music className="w-12 h-12 text-primary/50" />
                    </div>
                  )}
                  
                  {/* Play Overlay */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-active:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center shadow-primary">
                      <Play className="h-6 w-6 text-white ml-1" />
                    </div>
                  </div>
                  
                  {/* Genre Badge */}
                  {album.genre && (
                    <div className="absolute top-2 left-2">
                      <div className="px-2 py-1 rounded-full text-[10px] font-semibold bg-music-card/80 text-music-text border border-border">
                        {album.genre}
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="p-3">
                  <h3 className="font-bold text-sm text-music-text truncate mb-1">
                    {album.title}
                  </h3>
                  <p className="text-xs text-primary font-medium mb-2">
                    {formatPlays(album.play_count || 0)} plays
                  </p>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => deleteAlbum(e, album.id)}
                    className="w-full h-8 text-xs text-destructive hover:text-destructive rounded-xl"
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Delete Album
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <AlbumUploadModal isOpen={showUploadModal} onClose={() => setShowUploadModal(false)} />
    </div>
  );
}
