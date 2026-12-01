import { useState } from 'react';
import { MoreVertical, Flag, Ban, Loader2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface ReportBlockMenuProps {
  contentType: 'song' | 'album' | 'playlist' | 'profile' | 'comment';
  contentId: string;
  /** User who owns the content. Required to enable blocking. */
  ownerUserId?: string;
}

const REASONS = [
  { value: 'spam', label: 'Spam or misleading' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'impersonation', label: 'Impersonation' },
  { value: 'copyright', label: 'Copyright violation' },
  { value: 'hate', label: 'Hate speech or harassment' },
  { value: 'other', label: 'Something else' },
];

export default function ReportBlockMenu({ contentType, contentId, ownerUserId }: ReportBlockMenuProps) {
  const { user } = useAuth();
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('spam');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submitReport = async () => {
    if (!user) {
      toast.error('Please log in to report');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from('reports').insert({
      reporter_user_id: user.id,
      reported_content_type: contentType,
      reported_content_id: contentId,
      reason,
      description: description.trim() || null,
    });
    setSubmitting(false);
    if (error) {
      toast.error('Could not submit report');
      return;
    }
    toast.success('Report submitted — our team will review it');
    setReportOpen(false);
    setDescription('');
    setReason('spam');
  };

  const blockUser = async () => {
    if (!user || !ownerUserId) return;
    if (ownerUserId === user.id) {
      toast.error("You can't block yourself");
      return;
    }
    const { error } = await supabase
      .from('blocks' as any)
      .insert({ blocker_id: user.id, blocked_id: ownerUserId });
    if (error && !error.message.includes('duplicate')) {
      toast.error('Could not block user');
      return;
    }
    toast.success('User blocked. You won\'t see their content.');
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            aria-label="More options"
            className="h-9 w-9 rounded-full flex items-center justify-center hover:bg-muted/60 active:bg-muted transition-colors"
          >
            <MoreVertical className="w-4 h-4 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => setReportOpen(true)} className="gap-2">
            <Flag className="w-4 h-4" /> Report
          </DropdownMenuItem>
          {ownerUserId && ownerUserId !== user?.id && (
            <DropdownMenuItem onClick={blockUser} className="gap-2 text-destructive focus:text-destructive">
              <Ban className="w-4 h-4" /> Block user
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="bg-card">
          <DialogHeader>
            <DialogTitle>Report this {contentType}</DialogTitle>
            <DialogDescription>
              Help us keep L-Music safe. We review every report.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-3 space-y-4">
            <RadioGroup value={reason} onValueChange={setReason} className="space-y-2">
              {REASONS.map((r) => (
                <div key={r.value} className="flex items-center gap-2">
                  <RadioGroupItem value={r.value} id={r.value} />
                  <Label htmlFor={r.value} className="text-sm cursor-pointer">{r.label}</Label>
                </div>
              ))}
            </RadioGroup>

            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 500))}
              placeholder="Add details (optional)"
              rows={3}
            />
            <p className="text-[10px] text-muted-foreground text-right">{description.length}/500</p>

            <Button onClick={submitReport} disabled={submitting} className="w-full">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit Report'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
