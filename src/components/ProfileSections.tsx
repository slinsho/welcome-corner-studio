import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Play, Music, Heart, List, Users, ExternalLink, Trash2, MoreVertical, ChevronRight, Video, Zap } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import DeleteConfirmModal from './DeleteConfirmModal';
import defaultAvatar from '@/assets/default-avatar.png';

interface SocialLink { platform: string; url: string; }
interface Song { id: string; title: string; artist: string; cover_url?: string; play_count: number; audio_url?: string; }
interface Album { id: string; title: string; cover_url?: string; play_count: number; genre?: string; }
interface Playlist { id: string; name: string; cover_url?: string; song_count: number; }
interface UserType { id: string; artist_name?: string; full_name?: string; avatar_url?: string; }

interface LibTubeVideo { id: string; title?: string | null; caption?: string | null; thumbnail_url?: string | null; video_url?: string | null; duration?: number | null; view_count?: number | null; }

interface ProfileSectionsProps {
  profileData: any;
  socialLinks: SocialLink[];
  songs: Song[];
  albums: Album[];
  topTracks: Song[];
  playlists: Playlist[];
  likedSongs: Song[];
  followers: UserType[];
  following: UserType[];
  libtubeVideos?: LibTubeVideo[];
  libtubeShorts?: LibTubeVideo[];
  onDataUpdate: () => void;
}

// Song card for 2-column grid
const SongCard: React.FC<{ song: Song; isOwner?: boolean; onDelete?: () => void }> = ({ song, isOwner = false, onDelete }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleDelete = async () => {
    if (!user) return;
    try {
      setDeleteLoading(true);
      const { error } = await supabase.from('songs').delete().eq('id', song.id);
      if (error) throw error;
      toast({ title: "Success", description: "Song deleted successfully." });
      onDelete?.();
      setShowDeleteModal(false);
    } catch (error) {
      console.error('Error deleting song:', error);
      toast({ title: "Error", description: "Failed to delete song.", variant: "destructive" });
    } finally {
      setDeleteLoading(false);
    }
  };

  const formatPlays = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  return (
    <>
      <div
        className="cursor-pointer touch-feedback group"
        onClick={() => navigate(`/song/${song.id}`)}
      >
        <div className="relative mb-1.5 overflow-hidden rounded-xl">
          <img src={song.cover_url || '/placeholder.svg'} alt={song.title} className="w-full aspect-square object-cover" />
          <div className="absolute inset-0 bg-background/60 opacity-0 group-hover:opacity-100 transition-smooth flex items-center justify-center rounded-xl">
            <div className="h-9 w-9 rounded-full bg-primary flex items-center justify-center">
              <Play className="h-4 w-4 text-primary-foreground ml-0.5" />
            </div>
          </div>
          {isOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="absolute top-1.5 right-1.5 h-6 w-6 bg-background/60 backdrop-blur-sm opacity-0 group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                  <MoreVertical className="h-3 w-3 text-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-card border-border" align="end">
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setShowDeleteModal(true); }} className="text-destructive cursor-pointer text-xs">
                  <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        <h4 className="font-medium text-xs text-foreground truncate">{song.title}</h4>
        <p className="text-[10px] text-muted-foreground truncate">{song.artist} · {formatPlays(song.play_count)} plays</p>
      </div>
      <DeleteConfirmModal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} onConfirm={handleDelete}
        title="Delete Song" description={`Are you sure you want to delete "${song.title}"? This action cannot be undone.`} loading={deleteLoading} />
    </>
  );
};

// Grid card for albums/playlists
const MediaCard: React.FC<{ title: string; subtitle: string; imageUrl?: string; onClick: () => void; isOwner?: boolean; onDelete?: () => void; deleteTitle?: string }> = ({
  title, subtitle, imageUrl, onClick, isOwner = false, onDelete, deleteTitle
}) => {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  return (
    <>
      <div className="cursor-pointer touch-feedback group" onClick={onClick}>
        <div className="relative mb-1.5 overflow-hidden rounded-lg">
          <img src={imageUrl || '/placeholder.svg'} alt={title} className="w-full aspect-square object-cover" />
          <div className="absolute inset-0 bg-background/60 opacity-0 group-hover:opacity-100 transition-smooth flex items-center justify-center rounded-lg">
            <div className="h-9 w-9 rounded-full bg-primary flex items-center justify-center">
              <Play className="h-4 w-4 text-primary-foreground ml-0.5" />
            </div>
          </div>
          {isOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="absolute top-1.5 right-1.5 h-6 w-6 bg-background/60 backdrop-blur-sm opacity-0 group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                  <MoreVertical className="h-3 w-3 text-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-card border-border" align="end">
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setShowDeleteModal(true); }} className="text-destructive cursor-pointer text-xs">
                  <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        <h4 className="font-medium text-xs text-foreground truncate">{title}</h4>
        <p className="text-[10px] text-muted-foreground truncate">{subtitle}</p>
      </div>
      {isOwner && (
        <DeleteConfirmModal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)}
          onConfirm={async () => { setDeleteLoading(true); await onDelete?.(); setDeleteLoading(false); setShowDeleteModal(false); }}
          title={deleteTitle || "Delete"} description={`Are you sure you want to delete "${title}"? This action cannot be undone.`} loading={deleteLoading} />
      )}
    </>
  );
};

const UserCard: React.FC<{ user: UserType }> = ({ user }) => {
  const navigate = useNavigate();
  return (
    <div
      className="flex flex-col items-center gap-1.5 cursor-pointer touch-feedback flex-shrink-0 w-20"
      onClick={() => navigate(`/profile/${user.id}`)}
    >
      <Avatar className="h-14 w-14 border-2 border-border">
        <AvatarImage src={user.avatar_url || defaultAvatar} />
        <AvatarFallback className="bg-primary text-primary-foreground text-sm font-bold">
          {user.artist_name?.[0] || user.full_name?.[0] || 'U'}
        </AvatarFallback>
      </Avatar>
      <span className="text-[10px] font-medium text-foreground text-center truncate w-full">
        {user.artist_name || user.full_name || 'User'}
      </span>
    </div>
  );
};

const EmptyState: React.FC<{ icon: React.ElementType; message: string }> = ({ icon: Icon, message }) => (
  <div className="py-10 text-center">
    <Icon className="h-10 w-10 text-muted-foreground/30 mx-auto mb-2" />
    <p className="text-xs text-muted-foreground">{message}</p>
  </div>
);

const ProfileSections: React.FC<ProfileSectionsProps> = ({
  profileData, socialLinks, songs, albums, topTracks, playlists, likedSongs, followers, following, libtubeVideos = [], libtubeShorts = [], onDataUpdate
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const isOwner = user?.id === profileData?.id;
  const profileId = profileData?.id || user?.id;

  const handleDeleteAlbum = async (albumId: string) => {
    const { error } = await supabase.from('albums').delete().eq('id', albumId);
    if (error) { toast({ title: "Error", description: "Failed to delete album.", variant: "destructive" }); return; }
    toast({ title: "Success", description: "Album deleted." });
    onDataUpdate();
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    const { error } = await supabase.from('playlists').delete().eq('id', playlistId);
    if (error) { toast({ title: "Error", description: "Failed to delete playlist.", variant: "destructive" }); return; }
    toast({ title: "Success", description: "Playlist deleted." });
    onDataUpdate();
  };

  return (
    <div className="px-4">
      {/* Social Links */}
      {socialLinks.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {socialLinks.map((link, i) => (
            <button key={i} onClick={() => window.open(link.url, '_blank')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-muted text-xs text-foreground hover:bg-primary/10 hover:text-primary transition-smooth">
              <ExternalLink className="h-2.5 w-2.5" /> {link.platform}
            </button>
          ))}
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="music" className="w-full">
        <TabsList className="w-full h-9 bg-transparent border-b border-border rounded-none p-0 mb-4 gap-0">
          {(['music', 'playlists', ...(profileData?.is_verified ? ['videos', 'shorts'] : []), 'likes', 'social'] as const).map(tab => (
            <TabsTrigger key={tab} value={tab}
              className="flex-1 rounded-none border-b-2 border-transparent text-xs font-medium capitalize h-9
                data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:bg-transparent
                data-[state=active]:shadow-none text-muted-foreground hover:text-foreground"
            >
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Music Tab - 2 column grid */}
        <TabsContent value="music" className="space-y-5 mt-0">
          {/* Top Tracks as 2-col grid */}
          {topTracks.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-foreground mb-2">Popular</h3>
              <div className="grid grid-cols-2 gap-3">
                {topTracks.slice(0, 6).map((song) => (
                  <SongCard key={song.id} song={song} isOwner={isOwner} onDelete={onDataUpdate} />
                ))}
              </div>
            </div>
          )}

          {/* Albums as grid */}
          {albums.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-foreground mb-2">Albums</h3>
              <div className="grid grid-cols-2 gap-3">
                {albums.map(album => (
                  <MediaCard key={album.id} title={album.title} subtitle={album.genre || 'Album'}
                    imageUrl={album.cover_url} onClick={() => navigate(`/album/${album.id}`)}
                    isOwner={isOwner} onDelete={() => handleDeleteAlbum(album.id)} deleteTitle="Delete Album" />
                ))}
              </div>
            </div>
          )}

          {/* All Songs */}
          {songs.length > 0 && songs.length > topTracks.length && (
            <div>
              <h3 className="text-sm font-bold text-foreground mb-2">All Songs</h3>
              <div className="grid grid-cols-2 gap-3">
                {songs.map((song) => (
                  <SongCard key={song.id} song={song} isOwner={isOwner} onDelete={onDataUpdate} />
                ))}
              </div>
            </div>
          )}

          {songs.length === 0 && albums.length === 0 && (
            <EmptyState icon={Music} message="No music uploaded yet" />
          )}
        </TabsContent>

        {/* Playlists Tab */}
        <TabsContent value="playlists" className="mt-0">
          {playlists.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {playlists.map(playlist => (
                <MediaCard key={playlist.id} title={playlist.name} subtitle={`${playlist.song_count} songs`}
                  imageUrl={playlist.cover_url} onClick={() => navigate(`/playlist/${playlist.id}`)}
                  isOwner={isOwner} onDelete={() => handleDeletePlaylist(playlist.id)} deleteTitle="Delete Playlist" />
              ))}
            </div>
          ) : (
            <EmptyState icon={List} message="No playlists created yet" />
          )}
        </TabsContent>

        {/* Lib-Tube Videos Tab — verified creators only */}
        {profileData?.is_verified && (
          <TabsContent value="videos" className="mt-0">
            {libtubeVideos.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {libtubeVideos.map(v => (
                  <button
                    key={v.id}
                    onClick={() => navigate(`/libtube/${v.id}`)}
                    className="text-left bg-card rounded-lg overflow-hidden border border-border/20 active:scale-[0.98] transition"
                  >
                    <div className="aspect-video bg-muted relative">
                      {v.thumbnail_url ? (
                        <img src={v.thumbnail_url} alt={v.title || 'video'} className="w-full h-full object-cover" loading="lazy" />
                      ) : v.video_url ? (
                        <video src={`${v.video_url}#t=0.1`} className="w-full h-full object-cover" preload="metadata" muted playsInline />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center"><Video className="h-6 w-6 text-muted-foreground/40" /></div>
                      )}
                      {!!v.duration && (
                        <span className="absolute bottom-1 right-1 text-[10px] font-semibold bg-black/70 text-white px-1.5 py-0.5 rounded">
                          {Math.floor((v.duration || 0) / 60)}:{String(Math.floor((v.duration || 0) % 60)).padStart(2,'0')}
                        </span>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="text-xs font-semibold line-clamp-2">{v.title || v.caption || 'Untitled'}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{v.view_count || 0} views</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState icon={Video} message="No Lib-Tube videos yet" />
            )}
          </TabsContent>
        )}

        {/* Lib-Tube Shorts Tab — verified creators only */}
        {profileData?.is_verified && (
          <TabsContent value="shorts" className="mt-0">
            {libtubeShorts.length > 0 ? (
              <div className="grid grid-cols-3 gap-1.5">
                {libtubeShorts.map(v => (
                  <button
                    key={v.id}
                    onClick={() => navigate(`/libtube/shorts?start=${v.id}`)}
                    className="relative aspect-[9/16] bg-black rounded-lg overflow-hidden active:scale-[0.98] transition"
                  >
                    {v.thumbnail_url ? (
                      <img src={v.thumbnail_url} alt={v.title || 'short'} className="w-full h-full object-cover" loading="lazy" />
                    ) : v.video_url ? (
                      <video src={`${v.video_url}#t=0.1`} className="w-full h-full object-cover" preload="metadata" muted playsInline />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center"><Zap className="h-5 w-5 text-white/40" /></div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent">
                      <div className="flex items-center gap-1 text-[10px] font-semibold text-white">
                        <Play className="h-2.5 w-2.5 fill-current" />
                        {(v.view_count || 0) >= 1000 ? `${((v.view_count || 0)/1000).toFixed(1)}K` : v.view_count || 0}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState icon={Zap} message="No Shorts yet" />
            )}
          </TabsContent>
        )}

        {/* Likes Tab - 2 column grid */}
        <TabsContent value="likes" className="mt-0">
          {likedSongs.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {likedSongs.map((song) => (
                <SongCard key={song.id} song={song} />
              ))}
            </div>
          ) : (
            <EmptyState icon={Heart} message="No liked songs yet" />
          )}
        </TabsContent>

        {/* Social Tab - horizontal scroll with See All */}
        <TabsContent value="social" className="space-y-5 mt-0">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-foreground">Followers ({followers.length})</h3>
              {followers.length > 0 && (
                <button
                  onClick={() => navigate(`/profile/${profileId}/followers`)}
                  className="text-xs text-primary font-medium flex items-center gap-0.5 hover:underline"
                >
                  See All <ChevronRight className="h-3 w-3" />
                </button>
              )}
            </div>
            {followers.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
                {followers.map(u => <UserCard key={u.id} user={u} />)}
              </div>
            ) : (
              <EmptyState icon={Users} message="No followers yet" />
            )}
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-foreground">Following ({following.length})</h3>
              {following.length > 0 && (
                <button
                  onClick={() => navigate(`/profile/${profileId}/following`)}
                  className="text-xs text-primary font-medium flex items-center gap-0.5 hover:underline"
                >
                  See All <ChevronRight className="h-3 w-3" />
                </button>
              )}
            </div>
            {following.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
                {following.map(u => <UserCard key={u.id} user={u} />)}
              </div>
            ) : (
              <EmptyState icon={Users} message="Not following anyone yet" />
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ProfileSections;
