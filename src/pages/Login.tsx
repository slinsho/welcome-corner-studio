import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { Mail, Lock, User, Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SocialLoginButtons from '@/components/SocialLoginButtons';

const Login = () => {
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [signInData, setSignInData] = useState({ email: '', password: '' });
  const [signUpData, setSignUpData] = useState({ email: '', password: '', confirmPassword: '', username: '', fullName: '' });

  useEffect(() => { if (user) navigate('/'); }, [user, navigate]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(signInData.email, signInData.password);
    if (!error) navigate('/');
    setLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signUpData.password !== signUpData.confirmPassword) return;
    setLoading(true);
    const { error } = await signUp(signUpData.email, signUpData.password, {
      username: signUpData.username,
      full_name: signUpData.fullName,
    });
    if (!error) navigate('/');
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col px-5 pt-safe">
        <header className="flex items-center justify-between border-b border-border/50 py-4">
          <span className="text-xs font-bold uppercase text-primary">Liberian · Music</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => navigate('/')} className="h-9 px-3 text-sm text-muted-foreground">
            Back
          </Button>
        </header>

        <main className="flex flex-1 flex-col justify-center py-8">
          <div className="mb-6">
            <p className="mb-2 text-xs font-semibold uppercase text-primary">Your sound, your community</p>
            <h1 className="text-3xl font-semibold leading-tight">Welcome back</h1>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Sign in to stream, share, and earn from the sound of a new generation.
            </p>
          </div>

          <section className="rounded-lg border border-border bg-card p-5 shadow-card sm:p-6">
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-7 bg-transparent border-b border-border/40 rounded-none p-0 h-auto">
                <TabsTrigger
                  value="login"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-accent data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none text-muted-foreground text-[13px] font-semibold uppercase tracking-wider pb-3"
                >
                  Sign In
                </TabsTrigger>
                <TabsTrigger
                  value="signup"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-accent data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none text-muted-foreground text-[13px] font-semibold uppercase tracking-wider pb-3"
                >
                  Create
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="space-y-5 mt-0">
                <form onSubmit={handleSignIn} className="space-y-5">
                  <Field label="Email">
                    <Mail className="auth-icon" />
                    <Input type="email" placeholder="you@example.com" value={signInData.email}
                      onChange={(e) => setSignInData(p => ({ ...p, email: e.target.value }))}
                      className="pl-11 h-12 rounded-md bg-background border-border focus-visible:ring-1 focus-visible:ring-ring" required />
                  </Field>
                  <Field label="Password">
                    <Lock className="auth-icon" />
                    <Input type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={signInData.password}
                      onChange={(e) => setSignInData(p => ({ ...p, password: e.target.value }))}
                      className="pl-11 pr-11 h-12 rounded-md bg-background border-border focus-visible:ring-1 focus-visible:ring-ring" required />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </Field>
                  <Button type="submit" className="group w-full h-12 rounded-md text-sm font-semibold" disabled={loading}>
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Sign In
                    <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                  <Divider />
                  <SocialLoginButtons />
                </form>
              </TabsContent>

              <TabsContent value="signup" className="space-y-5 mt-0">
                <form onSubmit={handleSignUp} className="space-y-5">
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Username">
                      <User className="auth-icon" />
                      <Input placeholder="@you" value={signUpData.username}
                        onChange={(e) => setSignUpData(p => ({ ...p, username: e.target.value }))}
                      className="pl-11 h-11 rounded-md bg-background border-border focus-visible:ring-1 focus-visible:ring-ring" />
                    </Field>
                    <Field label="Full Name">
                      <User className="auth-icon" />
                      <Input placeholder="Your name" value={signUpData.fullName}
                        onChange={(e) => setSignUpData(p => ({ ...p, fullName: e.target.value }))}
                      className="pl-11 h-11 rounded-md bg-background border-border focus-visible:ring-1 focus-visible:ring-ring" />
                    </Field>
                  </div>
                  <Field label="Email">
                    <Mail className="auth-icon" />
                    <Input type="email" placeholder="you@example.com" value={signUpData.email}
                      onChange={(e) => setSignUpData(p => ({ ...p, email: e.target.value }))}
                      className="pl-11 h-11 rounded-md bg-background border-border focus-visible:ring-1 focus-visible:ring-ring" required />
                  </Field>
                  <Field label="Password">
                    <Lock className="auth-icon" />
                    <Input type={showPassword ? 'text' : 'password'} placeholder="At least 6 characters" value={signUpData.password}
                      onChange={(e) => setSignUpData(p => ({ ...p, password: e.target.value }))}
                      className="pl-11 pr-11 h-11 rounded-md bg-background border-border focus-visible:ring-1 focus-visible:ring-ring" required />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </Field>
                  <Field label="Confirm Password">
                    <Lock className="auth-icon" />
                    <Input type={showConfirmPassword ? 'text' : 'password'} placeholder="Repeat password" value={signUpData.confirmPassword}
                      onChange={(e) => setSignUpData(p => ({ ...p, confirmPassword: e.target.value }))}
                      className="pl-11 pr-11 h-11 rounded-md bg-background border-border focus-visible:ring-1 focus-visible:ring-ring" required />
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors">
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </Field>
                  <Button type="submit" className="group w-full h-12 rounded-md text-sm font-semibold" disabled={loading || signUpData.password !== signUpData.confirmPassword}>
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Create Account
                    <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                  <Divider />
                  <SocialLoginButtons />
                </form>
              </TabsContent>
            </Tabs>
          </section>
          <p className="mt-5 text-center text-xs text-muted-foreground">
            By continuing you agree to Xenco's Terms &amp; Privacy.
          </p>
        </main>
      </div>
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="space-y-2">
    <Label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{label}</Label>
    <div className="relative">{children}</div>
  </div>
);

const Divider = () => (
  <div className="relative py-1">
    <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border/40" /></div>
    <div className="relative flex justify-center text-[10px] uppercase tracking-[0.24em]">
      <span className="bg-card/60 px-4 text-muted-foreground/70">Or continue with</span>
    </div>
  </div>
);

export default Login;
