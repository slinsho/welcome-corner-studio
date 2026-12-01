import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, Music, Image, Album } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import AlbumUploadModal from './AlbumUploadModal';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const genres = [
  'Hipco', 'Gbema', 'Afrobeats', 'Gospel', 'R&B',
  'Trapco', 'Reggae', 'Dancehall', 'Hip-Hop', 'Drill',
  'Amapiano', 'Soul', 'Afro Fusion', 'Other'
];

const UploadModal: React.FC<UploadModalProps> = ({ isOpen, onClose }) => {
  const [uploadType, setUploadType] = useState<'single' | 'album'>('single');
  const [showAlbumModal, setShowAlbumModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    genre: '',
    description: '',
    scheduledAt: '',
  });
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const handleUploadTypeChange = (type: 'single' | 'album') => {
    setUploadType(type);
    if (type === 'album') {
      onClose();
      setShowAlbumModal(true);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (type: 'audio' | 'cover', file: File | null) => {
    if (type === 'audio') {
      setAudioFile(file);
    } else {
      setCoverFile(file);
    }
  };

  const sanitizeFilename = (filename: string) => {
    // Remove special characters and replace with safe alternatives
    return filename
      .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace invalid characters with underscore
      .replace(/_{2,}/g, '_') // Replace multiple underscores with single
      .replace(/^_+|_+$/g, '') // Remove leading/trailing underscores
      .toLowerCase();
  };

  const uploadFile = async (file: File, bucket: string, path: string) => {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) throw error;
    
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(path);

    return publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('Upload attempt:', { user: !!user, profile: !!profile, audioFile: !!audioFile, title: formData.title });
    
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to upload songs.",
        variant: "destructive"
      });
      return;
    }

    if (!audioFile || !formData.title.trim()) {
      toast({
        title: "Missing Required Fields",
        description: "Please fill in all required fields and select an audio file.",
        variant: "destructive"
      });
      return;
    }

    setUploading(true);

    try {
      console.log('Starting upload process for user:', user.id);
      
      // Upload audio file
      const sanitizedAudioName = sanitizeFilename(audioFile.name);
      const audioPath = `${user.id}/${Date.now()}-${sanitizedAudioName}`;
      console.log('Uploading audio to path:', audioPath);
      const audioUrl = await uploadFile(audioFile, 'audio-files', audioPath);

      // Upload cover file if provided
      let coverUrl = null;
      if (coverFile) {
        const sanitizedCoverName = sanitizeFilename(coverFile.name);
        const coverPath = `${user.id}/${Date.now()}-${sanitizedCoverName}`;
        console.log('Uploading cover to path:', coverPath);
        coverUrl = await uploadFile(coverFile, 'song-covers', coverPath);
      }

      console.log('Files uploaded, creating song record');
      
      // Create song record
      const scheduledIso = formData.scheduledAt ? new Date(formData.scheduledAt).toISOString() : null;
      const isFuture = !!scheduledIso && new Date(scheduledIso).getTime() > Date.now();
      const { data: songData, error: songError } = await (supabase.from('songs') as any)
        .insert({
          title: formData.title.trim(),
          artist: profile?.artist_name || profile?.full_name || 'Unknown Artist',
          genre: formData.genre,
          album: formData.description,
          audio_url: audioUrl,
          cover_url: coverUrl,
          user_id: user.id,
          scheduled_at: scheduledIso,
          is_published: !isFuture,
        })
        .select()
        .single();

      if (songError) {
        console.error('Song creation error:', songError);
        throw songError;
      }

      toast({
        title: "Upload Successful",
        description: "Your song has been uploaded successfully!"
      });

      // Reset form
      setFormData({ title: '', genre: '', description: '', scheduledAt: '' });
      setAudioFile(null);
      setCoverFile(null);
      onClose();

    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: "Upload Failed",
        description: error.message || "An error occurred while uploading your song.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  // Verification gate: unverified creators cannot upload songs/albums
  if (isOpen && profile && !(profile as any).is_verified) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="bg-music-card border-border rounded-3xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Verification required</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            To protect artists from impersonation, you must verify your identity before uploading music.
          </p>
          <Button
            onClick={() => { onClose(); window.location.href = '/creator/verify'; }}
            className="w-full"
          >
            Get verified
          </Button>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="bg-music-card border-border rounded-3xl max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader className="pb-2">
            <DialogTitle className="text-music-text text-2xl font-bold">Upload Music</DialogTitle>
            <p className="text-sm text-music-text-muted">Share your sound with the world</p>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Upload Type Selection */}
            <div className="bg-music-card-hover/50 rounded-2xl p-4 space-y-3">
              <Label htmlFor="uploadType" className="text-music-text text-sm font-medium">Upload Type</Label>
              <Select value={uploadType} onValueChange={(value: 'single' | 'album') => handleUploadTypeChange(value)}>
                <SelectTrigger id="uploadType" className="bg-music-card border-border/50 text-music-text rounded-xl h-12">
                  <SelectValue placeholder="Select upload type" />
                </SelectTrigger>
                <SelectContent className="bg-music-card border-border rounded-xl">
                  <SelectItem value="single" className="text-music-text hover:bg-music-card-hover rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className="bg-gradient-primary rounded-lg p-1.5">
                        <Music className="w-4 h-4 text-white" />
                      </div>
                      <span>Single Song</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="album" className="text-music-text hover:bg-music-card-hover rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className="bg-gradient-secondary rounded-lg p-1.5">
                        <Album className="w-4 h-4 text-white" />
                      </div>
                      <span>Album (Up to 20 songs)</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Song Title */}
            <div className="space-y-2">
              <Label htmlFor="title" className="text-music-text text-sm font-medium">Song Title *</Label>
              <Input
                id="title"
                type="text"
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                className="bg-music-card-hover border-border/50 text-music-text rounded-xl h-12"
                placeholder="Enter song title"
                required
              />
            </div>

            {/* Genre Selection */}
            <div className="space-y-2">
              <Label className="text-music-text text-sm font-medium">Select Genre</Label>
              <Select value={formData.genre} onValueChange={(value) => handleInputChange('genre', value)}>
                <SelectTrigger className="bg-music-card-hover border-border/50 text-music-text rounded-xl h-12">
                  <SelectValue placeholder="Choose a genre" />
                </SelectTrigger>
                <SelectContent className="bg-music-card border-border rounded-xl max-h-60">
                  {genres.map((genre) => (
                    <SelectItem key={genre} value={genre} className="text-music-text hover:bg-music-card-hover rounded-lg">
                      {genre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* About Song */}
            <div className="space-y-2">
              <Label htmlFor="description" className="text-music-text text-sm font-medium">About Song</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                className="bg-music-card-hover border-border/50 text-music-text rounded-xl resize-none"
                placeholder="Tell us about your song..."
                rows={3}
              />
            </div>

            {/* Schedule release */}
            <div className="space-y-2">
              <Label htmlFor="scheduledAt" className="text-music-text text-sm font-medium">Schedule release (optional)</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={formData.scheduledAt}
                onChange={(e) => handleInputChange('scheduledAt', e.target.value)}
                className="bg-music-card-hover border-border/50 text-music-text rounded-xl h-12"
              />
              <p className="text-xs text-music-text-muted">Leave empty to publish now. Scheduled songs hide from feeds until release.</p>
            </div>

            {/* File Uploads Section */}
            <div className="space-y-3">
              {/* Cover Photo Upload */}
              <div className="space-y-2">
                <Label className="text-music-text text-sm font-medium">Cover Photo</Label>
                <div className={`border-2 border-dashed rounded-2xl p-6 text-center transition-smooth ${
                  coverFile ? 'border-primary bg-primary/5' : 'border-border/50 hover:border-border'
                }`}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange('cover', e.target.files?.[0] || null)}
                    className="hidden"
                    id="cover-upload"
                  />
                  <label htmlFor="cover-upload" className="cursor-pointer">
                    <div className="flex flex-col items-center space-y-2">
                      <div className={`rounded-full p-3 ${coverFile ? 'bg-gradient-primary' : 'bg-music-card-hover'}`}>
                        <Image className={`h-6 w-6 ${coverFile ? 'text-white' : 'text-music-text-muted'}`} />
                      </div>
                      <div>
                        <p className={`text-sm font-medium ${coverFile ? 'text-primary' : 'text-music-text'}`}>
                          {coverFile ? 'Cover Selected' : 'Upload Cover'}
                        </p>
                        <p className="text-xs text-music-text-muted mt-1">
                          {coverFile ? coverFile.name : 'JPG, PNG or WEBP'}
                        </p>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Audio Upload */}
              <div className="space-y-2">
                <Label className="text-music-text text-sm font-medium">Audio File *</Label>
                <div className={`border-2 border-dashed rounded-2xl p-6 text-center transition-smooth ${
                  audioFile ? 'border-primary bg-primary/5' : 'border-border/50 hover:border-border'
                }`}>
                  <input
                    type="file"
                    accept="audio/*,.mp3,.mp4"
                    onChange={(e) => handleFileChange('audio', e.target.files?.[0] || null)}
                    className="hidden"
                    id="audio-upload"
                    required
                  />
                  <label htmlFor="audio-upload" className="cursor-pointer">
                    <div className="flex flex-col items-center space-y-2">
                      <div className={`rounded-full p-3 ${audioFile ? 'bg-gradient-primary' : 'bg-music-card-hover'}`}>
                        <Music className={`h-6 w-6 ${audioFile ? 'text-white' : 'text-music-text-muted'}`} />
                      </div>
                      <div>
                        <p className={`text-sm font-medium ${audioFile ? 'text-primary' : 'text-music-text'}`}>
                          {audioFile ? 'Audio Selected' : 'Upload Audio'}
                        </p>
                        <p className="text-xs text-music-text-muted mt-1">
                          {audioFile ? audioFile.name : 'MP3, MP4 or WAV'}
                        </p>
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <Button 
              type="submit" 
              className="w-full bg-gradient-primary hover:shadow-primary text-white rounded-xl h-12 font-semibold transition-smooth"
              disabled={uploading || !audioFile || !formData.title.trim()}
            >
              {uploading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Song
                </>
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

    <AlbumUploadModal 
      isOpen={showAlbumModal} 
      onClose={() => {
        setShowAlbumModal(false);
        setUploadType('single');
      }} 
    />
    </>
  );
};

export default UploadModal;