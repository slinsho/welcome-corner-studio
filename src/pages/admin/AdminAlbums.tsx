import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminAlbums() {
  const [albums, setAlbums] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlbums();
  }, []);

  const fetchAlbums = async () => {
    try {
      const { data, error } = await supabase
        .from('albums')
        .select(`
          *,
          profiles(username, full_name)
        `)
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

  const deleteAlbum = async (albumId: string) => {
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

  const filteredAlbums = albums.filter(album =>
    album.title?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Albums Management</h1>
        <p className="text-muted-foreground">Manage all albums on the platform</p>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search albums..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Album</TableHead>
              <TableHead>Artist</TableHead>
              <TableHead>Genre</TableHead>
              <TableHead>Release Date</TableHead>
              <TableHead>Plays</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAlbums.map((album) => (
              <TableRow key={album.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    {album.cover_url && (
                      <img src={album.cover_url} alt="" className="w-10 h-10 rounded" />
                    )}
                    <div>
                      <div className="font-medium">{album.title}</div>
                      <div className="text-sm text-muted-foreground">
                        {album.description?.substring(0, 50)}...
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{album.profiles?.username}</TableCell>
                <TableCell>{album.genre || 'N/A'}</TableCell>
                <TableCell>
                  {album.release_date ? new Date(album.release_date).toLocaleDateString() : 'N/A'}
                </TableCell>
                <TableCell>{album.play_count}</TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => deleteAlbum(album.id)}
                    className="text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
