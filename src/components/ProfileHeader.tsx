import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Camera, Edit2, Check, X, MapPin, Globe, Share2, BadgeCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import defaultAvatar from '@/assets/default-avatar.png';
import ImageCropModal from '@/components/ImageCropModal';

interface ProfileHeaderProps {
  profileData: any;
  isOwnProfile: boolean;
  isFollowing?: boolean;
  onFollow?: () => void;
  onUnfollow?: () => void;
  followerCount?: number;
  followingCount?: number;
}

const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profileData,
  isOwnProfile,
  isFollowing,
  onFollow,
  onUnfollow,
  followerCount = 0,
  followingCount = 0
}) => {
  const { updateProfile, uploadImage } = useAuth();
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Crop state
  const [cropImageSrc, setCropImageSrc] = useState('');
  const [cropType, setCropType] = useState<'avatar' | 'cover'>('avatar');
  const [showCropModal, setShowCropModal] = useState(false);
  
  const [formData, setFormData] = useState({
    artist_name: profileData?.artist_name || '',
    user_handle: profileData?.user_handle || '',
    full_name: profileData?.full_name || '',
    label: profileData?.label || '',
    hometown: profileData?.hometown || '',
    website_link: profileData?.website_link || '',
    bio: profileData?.bio || '',
    instagram: profileData?.instagram || '',
    facebook: profileData?.facebook || '',
    youtube: profileData?.youtube || '',
    tiktok: profileData?.tiktok || ''
  });

  const handleSave = async () => {
    await updateProfile(formData);
    setEditing(false);
  };

  const handleCancel = () => {
    setFormData({
      artist_name: profileData?.artist_name || '',
      user_handle: profileData?.user_handle || '',
      full_name: profileData?.full_name || '',
      label: profileData?.label || '',
      hometown: profileData?.hometown || '',
      website_link: profileData?.website_link || '',
      bio: profileData?.bio || '',
      instagram: profileData?.instagram || '',
      facebook: profileData?.facebook || '',
      youtube: profileData?.youtube || '',
      tiktok: profileData?.tiktok || ''
    });
    setEditing(false);
  };

  const handleFileSelect = (file: File, type: 'avatar' | 'cover') => {
    const reader = new FileReader();
    reader.onload = () => {
      setCropImageSrc(reader.result as string);
      setCropType(type);
      setShowCropModal(true);
    };
    reader.readAsDataURL(file);
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    setUploading(true);
    const file = new File([croppedBlob], `${cropType}-${Date.now()}.jpg`, { type: 'image/jpeg' });
    const bucket = cropType === 'avatar' ? 'profile-images' : 'cover-images';
    const path = cropType === 'avatar' ? 'avatar' : 'cover';
    const { error, url } = await uploadImage(file, bucket, path);
    if (!error && url) {
      const updateField = cropType === 'avatar' ? 'avatar_url' : 'cover_image_url';
      await updateProfile({ [updateField]: url });
    }
    setUploading(false);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="relative">
      {/* Cover Image */}
      <div 
        className="h-44 relative overflow-hidden bg-gradient-to-br from-primary/30 via-primary/10 to-accent/20"
        style={profileData?.cover_image_url ? {
          backgroundImage: `url(${profileData.cover_image_url})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        } : {}}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background" />
        {isOwnProfile && (
          <Button
            onClick={() => coverInputRef.current?.click()}
            variant="ghost"
            size="icon"
            className="absolute top-3 right-3 z-10 h-8 w-8 rounded-full bg-background/40 backdrop-blur-md hover:bg-background/60"
            disabled={uploading}
          >
            <Camera className="h-3.5 w-3.5 text-foreground" />
          </Button>
        )}
        <input ref={coverInputRef} type="file" accept="image/*" className="hidden"
          onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFileSelect(file, 'cover'); }} />
      </div>

      {/* Profile Info Section */}
      <div className="px-4 -mt-14 relative z-10">
        {/* Avatar */}
        <div className="flex items-end gap-4 mb-3">
          <div className="relative flex-shrink-0">
            <Avatar className="h-24 w-24 border-[3px] border-background shadow-lg">
              <AvatarImage src={profileData?.avatar_url || defaultAvatar} />
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">
                {profileData?.artist_name?.[0] || profileData?.full_name?.[0] || 'U'}
              </AvatarFallback>
            </Avatar>
            {isOwnProfile && (
              <Button
                onClick={() => avatarInputRef.current?.click()}
                size="icon"
                className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-primary hover:bg-primary/90 border-2 border-background"
                disabled={uploading}
              >
                <Camera className="h-3 w-3 text-primary-foreground" />
              </Button>
            )}
            <input ref={avatarInputRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFileSelect(file, 'avatar'); }} />
          </div>

          {/* Action buttons beside avatar */}
          <div className="flex gap-2 pb-1 ml-auto">
            {isOwnProfile ? (
              editing ? (
                <>
                  <Button onClick={handleSave} size="sm" className="h-8 px-3 rounded-full bg-primary text-primary-foreground text-xs">
                    <Check className="h-3.5 w-3.5 mr-1" /> Save
                  </Button>
                  <Button onClick={handleCancel} variant="outline" size="sm" className="h-8 px-3 rounded-full text-xs">
                    <X className="h-3.5 w-3.5 mr-1" /> Cancel
                  </Button>
                </>
              ) : (
                <>
                  <Button onClick={() => setEditing(true)} variant="outline" size="sm" className="h-8 px-3 rounded-full text-xs border-border">
                    <Edit2 className="h-3.5 w-3.5 mr-1" /> Edit Profile
                  </Button>
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-full border-border">
                    <Share2 className="h-3.5 w-3.5" />
                  </Button>
                </>
              )
            ) : (
              <>
                <Button
                  onClick={isFollowing ? onUnfollow : onFollow}
                  size="sm"
                  className={`h-8 px-5 rounded-full text-xs font-medium ${
                    isFollowing 
                      ? 'bg-card hover:bg-muted text-foreground border border-border' 
                      : 'bg-primary hover:bg-primary/90 text-primary-foreground'
                  }`}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-full border-border">
                  <Share2 className="h-3.5 w-3.5" />
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Name & Info */}
        {editing ? (
          <div className="space-y-3 bg-card rounded-xl p-4 border border-border mb-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Artist Name</Label>
                <Input value={formData.artist_name} onChange={(e) => setFormData(prev => ({ ...prev, artist_name: e.target.value }))} className="mt-1 h-9 bg-background border-border text-sm" />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Handle</Label>
                <Input value={formData.user_handle} onChange={(e) => setFormData(prev => ({ ...prev, user_handle: e.target.value }))} className="mt-1 h-9 bg-background border-border text-sm" placeholder="@username" />
              </div>
            </div>
            <div>
              <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Bio</Label>
              <Textarea value={formData.bio} onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))} className="mt-1 bg-background border-border text-sm" rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Label</Label>
                <Input value={formData.label} onChange={(e) => setFormData(prev => ({ ...prev, label: e.target.value }))} className="mt-1 h-9 bg-background border-border text-sm" />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Location</Label>
                <Input value={formData.hometown} onChange={(e) => setFormData(prev => ({ ...prev, hometown: e.target.value }))} className="mt-1 h-9 bg-background border-border text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Instagram</Label>
                <Input value={formData.instagram} onChange={(e) => setFormData(prev => ({ ...prev, instagram: e.target.value }))} className="mt-1 h-9 bg-background border-border text-sm" placeholder="username" />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">TikTok</Label>
                <Input value={formData.tiktok} onChange={(e) => setFormData(prev => ({ ...prev, tiktok: e.target.value }))} className="mt-1 h-9 bg-background border-border text-sm" placeholder="username" />
              </div>
            </div>
            <div>
              <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Website</Label>
              <Input value={formData.website_link} onChange={(e) => setFormData(prev => ({ ...prev, website_link: e.target.value }))} className="mt-1 h-9 bg-background border-border text-sm" placeholder="https://" />
            </div>
          </div>
        ) : (
          <div className="mb-2">
            <h1 className="text-xl font-bold text-foreground leading-tight flex items-center gap-1.5">
              <span className="truncate">{profileData?.artist_name || profileData?.full_name || 'Music Artist'}</span>
              {profileData?.is_verified && (
                <BadgeCheck className="h-5 w-5 text-primary fill-primary/20 flex-shrink-0" aria-label="Verified" />
              )}
            </h1>
            {profileData?.user_handle && (
              <p className="text-muted-foreground text-xs mt-0.5">@{profileData.user_handle}</p>
            )}
            {profileData?.bio && (
              <p className="text-foreground/80 text-xs leading-relaxed mt-2 line-clamp-3">{profileData.bio}</p>
            )}
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              {profileData?.label && (
                <span className="inline-flex items-center text-[10px] text-primary font-medium bg-primary/10 px-2 py-0.5 rounded-full">
                  {profileData.label}
                </span>
              )}
              {profileData?.hometown && (
                <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                  <MapPin className="h-2.5 w-2.5" /> {profileData.hometown}
                </span>
              )}
              {profileData?.website_link && (
                <a href={profileData.website_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline">
                  <Globe className="h-2.5 w-2.5" /> Website
                </a>
              )}
            </div>
          </div>
        )}

        {/* Stats Row */}
        <div className="flex items-center gap-5 mb-3 py-2.5 border-y border-border/50">
          <div className="text-center">
            <div className="text-base font-bold text-foreground">{formatNumber(profileData?.total_plays || 0)}</div>
            <div className="text-[10px] text-muted-foreground">Plays</div>
          </div>
          <div className="text-center">
            <div className="text-base font-bold text-foreground">{formatNumber(profileData?.monthly_listeners || 0)}</div>
            <div className="text-[10px] text-muted-foreground">Listeners</div>
          </div>
          <div className="text-center">
            <div className="text-base font-bold text-foreground">{formatNumber(followerCount)}</div>
            <div className="text-[10px] text-muted-foreground">Followers</div>
          </div>
          <div className="text-center">
            <div className="text-base font-bold text-foreground">{formatNumber(followingCount)}</div>
            <div className="text-[10px] text-muted-foreground">Following</div>
          </div>
        </div>
      </div>

      {/* Crop Modal */}
      <ImageCropModal
        isOpen={showCropModal}
        onClose={() => setShowCropModal(false)}
        imageSrc={cropImageSrc}
        aspectRatio={cropType === 'avatar' ? 1 : 16 / 9}
        onCropComplete={handleCropComplete}
        title={cropType === 'avatar' ? 'Crop Profile Photo' : 'Crop Cover Photo'}
      />
    </div>
  );
};

export default ProfileHeader;
