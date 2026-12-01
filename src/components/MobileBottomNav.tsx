import { Home, Compass, User, Trophy, Bookmark, Users2 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';

const MobileBottomNav = () => {
  const location = useLocation();
  const { t } = useLanguage();

  const navItems = [
    { icon: Home, label: t('nav.home'), path: '/' },
    { icon: Compass, label: t('nav.browse'), path: '/browse' },
    { icon: Trophy, label: 'Charts', path: '/leaderboard' },
    { icon: Bookmark, label: 'Saved', path: '/watch-later' },
    { icon: Users2, label: 'Collabs', path: '/collab-playlists' },
    { icon: User, label: t('nav.profile'), path: '/profile' },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 glass-heavy border-t border-border/20 z-50 pb-safe">
      <div className="flex items-center justify-around px-1 py-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center flex-1 py-1 rounded-2xl touch-feedback min-w-0 ${
                isActive ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <div className="relative p-1">
                {isActive && (
                  <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-5 h-0.5 bg-primary rounded-full" />
                )}
                <Icon className={`h-[18px] w-[18px] ${isActive ? 'scale-110' : ''} transition-transform duration-200`} />
              </div>
              <span className={`text-[9px] font-medium mt-0.5 truncate w-full text-center ${isActive ? 'text-primary' : ''}`}>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
