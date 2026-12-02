import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Check, X, Loader2 } from 'lucide-react';

interface Row {
  id: string;
  user_id: string;
  full_legal_name: string;
  phone: string;
  national_id_number: string;
  id_document_url: string | null;
  selfie_url: string | null;
  status: string;
  rejection_reason: string | null;
  created_at: string;
  profiles?: { username: string | null; avatar_url: string | null } | null;
}

export default function AdminVerifications() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('creator_verifications' as any)
      .select('*')
      .eq('status', filter)
      .order('created_at', { ascending: false });
    if (error) {
      toast({ title: 'Load failed', description: error.message, variant: 'destructive' });
      setRows([]);
      setLoading(false);
      return;
    }
    const list = (data as any[]) || [];
    const userIds = Array.from(new Set(list.map((r) => r.user_id)));
    let profilesMap: Record<string, any> = {};
    if (userIds.length) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .in('id', userIds);
      (profs || []).forEach((p: any) => { profilesMap[p.id] = p; });
    }
    setRows(list.map((r) => ({ ...r, profiles: profilesMap[r.user_id] || null })));
    setLoading(false);
  };
  useEffect(() => { load(); }, [filter]);

  const review = async (id: string, status: 'approved' | 'rejected') => {
    const reason = status === 'rejected' ? prompt('Reason?') || 'Insufficient documentation' : null;
    const { error } = await supabase
      .from('creator_verifications' as any)
      .update({ status, rejection_reason: reason, reviewed_by: user?.id, reviewed_at: new Date().toISOString() })
      .eq('id', id);
    if (error) {
      toast({ title: 'Failed', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: `${status}` });
    if (status === 'approved') {
      try {
        const { error: emailError } = await supabase.functions.invoke('email-event-notifications', {
          body: { type: 'verification_approved', verificationId: id },
        });
        if (emailError) toast({ title: 'Approval saved; email not sent', description: 'The account was approved, but its email notice could not be delivered.', variant: 'destructive' });
      } catch (emailError) {
        console.error('Could not send verification approval email:', emailError);
        toast({ title: 'Approval saved; email not sent', description: 'The account was approved, but its email notice could not be delivered.', variant: 'destructive' });
      }
    }
    load();
  };

  return (
    <div className="p-4 lg:p-8">
      <h1 className="text-2xl font-bold mb-4">Creator Verifications</h1>
      <div className="flex gap-2 mb-4">
        {(['pending', 'approved', 'rejected'] as const).map((s) => (
          <Button key={s} size="sm" variant={filter === s ? 'default' : 'outline'} onClick={() => setFilter(s)}>
            {s}
          </Button>
        ))}
      </div>
      {loading ? <Loader2 className="animate-spin" /> : (
        <div className="space-y-3">
          {rows.length === 0 && <p className="text-muted-foreground">No {filter} requests.</p>}
          {rows.map((r) => (
            <Card key={r.id} className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 space-y-1 text-sm">
                  <p className="font-bold">{r.full_legal_name}</p>
                  <p className="text-muted-foreground">@{r.profiles?.username || 'unknown'}</p>
                  <p>Phone: {r.phone}</p>
                  <p>NIN: {r.national_id_number}</p>
                  <p className="text-xs text-muted-foreground">Submitted {new Date(r.created_at).toLocaleString()}</p>
                  {r.rejection_reason && <p className="text-xs text-destructive">Reason: {r.rejection_reason}</p>}
                </div>
                <div className="flex gap-2">
                  {r.id_document_url && <a href={r.id_document_url} target="_blank" rel="noreferrer"><img src={r.id_document_url} alt="ID" className="w-24 h-24 object-cover rounded border" /></a>}
                  {r.selfie_url && <a href={r.selfie_url} target="_blank" rel="noreferrer"><img src={r.selfie_url} alt="Selfie" className="w-24 h-24 object-cover rounded border" /></a>}
                </div>
                {filter === 'pending' && (
                  <div className="flex md:flex-col gap-2">
                    <Button size="sm" onClick={() => review(r.id, 'approved')}><Check className="h-4 w-4" /> Approve</Button>
                    <Button size="sm" variant="destructive" onClick={() => review(r.id, 'rejected')}><X className="h-4 w-4" /> Reject</Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
