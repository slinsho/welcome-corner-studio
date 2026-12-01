import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Upload, X, Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface AlbumUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SongFile {
  id: string;
  title: string;
  file: File | null;
}

const GENRES = [
  'Hipco', 'Gbema', 'Afrobeats', 'Gospel', 'R&B',
  'Trapco', 'Reggae', 'Dancehall', 'Hip-Hop', 'Drill',
  'Amapiano', 'Soul', 'Afro Fusion', 'Other'
];

export default function AlbumUploadModal({ isOpen, onClose }: AlbumUploadModalProps) {
  const { user, profile } = useAuth();
  const [albumData, setAlbumData] = useState({
    title: '',
    description: '',
    genre: '',
  });
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [songs, setSongs] = useState<SongFile[]>([{ id: '1', title: '', file: null }]);
  const [uploading, setUploading] = useState(false);

  const handleAddSong = () => {
    if (songs.length >= 20) {
      toast.error('Maximum 20 songs per album');
      return;
    }
    setSongs([...songs, { id: Date.now().toString(), title: '', file: null }]);
  };

  const handleRemoveSong = (id: string) => {
    setSongs(songs.filter(s => s.id !== id));
  };

  const handleSongChange = (id: string, field: 'title' | 'file', value: string | File) => {
    setSongs(songs.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const sanitizeFilename = (filename: string) => {
    return filename.replace(/[^a-zA-Z0-9.-]/g, '_');
  };

  const uploadFile = async (file: File, bucket: string, path: string) => {
    const sanitizedPath = sanitizeFilename(path);
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(sanitizedPath, file, { upsert: true });

    if (error) throw error;

    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(sanitizedPath);

    return urlData.publicUrl;
  };

  const handleSubmit = async () => {
    if (!user) {
      toast.error('Please log in to upload');
      return;
    }

    if (!albumData.title || !albumData.genre || !coverFile) {
      toast.error('Please fill in album title, genre, and cover image');
      return;
    }

    const validSongs = songs.filter(s => s.title && s.file);
    if (validSongs.length === 0) {
      toast.error('Please add at least one song with title and audio file');
      return;
    }

    setUploading(true);

    try {
      // Upload album cover
      const coverUrl = await uploadFile(
        coverFile,
        'song-covers',
        `${user.id}/albums/${Date.now()}_${coverFile.name}`
      );

      // Create album
      const { data: album, error: albumError } = await supabase
        .from('albums')
        .insert({
          user_id: user.id,
          title: albumData.title,
          description: albumData.description,
          genre: albumData.genre,
          cover_url: coverUrl,
          release_date: new Date().toISOString(),
        })
        .select()
        .single();

      if (albumError) throw albumError;

      // Upload all songs
      for (const song of validSongs) {
        if (!song.file) continue;

        const audioUrl = await uploadFile(
          song.file,
          'audio-files',
          `${user.id}/albums/${album.id}/${Date.now()}_${song.file.name}`
        );

        const { error: songError } = await supabase.from('songs').insert({
          user_id: user.id,
          album_id: album.id,
          title: song.title,
          artist: profile?.artist_name || profile?.full_name || 'Unknown Artist',
          genre: albumData.genre,
          cover_url: coverUrl,
          audio_url: audioUrl,
        });

        if (songError) {
          console.error('Song insert error:', songError);
          throw new Error(`Failed to add song "${song.title}": ${songError.message}`);
        }
      }

      toast.success(`Album "${albumData.title}" uploaded successfully with ${validSongs.length} songs!`);
      onClose();
      
      // Reset form
      setAlbumData({ title: '', description: '', genre: '' });
      setCoverFile(null);
      setSongs([{ id: '1', title: '', file: null }]);
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload album. Please make sure you are logged in.');
    } finally {
      setUploading(false);
    }
  };

  if (isOpen && profile && !(profile as any).is_verified) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md bg-card">
          <DialogHeader><DialogTitle>Verification required</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Verify your identity before releasing an album.
          </p>
          <Button onClick={() => { onClose(); window.location.href = '/creator/verify'; }} className="w-full">
            Get verified
          </Button>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-card">
        <DialogHeader>
          <DialogTitle>Upload Album</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Album Details */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Album Title *</Label>
              <Input
                id="title"
                value={albumData.title}
                onChange={(e) => setAlbumData({ ...albumData, title: e.target.value })}
                placeholder="Enter album title"
              />
            </div>

            <div>
              <Label htmlFor="genre">Genre *</Label>
              <Select value={albumData.genre} onValueChange={(value) => setAlbumData({ ...albumData, genre: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select genre" />
                </SelectTrigger>
                <SelectContent>
                  {GENRES.map((genre) => (
                    <SelectItem key={genre} value={genre}>
                      {genre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={albumData.description}
                onChange={(e) => setAlbumData({ ...albumData, description: e.target.value })}
                placeholder="Album description (optional)"
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="cover">Album Cover *</Label>
              <Input
                id="cover"
                type="file"
                accept="image/*"
                onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>

          {/* Songs */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <Label>Songs (Max 20)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddSong}
                disabled={songs.length >= 20}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Song
              </Button>
            </div>

            <div className="space-y-4">
              {songs.map((song, index) => (
                <div key={song.id} className="flex gap-2 items-start p-4 border rounded-lg">
                  <div className="flex-1 space-y-2">
                    <Input
                      placeholder={`Song ${index + 1} title`}
                      value={song.title}
                      onChange={(e) => handleSongChange(song.id, 'title', e.target.value)}
                    />
                    <Input
                      type="file"
                      accept="audio/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleSongChange(song.id, 'file', file);
                      }}
                    />
                  </div>
                  {songs.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveSong(song.id)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Button
            onClick={handleSubmit}
            disabled={uploading}
            className="w-full"
          >
            {uploading ? 'Uploading...' : 'Upload Album'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
