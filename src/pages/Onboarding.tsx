import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Check, ChevronRight, Loader2, Music2, Languages, Users } from 'lucide-react';

const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'kol', name: 'Liberian Koloqua', native: 'Koloqua' },
  { code: 'fr', name: 'French', native: 'Français' },
  { code: 'sw', name: 'Swahili', native: 'Kiswahili' },
];

const GENRES = [
  'Hipco', 'Gbema', 'Afrobeats', 'Gospel', 'R&B',
  'Trapco', 'Reggae', 'Dancehall', 'Hip-Hop', 'Drill',
  'Amapiano', 'Soul',
];

interface Artist {
  id: string;
  artist_name: string | null;
  full_name: string | null;
  avatar_url: string | null;
  username: string | null;
}

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [languages, setLanguages] = useState<string[]>(['en']);
  const [genres, setGenres] = useState<string[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  // Redirect rules
  useEffect(() => {
    if (authLoading) return;
    if (!user) navigate('/login', { replace: true });
    else if (profile && (profile as any).onboarding_completed) navigate('/', { replace: true });
  }, [user, profile, authLoading, navigate]);

  // Load suggested artists for step 3
  useEffect(() => {
    if (step !== 3 || artists.length > 0) return;
    supabase
      .from('profiles')
      .select('id, artist_name, full_name, avatar_url, username')
      .not('artist_name', 'is', null)
      .order('monthly_listeners', { ascending: false })
      .limit(10)
      .then(({ data }) => setArtists(data || []));
  }, [step, artists.length]);

  const toggle = (set: string[], setFn: (v: string[]) => void, value: string, max = 99) => {
    if (set.includes(value)) setFn(set.filter((v) => v !== value));
    else if (set.length < max) setFn([...set, value]);
  };

  const toggleFollow = (id: string) => {
    setFollowed((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const finish = async () => {
    if (!user) return;
    setSaving(true);
    try {
      // Save preferences
      const { error: pErr } = await supabase
        .from('profiles')
        .update({
          preferred_languages: languages,
          favorite_genres: genres,
          onboarding_completed: true,
        } as any)
        .eq('id', user.id);
      if (pErr) throw pErr;

      // Insert follows (ignore conflicts)
      if (followed.size > 0) {
        const rows = Array.from(followed).map((id) => ({
          follower_id: user.id,
          following_id: id,
        }));
        const { error: followError } = await supabase.from('follows').upsert(rows, { onConflict: 'follower_id,following_id' });
        if (followError) throw followError;
        try {
          const { error: emailError } = await supabase.functions.invoke('email-event-notifications', {
            body: { type: 'follow_created', followingUserIds: Array.from(followed) },
          });
          if (emailError) console.error('Could not send onboarding follower emails:', emailError);
        } catch (emailError) {
          console.error('Could not send onboarding follower emails:', emailError);
        }
      }

      // CRITICAL: refresh context so Index.tsx doesn't bounce us back
      await refreshProfile();

      toast({ title: 'You\'re all set!', description: 'Enjoy your personalized feed.' });
      navigate('/', { replace: true });
    } catch (e: any) {
      toast({ title: 'Setup failed', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const canNext =
    (step === 1 && languages.length > 0) ||
    (step === 2 && genres.length === 3) ||
    (step === 3 && followed.size >= 1);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Progress */}
      <div className="px-5 pt-6">
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                s <= step ? 'bg-primary' : 'bg-muted'
              }`}
            />
          ))}
        </div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mt-3">
          Step {step} of 3
        </p>
      </div>

      <div className="flex-1 px-5 pt-6 pb-32">
        {step === 1 && (
          <>
            <div className="flex items-center gap-2 mb-2">
              <Languages className="h-5 w-5 text-primary" />
              <h1 className="text-2xl font-bold">Pick your languages</h1>
            </div>
            <p className="text-sm text-muted-foreground mb-6">
              We'll surface lyrics and content in your preferred languages.
            </p>
            <div className="space-y-2">
              {LANGUAGES.map((l) => {
                const active = languages.includes(l.code);
                return (
                  <button
                    key={l.code}
                    onClick={() => toggle(languages, setLanguages, l.code)}
                    className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all active:scale-[0.98] ${
                      active
                        ? 'bg-primary/10 border-primary text-foreground'
                        : 'bg-card border-border/30'
                    }`}
                  >
                    <div className="text-left">
                      <p className="font-semibold">{l.native}</p>
                      <p className="text-xs text-muted-foreground">{l.name}</p>
                    </div>
                    {active && <Check className="h-5 w-5 text-primary" />}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex items-center gap-2 mb-2">
              <Music2 className="h-5 w-5 text-primary" />
              <h1 className="text-2xl font-bold">Pick 3 favorite genres</h1>
            </div>
            <p className="text-sm text-muted-foreground mb-6">
              {genres.length}/3 selected — these power your daily mixes.
            </p>
            <div className="flex flex-wrap gap-2">
              {GENRES.map((g) => {
                const active = genres.includes(g);
                const disabled = !active && genres.length >= 3;
                return (
                  <button
                    key={g}
                    disabled={disabled}
                    onClick={() => toggle(genres, setGenres, g, 3)}
                    className={`px-4 py-2.5 rounded-full text-sm font-semibold border transition-all active:scale-[0.97] ${
                      active
                        ? 'bg-primary text-primary-foreground border-primary'
                        : disabled
                        ? 'bg-muted/30 text-muted-foreground border-border/20 opacity-50'
                        : 'bg-card text-foreground border-border/30'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="flex items-center gap-2 mb-2">
              <Users className="h-5 w-5 text-primary" />
              <h1 className="text-2xl font-bold">Follow 5 Liberian artists</h1>
            </div>
            <p className="text-sm text-muted-foreground mb-6">
              {followed.size}/5 followed — follow at least 1 to continue. New releases will appear on your home.
            </p>
            {artists.length === 0 ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 bg-card animate-pulse rounded-xl" />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {artists.map((a) => {
                  const active = followed.has(a.id);
                  const name = a.artist_name || a.full_name || a.username || 'Artist';
                  return (
                    <button
                      key={a.id}
                      onClick={() => toggleFollow(a.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all active:scale-[0.98] ${
                        active
                          ? 'bg-primary/10 border-primary'
                          : 'bg-card border-border/30'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-muted overflow-hidden flex-shrink-0">
                        {a.avatar_url ? (
                          <img src={a.avatar_url} alt={name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground font-bold">
                            {name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 text-left min-w-0">
                        <p className="font-semibold truncate">{name}</p>
                        <p className="text-xs text-muted-foreground truncate">@{a.username || 'artist'}</p>
                      </div>
                      <div className={`px-3 py-1.5 rounded-full text-xs font-bold ${active ? 'bg-primary text-primary-foreground' : 'border border-border/40 text-foreground'}`}>
                        {active ? 'Following' : 'Follow'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Sticky footer */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/95 backdrop-blur border-t border-border/20">
        <div className="flex gap-2 max-w-xl mx-auto">
          {step > 1 && (
            <Button variant="outline" onClick={() => setStep(step - 1)} className="flex-1">
              Back
            </Button>
          )}
          {step < 3 ? (
            <Button
              disabled={!canNext}
              onClick={() => setStep(step + 1)}
              className="flex-1"
            >
              Continue <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button disabled={!canNext || saving} onClick={finish} className="flex-1">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Finish'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
