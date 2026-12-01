import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard, Music, Album, ListMusic,
  Coins, TrendingUp, Home, LogOut, Menu, Heart, BarChart3, Users2, BadgeCheck
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useEffect, useState } from 'react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

// Routes accessible to UNVERIFIED creators (per spec: only daily rewards + supporters)
const UNVERIFIED_ALLOWED = ['/creator/coins', '/creator/supporters', '/creator/verify'];

export default function CreatorLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!user) { navigate('/'); return; }
    // Gate: unverified creators are limited to allowed routes
    if (profile && !profile.is_verified && !UNVERIFIED_ALLOWED.includes(location.pathname)) {
      navigate('/creator/coins', { replace: true });
    }
  }, [user, profile, location.pathname, navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  if (!user) return null;

  const verified = !!profile?.is_verified;
  const allItems = [
    { path: '/creator', icon: LayoutDashboard, label: 'Dashboard', creatorOnly: true },
    { path: '/creator/songs', icon: Music, label: 'My Songs', creatorOnly: true },
    { path: '/creator/albums', icon: Album, label: 'My Albums', creatorOnly: true },
    { path: '/creator/playlists', icon: ListMusic, label: 'My Playlists', creatorOnly: true },
    { path: '/creator/supporters', icon: Heart, label: 'Supporters', creatorOnly: false },
    { path: '/creator/coins', icon: Coins, label: 'Xenco Coins', creatorOnly: false },
    { path: '/creator/promotions', icon: TrendingUp, label: 'Promotions', creatorOnly: true },
    { path: '/creator/analytics', icon: BarChart3, label: 'Analytics', creatorOnly: true },
    { path: '/creator/social', icon: Users2, label: 'Social Hub', creatorOnly: true },
    { path: '/creator/verify', icon: BadgeCheck, label: verified ? 'Verified ✓' : 'Get Verified', creatorOnly: false },
  ];
  const navItems = allItems.filter((i) => verified || !i.creatorOnly);

  const NavLinks = ({ onLinkClick }: { onLinkClick?: () => void }) => (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            onClick={onLinkClick}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-accent'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Mobile Header */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-background border-b lg:hidden">
        <div className="flex items-center justify-between p-4">
          <h1 className="text-xl font-bold text-primary">Creator Studio</h1>
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0 flex flex-col">
              <div className="p-6 shrink-0">
                <h1 className="text-2xl font-bold text-primary">Creator Studio</h1>
              </div>
              <div className="px-3 flex-1 overflow-y-auto pb-2">
                <NavLinks onLinkClick={() => setMobileMenuOpen(false)} />
              </div>
              <div className="p-3 border-t shrink-0 bg-background">
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-3"
                  onClick={() => { navigate('/'); setMobileMenuOpen(false); }}
                >
                  <Home className="w-5 h-5" />
                  <span>Back to Site</span>
                </Button>
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-3 text-red-500 hover:text-red-600 hover:bg-red-50"
                  onClick={handleLogout}
                >
                  <LogOut className="w-5 h-5" />
                  <span>Logout</span>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Desktop Sidebar */}
      <aside className="w-64 border-r bg-card hidden lg:flex lg:flex-col h-screen sticky top-0">
        <div className="p-6 shrink-0">
          <h1 className="text-2xl font-bold text-primary">Creator Studio</h1>
        </div>
        <div className="px-3 flex-1 overflow-y-auto pb-2">
          <NavLinks />
        </div>
        <div className="p-3 border-t shrink-0 bg-card">
          <Button
            variant="ghost"
            className="w-full justify-start gap-3"
            onClick={() => navigate('/')}
          >
            <Home className="w-5 h-5" />
            <span>Back to Site</span>
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-red-500 hover:text-red-600 hover:bg-red-50"
            onClick={handleLogout}
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto pt-16 lg:pt-0">
        <Outlet />
      </main>
    </div>
  );
}
