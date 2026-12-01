import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAdminCheck } from '@/hooks/useAdminCheck';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  LayoutDashboard, Users, Music, Album, ListMusic,
  Coins, Flag, Settings, LogOut, Home, Menu, Image, Swords, BadgeCheck
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useEffect, useState } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin, loading } = useAdminCheck();
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !isAdmin) {
      navigate('/winner-54');
    }
  }, [isAdmin, loading, navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/winner-54');
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!isAdmin) return null;

  const basePath = '/winner-54/dashboard';

  const navItems = [
    { path: basePath, icon: LayoutDashboard, label: 'Dashboard' },
    { path: `${basePath}/users`, icon: Users, label: 'Users' },
    { path: `${basePath}/songs`, icon: Music, label: 'Songs' },
    { path: `${basePath}/albums`, icon: Album, label: 'Albums' },
    { path: `${basePath}/playlists`, icon: ListMusic, label: 'Playlists' },
    { path: `${basePath}/promotions`, icon: Flag, label: 'Promotions' },
    { path: `${basePath}/coins`, icon: Coins, label: 'Coins' },
    { path: `${basePath}/reports`, icon: Flag, label: 'Reports' },
    { path: `${basePath}/hero`, icon: Image, label: 'Hero Banner' },
    { path: `${basePath}/discover`, icon: LayoutDashboard, label: 'Discover Cards' },
    { path: `${basePath}/battles`, icon: Swords, label: 'Battles' },
    { path: `${basePath}/verifications`, icon: BadgeCheck, label: 'Verifications' },
    { path: `${basePath}/settings`, icon: Settings, label: 'Settings' },
  ];

  const NavContent = () => (
    <>
      <div className="p-6">
        <h1 className="text-xl font-bold text-primary">Admin Portal</h1>
      </div>
      <nav className="space-y-1 px-3 flex-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm ${
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-accent text-foreground'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-border">
        <Button variant="ghost" className="w-full justify-start gap-3 text-sm" onClick={() => { navigate('/'); setSidebarOpen(false); }}>
          <Home className="w-5 h-5" /> Back to Site
        </Button>
        <Button variant="ghost" className="w-full justify-start gap-3 text-sm text-destructive hover:text-destructive" onClick={handleLogout}>
          <LogOut className="w-5 h-5" /> Logout
        </Button>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <div className="min-h-screen bg-background">
        {/* Mobile Header */}
        <header className="sticky top-0 z-40 bg-card border-b border-border flex items-center h-14 px-4 gap-3">
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 flex flex-col">
              <NavContent />
            </SheetContent>
          </Sheet>
          <h1 className="text-lg font-bold text-primary">Admin</h1>
        </header>
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="w-64 border-r bg-card flex flex-col sticky top-0 h-screen">
        <NavContent />
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
