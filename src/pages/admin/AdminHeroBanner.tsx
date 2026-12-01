import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Upload, Trash2, Image, Loader2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface HeroBanner {
  url: string;
  name: string;
}

export default function AdminHeroBanner() {
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBanners();
  }, []);

  const loadBanners = async () => {
    try {
      const { data, error } = await supabase.storage.from('song-covers').list('hero-banners', { limit: 20 });
      if (error) throw error;
      
      const bannerList = (data || []).filter(f => f.name !== '.emptyFolderPlaceholder').map(f => ({
        name: f.name,
        url: supabase.storage.from('song-covers').getPublicUrl(`hero-banners/${f.name}`).data.publicUrl,
      }));
      setBanners(bannerList);
    } catch (err) {
      console.error('Error loading banners:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const fileName = `hero-banners/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage.from('song-covers').upload(fileName, file, { upsert: true });
      if (error) throw error;
      
      toast({ title: 'Banner uploaded successfully' });
      loadBanners();
    } catch (err: any) {
      toast({ title: 'Upload failed', description: err.message, variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (name: string) => {
    try {
      const { error } = await supabase.storage.from('song-covers').remove([`hero-banners/${name}`]);
      if (error) throw error;
      setBanners(prev => prev.filter(b => b.name !== name));
      // If this was the active banner, clear it
      const activeBannerUrl = localStorage.getItem('hero_banner_url');
      if (activeBannerUrl && activeBannerUrl.includes(name)) {
        localStorage.removeItem('hero_banner_url');
      }
      toast({ title: 'Banner deleted' });
    } catch (err: any) {
      toast({ title: 'Delete failed', description: err.message, variant: 'destructive' });
    }
  };

  const setAsActive = async (banner: HeroBanner) => {
    localStorage.setItem('hero_banner_url', banner.url);
    toast({ title: 'Hero banner updated', description: 'The homepage will now show this banner.' });
  };

  const clearActiveBanner = () => {
    localStorage.removeItem('hero_banner_url');
    toast({ title: 'Active banner cleared', description: 'Homepage will use the default banner.' });
  };

  return (
    <div className="container mx-auto p-6 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Hero Banner Management</h1>
          <p className="text-sm text-muted-foreground">Upload and manage homepage hero banners</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={clearActiveBanner}>
            Clear Active
          </Button>
          <Label htmlFor="banner-upload" className="cursor-pointer">
            <div className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Upload Banner
            </div>
          </Label>
          <Input id="banner-upload" type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map(i => (
            <div key={i} className="h-48 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
      ) : banners.length === 0 ? (
        <Card className="p-12 text-center">
          <Image className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No banners yet</h3>
          <p className="text-muted-foreground text-sm">Upload your first hero banner image</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {banners.map((banner) => (
            <Card key={banner.name} className="overflow-hidden">
              <img src={banner.url} alt={banner.name} className="w-full h-48 object-cover" />
              <div className="p-3 flex items-center justify-between">
                <p className="text-sm text-muted-foreground truncate flex-1">{banner.name}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setAsActive(banner)}>
                    Set Active
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => handleDelete(banner.name)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
