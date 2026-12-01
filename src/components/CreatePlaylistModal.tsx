import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Camera, Upload } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface CreatePlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
  songId?: string;
}

const CreatePlaylistModal: React.FC<CreatePlaylistModalProps> = ({ 
  isOpen, 
  onClose, 
  onCreated, 
  songId 
}) => {
  const [playlistName, setPlaylistName] = useState('');
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { user } = useAuth();
  const { toast } = useToast();

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setCoverImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setCoverPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadCoverImage = async (playlistId: string): Promise<string | null> => {
    if (!coverImage || !user) return null;

    try {
      const fileExt = coverImage.name.split('.').pop();
      const fileName = `${playlistId}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('cover-images')
        .upload(fileName, coverImage);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('cover-images')
        .getPublicUrl(fileName);

      return data.publicUrl;
    } catch (error) {
      console.error('Error uploading cover image:', error);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !playlistName.trim()) return;

    try {
      setLoading(true);

      // Create playlist
      const { data: playlistData, error: playlistError } = await supabase
        .from('playlists')
        .insert({
          name: playlistName.trim(),
          user_id: user.id,
          is_public: true
        })
        .select('id')
        .single();

      if (playlistError) throw playlistError;

      let coverUrl = null;
      if (coverImage) {
        coverUrl = await uploadCoverImage(playlistData.id);
      }

      // Update playlist with cover URL if uploaded
      if (coverUrl) {
        await supabase
          .from('playlists')
          .update({ cover_url: coverUrl })
          .eq('id', playlistData.id);
      }

      // Add song to playlist if provided
      if (songId) {
        await supabase
          .from('playlist_songs')
          .insert({
            playlist_id: playlistData.id,
            song_id: songId,
            position: 1
          });
      }

      toast({
        title: "Success",
        description: songId ? "Playlist created and song added!" : "Playlist created successfully!"
      });

      // Reset form
      setPlaylistName('');
      setCoverImage(null);
      setCoverPreview(null);
      
      onCreated();
      onClose();
    } catch (error) {
      console.error('Error creating playlist:', error);
      toast({
        title: "Error",
        description: "Failed to create playlist.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    setPlaylistName('');
    setCoverImage(null);
    setCoverPreview(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={resetAndClose}>
      <DialogContent className="bg-music-card border-border max-w-md">
        <DialogHeader>
          <DialogTitle className="text-music-text">Create New Playlist</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Cover Image Upload */}
          <div className="space-y-2">
            <Label className="text-music-text">Cover Image (Optional)</Label>
            <div 
              className="relative w-32 h-32 mx-auto bg-music-card-hover border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-music-card transition-smooth"
              onClick={() => fileInputRef.current?.click()}
            >
              {coverPreview ? (
                <img 
                  src={coverPreview} 
                  alt="Cover preview" 
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <Camera className="h-8 w-8 text-music-text-muted mb-2" />
                  <span className="text-xs text-music-text-muted text-center">Add Cover</span>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
          </div>

          {/* Playlist Name */}
          <div className="space-y-2">
            <Label htmlFor="playlistName" className="text-music-text">
              Playlist Name *
            </Label>
            <Input
              id="playlistName"
              type="text"
              placeholder="Enter playlist name"
              value={playlistName}
              onChange={(e) => setPlaylistName(e.target.value)}
              className="bg-music-card-hover border-border text-music-text"
              required
            />
          </div>

          {/* Buttons */}
          <div className="flex space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={resetAndClose}
              className="flex-1 border-border text-music-text hover:bg-music-card-hover"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-primary text-white hover:bg-primary/80"
              disabled={loading || !playlistName.trim()}
            >
              {loading ? 'Creating...' : 'Create Playlist'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreatePlaylistModal;