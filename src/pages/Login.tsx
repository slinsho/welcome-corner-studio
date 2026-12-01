import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { Mail, Lock, User, Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SocialLoginButtons from '@/components/SocialLoginButtons';
import Logo from '@/components/Logo';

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
    <div className="min-h-screen bg-background relative overflow-hidden font-sans">
      {/* Subtle dot grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: 'radial-gradient(hsl(var(--accent)) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      {/* Single restrained gold glow, top */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-accent/[0.07] blur-[120px]" />

      <div className="relative z-10 min-h-screen flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-[420px]">
          {/* Brand mark */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center mb-6 px-3">
              <Logo className="h-14" />
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-accent mb-3">
              Xenco · Liberia
            </p>
            <h1 className="font-display text-[40px] leading-[1.05] font-semibold tracking-tight text-foreground">
              Welcome.
            </h1>
            <p className="text-sm text-muted-foreground mt-3 max-w-[300px] mx-auto leading-relaxed">
              Sign in to stream, share, and earn from the sound of a new generation.
            </p>
          </div>

          {/* Card */}
          <div className="relative bg-card/60 backdrop-blur-xl rounded-2xl border border-border/40 p-7 shadow-card">
            {/* Gold rule */}
            <div className="absolute top-0 left-7 right-7 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />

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
                      className="pl-11 h-12 rounded-lg bg-muted/30 border-border/40 focus-visible:ring-1 focus-visible:ring-accent focus-visible:border-accent/60" required />
                  </Field>
                  <Field label="Password">
                    <Lock className="auth-icon" />
                    <Input type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={signInData.password}
                      onChange={(e) => setSignInData(p => ({ ...p, password: e.target.value }))}
                      className="pl-11 pr-11 h-12 rounded-lg bg-muted/30 border-border/40 focus-visible:ring-1 focus-visible:ring-accent focus-visible:border-accent/60" required />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-accent transition-colors">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </Field>
                  <Button type="submit" className="group w-full h-12 rounded-lg bg-foreground text-background hover:bg-accent hover:text-accent-foreground text-sm font-semibold tracking-wide transition-all" disabled={loading}>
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
                        className="pl-11 h-11 rounded-lg bg-muted/30 border-border/40 focus-visible:ring-1 focus-visible:ring-accent" />
                    </Field>
                    <Field label="Full Name">
                      <User className="auth-icon" />
                      <Input placeholder="Your name" value={signUpData.fullName}
                        onChange={(e) => setSignUpData(p => ({ ...p, fullName: e.target.value }))}
                        className="pl-11 h-11 rounded-lg bg-muted/30 border-border/40 focus-visible:ring-1 focus-visible:ring-accent" />
                    </Field>
                  </div>
                  <Field label="Email">
                    <Mail className="auth-icon" />
                    <Input type="email" placeholder="you@example.com" value={signUpData.email}
                      onChange={(e) => setSignUpData(p => ({ ...p, email: e.target.value }))}
                      className="pl-11 h-11 rounded-lg bg-muted/30 border-border/40 focus-visible:ring-1 focus-visible:ring-accent" required />
                  </Field>
                  <Field label="Password">
                    <Lock className="auth-icon" />
                    <Input type={showPassword ? 'text' : 'password'} placeholder="At least 6 characters" value={signUpData.password}
                      onChange={(e) => setSignUpData(p => ({ ...p, password: e.target.value }))}
                      className="pl-11 pr-11 h-11 rounded-lg bg-muted/30 border-border/40 focus-visible:ring-1 focus-visible:ring-accent" required />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-accent transition-colors">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </Field>
                  <Field label="Confirm Password">
                    <Lock className="auth-icon" />
                    <Input type={showConfirmPassword ? 'text' : 'password'} placeholder="Repeat password" value={signUpData.confirmPassword}
                      onChange={(e) => setSignUpData(p => ({ ...p, confirmPassword: e.target.value }))}
                      className="pl-11 pr-11 h-11 rounded-lg bg-muted/30 border-border/40 focus-visible:ring-1 focus-visible:ring-accent" required />
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-accent transition-colors">
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </Field>
                  <Button type="submit" className="group w-full h-12 rounded-lg bg-foreground text-background hover:bg-accent hover:text-accent-foreground text-sm font-semibold tracking-wide transition-all" disabled={loading || signUpData.password !== signUpData.confirmPassword}>
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Create Account
                    <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                  <Divider />
                  <SocialLoginButtons />
                </form>
              </TabsContent>
            </Tabs>
          </div>

          {/* Footer */}
          <div className="mt-8 text-center">
            <button onClick={() => navigate('/')} className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground hover:text-accent transition-colors">
              ← Back to home
            </button>
            <p className="text-[10px] text-muted-foreground/60 mt-4">
              By continuing you agree to Xenco's Terms & Privacy.
            </p>
          </div>
        </div>
      </div>

      <style>{`
        .auth-icon { position:absolute; left:0.875rem; top:50%; transform:translateY(-50%); height:1rem; width:1rem; color:hsl(var(--muted-foreground)); transition:color .2s; }
        .group:focus-within .auth-icon, .relative:focus-within .auth-icon { color:hsl(var(--accent)); }
      `}</style>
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
