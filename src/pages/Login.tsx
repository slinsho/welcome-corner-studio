import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, User, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import SocialLoginButtons from '@/components/SocialLoginButtons';
import loginStageAsset from '@/assets/login-stage.jpg.asset.json';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

type AuthMode = 'login' | 'signup';

const Login = () => {
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [recoveryMode, setRecoveryMode] = useState(
    () => new URLSearchParams(window.location.search).get('mode') === 'recovery',
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [signInData, setSignInData] = useState({ email: '', password: '' });
  const [signUpData, setSignUpData] = useState({ email: '', password: '', confirmPassword: '', username: '', fullName: '' });
  const [recoveryData, setRecoveryData] = useState({ password: '', confirmPassword: '' });

  useEffect(() => {
    if (user && !recoveryMode) navigate('/');
  }, [user, recoveryMode, navigate]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSignIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    try {
      const { error } = await signIn(signInData.email, signInData.password);
      if (error) {
        toast({ title: 'Sign in failed', description: error.message, variant: 'destructive' });
      } else {
        navigate('/');
      }
    } catch (error) {
      toast({ title: 'Sign in failed', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (signUpData.password !== signUpData.confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      const { error } = await signUp(signUpData.email, signUpData.password, {
        username: signUpData.username,
        full_name: signUpData.fullName,
      });
      if (error) {
        toast({ title: 'Account creation failed', description: error.message, variant: 'destructive' });
      } else {
        navigate('/');
      }
    } catch (error) {
      toast({ title: 'Account creation failed', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const email = signInData.email.trim();
    if (!email) {
      toast({ title: 'Enter your email first', description: 'We will send your reset link there.' });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login?mode=recovery`,
      });
      if (error) {
        toast({ title: 'Could not send reset link', description: error.message, variant: 'destructive' });
      } else {
        toast({ title: 'Check your email', description: 'Your password reset link is on its way.' });
      }
    } catch (error) {
      toast({ title: 'Could not send reset link', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (recoveryData.password !== recoveryData.confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: recoveryData.password });
      if (error) {
        toast({ title: 'Password update failed', description: error.message, variant: 'destructive' });
      } else {
        toast({ title: 'Password updated', description: 'You are all set.' });
        navigate('/');
      }
    } catch (error) {
      toast({ title: 'Password update failed', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dark min-h-[100svh] bg-background text-foreground">
      <main className="mx-auto flex min-h-[100svh] w-full max-w-[520px] flex-col overflow-hidden bg-background">
        <section className="relative h-[44svh] min-h-[280px] max-h-[460px] shrink-0 overflow-hidden">
          <img
            src={loginStageAsset.url}
            alt="Singer performing under warm stage lights"
            className="absolute inset-0 h-full w-full object-cover object-[center_20%]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/5 via-background/15 to-background" />
          <div className="absolute inset-x-0 top-0 z-10 flex items-center px-4 pt-safe">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Go back"
              onClick={() => navigate('/')}
              className="mt-3 rounded-full bg-background/20 text-foreground backdrop-blur-sm hover:bg-background/40"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </div>
          <div className="absolute inset-x-6 bottom-10 z-10">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">XENCO · LIBERIA</p>
            <h1 className="max-w-[360px] text-[30px] font-bold leading-[1.08] text-foreground sm:text-4xl">
              The sound of a new generation.
            </h1>
          </div>
        </section>

        <section className="relative z-10 -mt-7 flex-1 rounded-t-[28px] bg-background px-5 pb-8 pt-3 pb-safe">
          <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/30" />
          <div className="mx-auto w-full max-w-[460px] pt-4">
            {recoveryMode ? (
              <div>
                <h2 className="mb-4 text-xl font-semibold">Set a new password</h2>
                <form onSubmit={handlePasswordUpdate} className="space-y-4">
                  <AuthField id="recovery-password" label="New password" icon={<Lock />}>
                    <Input
                      id="recovery-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="At least 6 characters"
                      minLength={6}
                      value={recoveryData.password}
                      onChange={(event) => setRecoveryData((current) => ({ ...current, password: event.target.value }))}
                      className="h-11 rounded-xl border-border/80 bg-secondary/70 pl-11 pr-12 text-sm placeholder:text-muted-foreground/80 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-0"
                      required
                    />
                    <Button type="button" variant="ghost" size="icon" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)} className="absolute right-1 top-1/2 h-10 w-10 -translate-y-1/2 text-muted-foreground">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </AuthField>
                  <AuthField id="recovery-confirm-password" label="Confirm password" icon={<Lock />}>
                    <Input
                      id="recovery-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Enter it again"
                      minLength={6}
                      value={recoveryData.confirmPassword}
                      onChange={(event) => setRecoveryData((current) => ({ ...current, confirmPassword: event.target.value }))}
                      className="h-11 rounded-xl border-border/80 bg-secondary/70 pl-11 pr-12 text-sm placeholder:text-muted-foreground/80 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-0"
                      required
                    />
                    <Button type="button" variant="ghost" size="icon" aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'} onClick={() => setShowConfirmPassword((value) => !value)} className="absolute right-1 top-1/2 h-10 w-10 -translate-y-1/2 text-muted-foreground">
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </AuthField>
                  <Button type="submit" className="h-12 w-full rounded-full font-semibold" disabled={loading}>
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Update password <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </form>
              </div>
            ) : (
              <Tabs value={authMode} onValueChange={(value) => setAuthMode(value === 'signup' ? 'signup' : 'login')} className="w-full">
                <TabsList className="mb-5 grid h-11 w-full grid-cols-2 rounded-full bg-muted p-1">
                  <TabsTrigger value="login" className="rounded-full text-sm font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm">
                    Sign In
                  </TabsTrigger>
                  <TabsTrigger value="signup" className="rounded-full text-sm font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm">
                    Create
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="login" className="mt-0 space-y-4">
                  <form onSubmit={handleSignIn} className="space-y-3.5">
                    <AuthField id="login-email" label="Email address" icon={<Mail />}>
                      <Input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={signInData.email}
                        onChange={(event) => setSignInData((current) => ({ ...current, email: event.target.value }))}
                        className="h-11 rounded-xl border-border/80 bg-secondary/70 pl-11 text-sm placeholder:text-muted-foreground/80 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-0"
                        required
                      />
                    </AuthField>
                    <AuthField id="login-password" label="Password" icon={<Lock />}>
                      <Input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={signInData.password}
                        onChange={(event) => setSignInData((current) => ({ ...current, password: event.target.value }))}
                        className="h-11 rounded-xl border-border/80 bg-secondary/70 pl-11 pr-12 text-sm placeholder:text-muted-foreground/80 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-0"
                        required
                      />
                      <Button type="button" variant="ghost" size="icon" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)} className="absolute right-1 top-1/2 h-10 w-10 -translate-y-1/2 text-muted-foreground">
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </AuthField>
                    <div className="flex justify-end">
                      <Button type="button" variant="link" onClick={handleForgotPassword} disabled={loading} className="h-auto px-0 py-0 text-xs font-medium text-accent">
                        Forgot password?
                      </Button>
                    </div>
                    <Button type="submit" className="h-12 w-full rounded-full text-sm font-semibold" disabled={loading}>
                      {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Sign In <ArrowRight className="ml-1 h-4 w-4" />
                    </Button>
                  </form>
                  <SocialLoginButtons />
                </TabsContent>

                <TabsContent value="signup" className="mt-0 space-y-4">
                  <form onSubmit={handleSignUp} className="space-y-3.5">
                    <AuthField id="signup-username" label="Username" icon={<User />}>
                      <Input
                        id="signup-username"
                        placeholder="@you"
                        autoComplete="username"
                        value={signUpData.username}
                        onChange={(event) => setSignUpData((current) => ({ ...current, username: event.target.value }))}
                        className="h-11 rounded-xl border-border/80 bg-secondary/70 pl-11 text-sm placeholder:text-muted-foreground/80 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-0"
                      />
                    </AuthField>
                    <AuthField id="signup-full-name" label="Full name" icon={<User />}>
                      <Input
                        id="signup-full-name"
                        placeholder="Your name"
                        autoComplete="name"
                        value={signUpData.fullName}
                        onChange={(event) => setSignUpData((current) => ({ ...current, fullName: event.target.value }))}
                        className="h-11 rounded-xl border-border/80 bg-secondary/70 pl-11 text-sm placeholder:text-muted-foreground/80 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-0"
                      />
                    </AuthField>
                    <AuthField id="signup-email" label="Email address" icon={<Mail />}>
                      <Input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={signUpData.email}
                        onChange={(event) => setSignUpData((current) => ({ ...current, email: event.target.value }))}
                        className="h-11 rounded-xl border-border/80 bg-secondary/70 pl-11 text-sm placeholder:text-muted-foreground/80 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-0"
                        required
                      />
                    </AuthField>
                    <AuthField id="signup-password" label="Password" icon={<Lock />}>
                      <Input
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="At least 6 characters"
                        minLength={6}
                        value={signUpData.password}
                        onChange={(event) => setSignUpData((current) => ({ ...current, password: event.target.value }))}
                        className="h-11 rounded-xl border-border/80 bg-secondary/70 pl-11 pr-12 text-sm placeholder:text-muted-foreground/80 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-0"
                        required
                      />
                      <Button type="button" variant="ghost" size="icon" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)} className="absolute right-1 top-1/2 h-10 w-10 -translate-y-1/2 text-muted-foreground">
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </AuthField>
                    <AuthField id="signup-confirm-password" label="Confirm password" icon={<Lock />}>
                      <Input
                        id="signup-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Enter it again"
                        minLength={6}
                        value={signUpData.confirmPassword}
                        onChange={(event) => setSignUpData((current) => ({ ...current, confirmPassword: event.target.value }))}
                        className="h-11 rounded-xl border-border/80 bg-secondary/70 pl-11 pr-12 text-sm placeholder:text-muted-foreground/80 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-0"
                        required
                      />
                      <Button type="button" variant="ghost" size="icon" aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'} onClick={() => setShowConfirmPassword((value) => !value)} className="absolute right-1 top-1/2 h-10 w-10 -translate-y-1/2 text-muted-foreground">
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </AuthField>
                    <Button type="submit" className="h-12 w-full rounded-full text-sm font-semibold" disabled={loading}>
                      {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Create Account <ArrowRight className="ml-1 h-4 w-4" />
                    </Button>
                  </form>
                  <SocialLoginButtons />
                </TabsContent>
              </Tabs>
            )}
            <p className="mt-5 text-center text-[11px] leading-relaxed text-muted-foreground">
              By continuing you agree to Xenco&apos;s Terms &amp; Privacy.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};

const AuthField = ({ id, label, icon, children }: { id: string; label: string; icon: React.ReactNode; children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <Label htmlFor={id} className="text-xs font-medium text-foreground/75">{label}</Label>
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground [&>svg]:h-4 [&>svg]:w-4">
        {icon}
      </span>
      {children}
    </div>
  </div>
);

export default Login;