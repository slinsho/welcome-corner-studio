import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, BadgeCheck, Clock, XCircle, Upload, Loader2 } from 'lucide-react';

interface VerificationRow {
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  created_at: string;
}

export default function CreatorVerify() {
  const navigate = useNavigate();
  const { user, profile, uploadImage } = useAuth();
  const { toast } = useToast();
  const [existing, setExisting] = useState<VerificationRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [nin, setNin] = useState('');
  const [idDocUrl, setIdDocUrl] = useState('');
  const [selfieUrl, setSelfieUrl] = useState('');
  const [uploadingId, setUploadingId] = useState(false);
  const [uploadingSelfie, setUploadingSelfie] = useState(false);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    supabase
      .from('creator_verifications' as any)
      .select('status, rejection_reason, created_at')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        setExisting(data as any);
        setLoading(false);
      });
  }, [user, navigate]);

  const upload = async (file: File, kind: 'id' | 'selfie') => {
    const setUp = kind === 'id' ? setUploadingId : setUploadingSelfie;
    setUp(true);
    const { url, error } = await uploadImage(file, 'profile-images', `verification-${kind}-${Date.now()}`);
    setUp(false);
    if (error || !url) return;
    kind === 'id' ? setIdDocUrl(url) : setSelfieUrl(url);
  };

  const submit = async () => {
    if (!user) return;
    if (fullName.trim().length < 2 || phone.trim().length < 6 || nin.trim().length < 4) {
      toast({ title: 'Fill in all fields', variant: 'destructive' });
      return;
    }
    if (!idDocUrl || !selfieUrl) {
      toast({ title: 'Upload your ID photo and selfie', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from('creator_verifications' as any).insert({
      user_id: user.id,
      full_legal_name: fullName.trim(),
      phone: phone.trim(),
      national_id_number: nin.trim(),
      id_document_url: idDocUrl,
      selfie_url: selfieUrl,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: 'Submission failed', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Submitted!', description: 'We\'ll review within 24-48 hours.' });
    setExisting({ status: 'pending', rejection_reason: null, created_at: new Date().toISOString() });
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;

  const isVerified = profile?.is_verified;

  return (
    <div className="min-h-screen bg-background pb-40 text-foreground">
      <div className="px-4 pt-5 pb-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-card border border-border/30 flex items-center justify-center">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-lg font-bold">Creator Verification</h1>
      </div>

      <div className="px-4 space-y-4 max-w-xl mx-auto">
        {isVerified && (
          <Card className="p-5 bg-primary/10 border-primary/30">
            <div className="flex items-center gap-3">
              <BadgeCheck className="h-8 w-8 text-primary" />
              <div>
                <p className="font-bold">You're verified</p>
                <p className="text-xs text-muted-foreground">Upload music, albums, and Lib-Tube videos.</p>
              </div>
            </div>
          </Card>
        )}

        {!isVerified && existing?.status === 'pending' && (
          <Card className="p-5 bg-amber-500/10 border-amber-500/30">
            <div className="flex items-start gap-3">
              <Clock className="h-6 w-6 text-amber-500 mt-0.5" />
              <div>
                <p className="font-bold">Under review</p>
                <p className="text-xs text-muted-foreground">Submitted {new Date(existing.created_at).toLocaleDateString()}. We typically respond within 24-48 hours.</p>
              </div>
            </div>
          </Card>
        )}

        {!isVerified && existing?.status === 'rejected' && (
          <Card className="p-5 bg-destructive/10 border-destructive/30">
            <div className="flex items-start gap-3">
              <XCircle className="h-6 w-6 text-destructive mt-0.5" />
              <div className="flex-1">
                <p className="font-bold">Application rejected</p>
                {existing.rejection_reason && <p className="text-xs text-muted-foreground mt-1">{existing.rejection_reason}</p>}
                <Button size="sm" variant="outline" className="mt-2" onClick={() => setExisting(null)}>Resubmit</Button>
              </div>
            </div>
          </Card>
        )}

        {!isVerified && !existing && (
          <>
            <Card className="p-4 bg-card border-border/30">
              <p className="text-sm text-muted-foreground">
                Verify your identity to upload songs, albums, and Lib-Tube videos.
                We need this to protect artists from impersonation.
              </p>
            </Card>

            <div className="space-y-3">
              <div>
                <Label>Full legal name</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="As shown on your ID" maxLength={100} />
              </div>
              <div>
                <Label>Phone number</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+231 ..." maxLength={20} />
              </div>
              <div>
                <Label>National ID (NIN)</Label>
                <Input value={nin} onChange={(e) => setNin(e.target.value)} placeholder="Your NIN number" maxLength={50} />
              </div>

              <div>
                <Label>Photo of your government ID</Label>
                <label className="mt-1 flex items-center justify-center gap-2 p-4 rounded-lg border-2 border-dashed border-border cursor-pointer hover:bg-card">
                  {uploadingId ? <Loader2 className="h-5 w-5 animate-spin" /> : idDocUrl ? <img src={idDocUrl} alt="ID" className="h-20 rounded" /> : <><Upload className="h-5 w-5" /><span className="text-sm">Upload ID photo</span></>}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], 'id')} />
                </label>
              </div>

              <div>
                <Label>Selfie holding your ID</Label>
                <label className="mt-1 flex items-center justify-center gap-2 p-4 rounded-lg border-2 border-dashed border-border cursor-pointer hover:bg-card">
                  {uploadingSelfie ? <Loader2 className="h-5 w-5 animate-spin" /> : selfieUrl ? <img src={selfieUrl} alt="Selfie" className="h-20 rounded" /> : <><Upload className="h-5 w-5" /><span className="text-sm">Upload selfie</span></>}
                  <input type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], 'selfie')} />
                </label>
              </div>

              <Button onClick={submit} disabled={submitting} className="w-full" size="lg">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Submit for review'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
