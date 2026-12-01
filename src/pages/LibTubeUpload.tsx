import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowLeft, Loader2, Upload, X, Video, ImageIcon, Wand2, FolderOpen,
  Cloud, Pencil, Plus, ChevronDown, Globe, Users2, Lock, DollarSign,
  Megaphone, Calendar as CalIcon, Clock, Settings2, BookmarkIcon, Music2,
} from 'lucide-react';
import * as tus from 'tus-js-client';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { captureFirstFrame } from '@/lib/videoThumbnail';

const MAX_DURATION = 8 * 60;
const REEL_THRESHOLD = 60;
const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024;
const MAX_THUMBNAIL_SIZE_BYTES = 10 * 1024 * 1024;
const SUPABASE_URL = 'https://xhymbtongozyfnrxrgzk.supabase.co';

const formatMB = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
const isVideoFile = (file: File) => {
  const ext = file.name.split('.').pop()?.toLowerCase();
  return file.type.startsWith('video/') || ['mp4', 'mov', 'm4v', 'webm', 'mkv'].includes(ext || '');
};

const uploadResumable = (file: File, bucket: string, objectPath: string, token: string, onProgress: (pct: number) => void): Promise<string> =>
  new Promise((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint: `${SUPABASE_URL}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: { authorization: `Bearer ${token}`, 'x-upsert': 'true' },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      metadata: { bucketName: bucket, objectName: objectPath, contentType: file.type || 'video/mp4', cacheControl: '3600' },
      chunkSize: 6 * 1024 * 1024,
      onError: (err) => reject(err),
      onProgress: (sent, total) => onProgress(Math.round((sent / total) * 100)),
      onSuccess: () => resolve(objectPath),
    });
    upload.start();
  });

const CATEGORIES = ['Music', 'Podcasts', 'Comedy', 'Sports', 'Vlog', 'Education', 'News'];
const LANGUAGES = ['English', 'French', 'Swahili', 'Koloqua'];

export default function LibTubeUpload() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();

  // Mode
  const [mode, setMode] = useState<'video' | 'short'>('video');
  // Video
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  // Thumbnail
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbPreview, setThumbPreview] = useState<string | null>(null);
  // Info
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>(['Afrobeats', 'Music', 'Liberia', 'Hip Hop']);
  const [tagInput, setTagInput] = useState('');
  const [category, setCategory] = useState('Music');
  const [language, setLanguage] = useState('English');
  // Visibility
  const [visibility, setVisibility] = useState<'public' | 'followers' | 'private'>('public');
  // Monetization
  const [enableTips, setEnableTips] = useState(true);
  const [enableAds, setEnableAds] = useState(true);
  // Schedule
  const [scheduleMode, setScheduleMode] = useState<'now' | 'later'>('now');
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  // Upload state
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [compressing, setCompressing] = useState(false);
  const [compressProgress, setCompressProgress] = useState(0);
  const [compressStatus, setCompressStatus] = useState<string>('');
  const [drafts] = useState(3);
  const ffmpegRef = useRef<FFmpeg | null>(null);

  useEffect(() => {
    if (!user) navigate('/login');
    else if (profile && !profile.is_verified) navigate('/creator/verify');
  }, [user, profile, navigate]);

  useEffect(() => () => {
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    if (thumbPreview) URL.revokeObjectURL(thumbPreview);
  }, [videoPreview, thumbPreview]);

  const loadFFmpeg = async (onStatus: (s: string) => void) => {
    if (ffmpegRef.current) return ffmpegRef.current;
    onStatus('Loading compressor (one-time ~30MB download)…');
    const ffmpeg = new FFmpeg();
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
    try {
      const [coreURL, wasmURL] = await Promise.all([
        toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      ]);
      await ffmpeg.load({ coreURL, wasmURL });
    } catch {
      const altBase = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd';
      const [coreURL, wasmURL] = await Promise.all([
        toBlobURL(`${altBase}/ffmpeg-core.js`, 'text/javascript'),
        toBlobURL(`${altBase}/ffmpeg-core.wasm`, 'application/wasm'),
      ]);
      await ffmpeg.load({ coreURL, wasmURL });
    }
    ffmpegRef.current = ffmpeg;
    return ffmpeg;
  };

  const compressVideo = async () => {
    if (!videoFile) return;
    setCompressing(true); setCompressProgress(0); setCompressStatus('Preparing…');
    const originalSize = videoFile.size;
    const originalName = videoFile.name;
    try {
      const ffmpeg = await loadFFmpeg(setCompressStatus);
      const inputName = 'input.' + (originalName.split('.').pop() || 'mp4');
      const outputName = 'output.mp4';
      await ffmpeg.writeFile(inputName, await fetchFile(videoFile));
      const VIDEO_KBPS = 700, AUDIO_KBPS = 80;
      setCompressStatus(`Optimizing for smooth streaming (480p, ~${VIDEO_KBPS}kbps)…`);
      const progHandler = ({ progress }: { progress: number }) => {
        if (!isFinite(progress) || progress < 0) return;
        setCompressProgress(Math.min(99, Math.max(1, Math.round(progress * 100))));
      };
      ffmpeg.on('progress', progHandler);
      await ffmpeg.exec([
        '-i', inputName, '-c:v', 'libx264', '-preset', 'ultrafast',
        '-profile:v', 'baseline', '-level', '3.1', '-pix_fmt', 'yuv420p',
        '-b:v', `${VIDEO_KBPS}k`, '-maxrate', `${VIDEO_KBPS}k`, '-bufsize', `${VIDEO_KBPS * 2}k`,
        '-vf', 'scale=-2:480', '-r', '24', '-g', '48',
        '-c:a', 'aac', '-b:a', `${AUDIO_KBPS}k`, '-ac', '2', '-ar', '44100',
        '-movflags', '+faststart', outputName,
      ]);
      ffmpeg.off('progress', progHandler);
      const data = await ffmpeg.readFile(outputName) as Uint8Array;
      const blob = new Blob([data.buffer as ArrayBuffer], { type: 'video/mp4' });
      const compressed = new File([blob], originalName.replace(/\.[^.]+$/, '') + '-compressed.mp4', { type: 'video/mp4' });
      try { await ffmpeg.deleteFile(inputName); await ffmpeg.deleteFile(outputName); } catch {}
      if (videoPreview) URL.revokeObjectURL(videoPreview);
      setVideoFile(compressed);
      setVideoPreview(URL.createObjectURL(compressed));
      setCompressProgress(100);
      toast({ title: 'Compression complete', description: `New size: ${formatMB(compressed.size)} (was ${formatMB(originalSize)})` });
    } catch (e: any) {
      toast({ title: 'Compression failed', description: e?.message || 'Try Chrome/Edge on desktop.', variant: 'destructive' });
    } finally {
      setCompressing(false);
    }
  };

  const onVideoChange = (f: File | null) => {
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    setVideoFile(f); setVideoPreview(null); setDuration(null);
    if (!f) return;
    if (!isVideoFile(f)) {
      setVideoFile(null);
      toast({ title: 'Choose a video file', description: 'MP4, MOV, MKV, or WebM only.', variant: 'destructive' });
      return;
    }
    const url = URL.createObjectURL(f);
    setVideoPreview(url);
    const el = document.createElement('video');
    el.preload = 'metadata';
    el.onloadedmetadata = () => setDuration(Math.floor(el.duration));
    el.src = url;
  };

  const onThumbChange = (f: File | null) => {
    if (thumbPreview) URL.revokeObjectURL(thumbPreview);
    if (f && f.size > MAX_THUMBNAIL_SIZE_BYTES) {
      setThumbFile(null); setThumbPreview(null);
      toast({ title: 'Thumbnail too large', description: `Under ${formatMB(MAX_THUMBNAIL_SIZE_BYTES)}.`, variant: 'destructive' });
      return;
    }
    setThumbFile(f);
    setThumbPreview(f ? URL.createObjectURL(f) : null);
  };

  const addTag = () => {
    const v = tagInput.trim();
    if (!v || tags.includes(v) || tags.length >= 8) return;
    setTags([...tags, v]); setTagInput('');
  };
  const removeTag = (t: string) => setTags(tags.filter(x => x !== t));

  const submit = async () => {
    if (!user || !videoFile) return toast({ title: 'Pick a video', variant: 'destructive' });
    if (!title.trim()) return toast({ title: 'Add a title', variant: 'destructive' });
    if (videoFile.size > MAX_VIDEO_SIZE_BYTES) {
      return toast({ title: 'Video is over the 50MB limit', description: `${formatMB(videoFile.size)}. Compress it.`, variant: 'destructive' });
    }
    if (mode === 'short' && duration && duration > REEL_THRESHOLD) {
      return toast({ title: 'Shorts must be 60 seconds or less', variant: 'destructive' });
    }
    if (mode === 'video' && duration && duration > MAX_DURATION) return toast({ title: 'Max 8 minutes', variant: 'destructive' });

    setSubmitting(true); setProgress(0);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) throw new Error('Not authenticated');
      const ext = videoFile.name.split('.').pop()?.toLowerCase() || 'mp4';
      const uploadFile = videoFile.type === 'video/mp4' || ext === 'mp4'
        ? new File([videoFile], videoFile.name.replace(/\.[^.]+$/, '') + '.mp4', { type: 'video/mp4' })
        : videoFile;
      const uploadExt = uploadFile.name.split('.').pop()?.toLowerCase() || ext;
      const path = `${user.id}/${Date.now()}.${uploadExt}`;
      await uploadResumable(uploadFile, 'videos', path, token, setProgress);
      const videoUrl = supabase.storage.from('videos').getPublicUrl(path).data.publicUrl;

      let thumbnailUrl: string | null = null;
      let thumbToUpload: File | null = thumbFile;
      if (!thumbToUpload) {
        try { thumbToUpload = await captureFirstFrame(uploadFile); } catch {}
      }
      if (thumbToUpload) {
        const tExt = thumbToUpload.name.split('.').pop() || 'jpg';
        const tPath = `${user.id}/thumb-${Date.now()}.${tExt}`;
        const { error: tErr } = await supabase.storage.from('videos').upload(tPath, thumbToUpload, { upsert: true });
        if (!tErr) thumbnailUrl = supabase.storage.from('videos').getPublicUrl(tPath).data.publicUrl;
      }

      const isShort = mode === 'short';
      // Shorts and long-form both live under Lib-Tube (is_libtube=true) so they're permanent.
      // Only true reels (from the Reels flow) get auto-deleted after 24h.
      const isLibtube = true;
      const descWithTags = tags.length
        ? `${description.trim()}\n\n${tags.map(t => '#' + t.replace(/\s+/g, '')).join(' ')}`.trim()
        : description.trim();

      const { error: insErr } = await supabase.from('video_posts').insert({
        user_id: user.id,
        video_url: videoUrl,
        thumbnail_url: thumbnailUrl,
        title: title.trim(),
        description: descWithTags || null,
        caption: title.trim(),
        duration: duration || 0,
        is_libtube: isLibtube,
        is_short: isShort,
      } as any);
      if (insErr) throw insErr;

      toast({
        title: isShort ? 'Posted to Lib-Tube Shorts' : 'Posted to Lib-Tube',
        description: isShort ? 'Your Short is live in the Shorts feed.' : 'Your video is live.',
      });
      navigate(isShort ? '/libtube/shorts' : '/libtube');
    } catch (e: any) {
      toast({ title: 'Upload failed', description: e?.message || 'Try a smaller file.', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const saveDraft = () => toast({ title: 'Draft saved', description: 'Come back anytime to finish.' });
  const canSubmit = !submitting && !!videoFile && !!title.trim() && videoFile.size <= MAX_VIDEO_SIZE_BYTES && !(duration !== null && duration > MAX_DURATION);

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background border-b border-border/20 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full flex items-center justify-center active:scale-95" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-extrabold tracking-tight leading-none">Upload Studio</h1>
          <p className="text-[11px] text-muted-foreground mt-0.5">Share your videos and shorts with millions of listeners.</p>
        </div>
        <button className="flex items-center gap-1.5 h-9 px-3 rounded-full border border-border/60 text-xs font-semibold">
          <FolderOpen className="h-3.5 w-3.5" /> Drafts ({drafts})
        </button>
      </div>

      <div className="px-4 py-5 space-y-5 max-w-2xl mx-auto">
        {/* Mode tabs */}
        <div className="grid grid-cols-2 gap-3">
          {(['video', 'short'] as const).map(m => {
            const active = mode === m;
            const isVid = m === 'video';
            return (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`relative p-4 rounded-2xl text-left transition ${
                  active ? 'bg-primary/10 border-2 border-primary' : 'bg-card border-2 border-border/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                    {isVid ? <Video className="h-5 w-5" /> : <Music2 className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold">{isVid ? 'Upload Video' : 'Upload Short'}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {isVid ? 'Landscape or vertical videos up to 4K.' : 'Vertical videos under 60 seconds.'}
                    </p>
                  </div>
                  <div className={`absolute top-3 right-3 w-5 h-5 rounded-full flex items-center justify-center border-2 ${active ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60'}`}>
                    {active && <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current"><path d="M9 16.17 4.83 12l-1.42 1.41L9 19l12-12-1.41-1.41z" /></svg>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Drag & Drop */}
        {!videoFile ? (
          <label className="block group">
            <div className="rounded-2xl border-2 border-dashed border-border/60 bg-card/40 py-12 px-6 text-center cursor-pointer hover:border-primary/60 hover:bg-primary/5 transition">
              <div className="w-14 h-14 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <Cloud className="h-6 w-6 text-primary" />
              </div>
              <p className="text-lg font-extrabold">Drag & Drop</p>
              <div className="my-2 flex items-center gap-2 justify-center">
                <span className="h-px w-8 bg-border" />
                <span className="text-xs text-muted-foreground">or</span>
                <span className="h-px w-8 bg-border" />
              </div>
              <p className="text-sm font-bold text-primary">Browse Files</p>
              <p className="text-[11px] text-muted-foreground mt-3">MP4 · MOV · MKV</p>
              <p className="text-[11px] text-muted-foreground">Maximum 2 GB</p>
              <div className="mt-4 inline-flex items-center gap-2 h-10 px-5 rounded-full border border-primary/60 text-primary text-sm font-bold">
                <FolderOpen className="h-4 w-4" /> Choose Video
              </div>
              <input type="file" accept="video/*" className="hidden" onChange={(e) => onVideoChange(e.target.files?.[0] || null)} />
            </div>
          </label>
        ) : (
          <div className="rounded-2xl overflow-hidden border border-border/40 bg-black relative shadow-sm">
            <video src={videoPreview!} controls playsInline className="w-full aspect-video object-contain bg-black" />
            <button onClick={() => onVideoChange(null)} className="absolute top-2 right-2 h-8 w-8 rounded-full bg-background/80 hover:bg-background flex items-center justify-center backdrop-blur" aria-label="Remove">
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center justify-between px-3 py-2.5 bg-card text-xs border-t border-border/40">
              <span className="flex items-center gap-2 truncate min-w-0">
                <Video className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                <span className="truncate font-medium">{videoFile.name}</span>
              </span>
              <span className="text-muted-foreground whitespace-nowrap ml-2 tabular-nums">
                {duration ? `${duration}s` : '—'} · {(videoFile.size / (1024 * 1024)).toFixed(1)}MB
              </span>
            </div>
          </div>
        )}

        {videoFile && videoFile.size > MAX_VIDEO_SIZE_BYTES && (
          <div className="p-3 rounded-xl border border-destructive/40 bg-destructive/5 space-y-2">
            <p className="text-xs text-destructive">Video is {formatMB(videoFile.size)} — over {formatMB(MAX_VIDEO_SIZE_BYTES)}. Optimize it.</p>
            {compressing ? (
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span className="truncate pr-2">{compressStatus || 'Optimizing…'}</span>
                  <span>{compressProgress}%</span>
                </div>
                <Progress value={compressProgress} className="h-2" />
              </div>
            ) : (
              <Button onClick={compressVideo} size="sm" variant="secondary" className="w-full">
                <Wand2 className="h-4 w-4 mr-2" /> Optimize for smooth streaming (480p)
              </Button>
            )}
          </div>
        )}

        {/* Thumbnail card */}
        <Section title="Thumbnail">
          <div className="flex gap-3">
            <label className="relative w-32 aspect-video rounded-xl overflow-hidden bg-card border border-border/40 cursor-pointer flex-shrink-0 group">
              {thumbPreview ? (
                <>
                  <img src={thumbPreview} alt="thumbnail" className="w-full h-full object-cover" />
                  <div className="absolute top-1.5 right-1.5 w-7 h-7 rounded-md bg-background/80 flex items-center justify-center backdrop-blur">
                    <Pencil className="h-3.5 w-3.5" />
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <ImageIcon className="h-6 w-6" />
                </div>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => onThumbChange(e.target.files?.[0] || null)} />
            </label>
            <div className="flex-1 min-w-0 flex flex-col justify-center gap-2">
              <label className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-border/60 cursor-pointer text-sm font-semibold w-fit">
                <Upload className="h-4 w-4 text-primary" /> Upload Image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => onThumbChange(e.target.files?.[0] || null)} />
              </label>
              <p className="text-[11px] text-muted-foreground">Recommended size<br />1280 × 720 (16:9)</p>
            </div>
          </div>
        </Section>

        {/* Video information */}
        <Section title="Video information">
          <div className="space-y-3">
            <FloatField label="Title (required)" required>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Enter your title..." className="border-0 px-0 bg-transparent h-8 focus-visible:ring-0" />
              <span className="absolute right-3 bottom-2 text-[11px] text-muted-foreground tabular-nums">{title.length}/100</span>
            </FloatField>
            <FloatField label="Description">
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} rows={3} placeholder="Tell viewers about this video..." className="border-0 px-0 bg-transparent resize-none focus-visible:ring-0" />
              <span className="absolute right-3 bottom-2 text-[11px] text-muted-foreground tabular-nums">{description.length}/5000</span>
            </FloatField>
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2">Tags</p>
              <div className="flex flex-wrap gap-2 items-center">
                {tags.map(t => (
                  <span key={t} className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-card border border-border/60 text-xs font-semibold">
                    {t}
                    <button onClick={() => removeTag(t)} aria-label={`Remove ${t}`}><X className="h-3 w-3" /></button>
                  </span>
                ))}
                <div className="inline-flex items-center h-8 rounded-full border border-border/60 overflow-hidden">
                  {tagInput && (
                    <input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                      className="bg-transparent outline-none text-xs px-3 w-24"
                      placeholder="tag"
                      autoFocus
                    />
                  )}
                  <button
                    onClick={() => tagInput ? addTag() : setTagInput(' ')}
                    className="w-8 h-8 flex items-center justify-center"
                    aria-label="Add tag"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SelectField icon={<Music2 className="h-4 w-4" />} label="Category" value={category} options={CATEGORIES} onChange={setCategory} />
              <SelectField icon={<Globe className="h-4 w-4" />} label="Language" value={language} options={LANGUAGES} onChange={setLanguage} />
            </div>
          </div>
        </Section>

        {/* Visibility */}
        <Section title="Visibility">
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'public', icon: Globe, label: 'Public', sub: 'Anyone can watch and discover' },
              { id: 'followers', icon: Users2, label: 'Followers Only', sub: 'Only your followers can watch' },
              { id: 'private', icon: Lock, label: 'Private', sub: 'Only you and people you choose' },
            ] as const).map(v => {
              const active = visibility === v.id;
              const Ic = v.icon;
              return (
                <button
                  key={v.id}
                  onClick={() => setVisibility(v.id)}
                  className={`p-3 rounded-xl text-left transition ${active ? 'bg-primary/10 border-2 border-primary' : 'bg-card border-2 border-border/40'}`}
                >
                  <Ic className={`h-4 w-4 mb-2 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                  <p className="text-xs font-extrabold">{v.label}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{v.sub}</p>
                </button>
              );
            })}
          </div>
        </Section>

        {/* Monetization */}
        <Section title="Monetization">
          <div className="flex gap-3">
            <div className="flex-1 space-y-3">
              <ToggleRow
                icon={<DollarSign className="h-4 w-4 text-primary" />}
                title="Enable Tips"
                sub="Allow Xenco Coin Support"
                checked={enableTips}
                onChange={setEnableTips}
              />
              <ToggleRow
                icon={<Megaphone className="h-4 w-4 text-primary" />}
                title="Enable Ads"
                sub="Monetize with ads on this video"
                checked={enableAds}
                onChange={setEnableAds}
              />
            </div>
            <div className="w-32 flex-shrink-0 p-3 rounded-xl border border-primary/60 text-center">
              <p className="text-[10px] font-semibold text-muted-foreground">Estimated Earnings</p>
              <p className="text-xl font-extrabold text-primary mt-1">0 XC</p>
              <p className="text-[10px] text-muted-foreground">Per 1K views</p>
            </div>
          </div>
        </Section>

        {/* Schedule */}
        <Section title="Schedule">
          <div className="space-y-3">
            {(['now', 'later'] as const).map(m => {
              const active = scheduleMode === m;
              return (
                <div key={m} className="flex items-center gap-3">
                  <button
                    onClick={() => setScheduleMode(m)}
                    className={`w-5 h-5 rounded-full flex items-center justify-center border-2 flex-shrink-0 ${active ? 'border-primary' : 'border-border/60'}`}
                    aria-label={m}
                  >
                    {active && <span className="w-2.5 h-2.5 rounded-full bg-primary" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold">{m === 'now' ? 'Publish Now' : 'Schedule'}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {m === 'now' ? 'Publish this video immediately' : 'Select a date and time to publish'}
                    </p>
                  </div>
                  {m === 'later' && (
                    <div className="flex gap-2 flex-shrink-0">
                      <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-border/60 text-xs cursor-pointer">
                        <CalIcon className="h-3.5 w-3.5" />
                        <input type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} className="bg-transparent outline-none text-xs" />
                      </label>
                      <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-border/60 text-xs cursor-pointer">
                        <Clock className="h-3.5 w-3.5" />
                        <input type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} className="bg-transparent outline-none text-xs" />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Section>

        {/* Advanced */}
        <button
          onClick={() => setShowAdvanced(s => !s)}
          className="w-full p-4 rounded-2xl bg-card border border-border/40 flex items-center gap-3 text-left"
        >
          <Settings2 className="h-4 w-4 text-muted-foreground" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-extrabold">Advanced Options</p>
            <p className="text-[11px] text-muted-foreground">Comments, downloads, notifications, age restriction and more</p>
          </div>
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition ${showAdvanced ? 'rotate-180' : ''}`} />
        </button>
        {showAdvanced && (
          <div className="p-4 rounded-2xl bg-card border border-border/40 space-y-3">
            <ToggleRow title="Allow comments" sub="Viewers can comment on this video" checked onChange={() => {}} />
            <ToggleRow title="Allow downloads" sub="Let viewers save this video" checked={false} onChange={() => {}} />
            <ToggleRow title="Notify subscribers" sub="Send a push when this publishes" checked onChange={() => {}} />
            <ToggleRow title="Age restriction (18+)" sub="Restrict this content to adults" checked={false} onChange={() => {}} />
          </div>
        )}

        {submitting && (
          <div className="p-4 rounded-2xl bg-card border border-border/30 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold">Uploading video…</span>
              <span className="text-muted-foreground tabular-nums">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-[11px] text-muted-foreground">Keep this page open until upload completes.</p>
          </div>
        )}
      </div>

      {/* Sticky action bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur border-t border-border/30 px-4 py-3 flex gap-3">
        <button onClick={saveDraft} className="flex-1 h-12 rounded-full border border-primary/60 text-primary text-sm font-bold flex items-center justify-center gap-2 active:scale-95">
          <BookmarkIcon className="h-4 w-4" /> Save Draft
        </button>
        <button
          onClick={submit}
          disabled={!canSubmit}
          className="flex-[1.4] h-12 rounded-full bg-gradient-to-r from-primary to-primary/85 text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 shadow-primary active:scale-95"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Publish
        </button>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="p-4 rounded-2xl bg-card/60 border border-border/30 space-y-3">
      <h3 className="text-sm font-extrabold">{title}</h3>
      {children}
    </section>
  );
}

function FloatField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="relative rounded-xl border border-border/40 bg-background px-3 pt-4 pb-2">
      <p className="text-[10px] font-semibold text-primary uppercase tracking-wider mb-0.5">
        {label}
      </p>
      {children}
    </div>
  );
}

function SelectField({ icon, label, value, options, onChange }: { icon?: React.ReactNode; label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="relative rounded-xl border border-border/40 bg-background px-3 pt-3 pb-2">
      <p className="text-[10px] font-semibold text-muted-foreground mb-0.5">{label}</p>
      <div className="flex items-center gap-2">
        {icon && <span className="text-primary">{icon}</span>}
        <select value={value} onChange={(e) => onChange(e.target.value)} className="bg-transparent outline-none text-sm font-semibold flex-1 appearance-none">
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown className="h-4 w-4 text-muted-foreground pointer-events-none" />
      </div>
    </div>
  );
}

function ToggleRow({ icon, title, sub, checked, onChange }: { icon?: React.ReactNode; title: string; sub: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-3">
      {icon && <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">{icon}</div>}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold">{title}</p>
        <p className="text-[11px] text-muted-foreground leading-tight">{sub}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
