import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Upload, User, Shield, Briefcase, Sun, Moon, Settings, Search } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useNavigate } from "react-router-dom";
import defaultAvatar from "@/assets/default-avatar.png";
import UploadModal from "@/components/UploadModal";
import NotificationDropdown from "@/components/NotificationDropdown";
import { useState } from "react";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { Input } from "@/components/ui/input";
import { useUnifiedSearch } from "@/hooks/useUnifiedSearch";

const Navigation = ({ showSearch = false }: { showSearch?: boolean }) => {
  const { user, profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { query, setQuery } = useUnifiedSearch();
  const [showUploadModal, setShowUploadModal] = useState(false);
  const { isAdmin } = useAdminCheck();

  return (
    <nav className="sticky top-0 z-50 glass-heavy border-b border-border/10 pt-safe">
      <div className="px-4 py-2">
        <div className="flex items-center gap-2">
          {showSearch && (
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`);
              }}
              className="relative min-w-0 flex-1"
            >
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Search music"
                placeholder="Search songs, artists, albums…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-9 rounded-full border-border/30 bg-background/50 pl-9 pr-3 text-sm"
              />
            </form>
          )}
          {/* Right Actions */}
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun className="h-4 w-4 text-muted-foreground" /> : <Moon className="h-4 w-4 text-muted-foreground" />}
            </Button>

            {user ? (
              <>
                <NotificationDropdown />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full">
                      <Avatar className="h-7 w-7">
                        <AvatarImage src={profile?.avatar_url || defaultAvatar} />
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                          {profile?.full_name?.[0] || profile?.username?.[0] || 'U'}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-52 bg-card border-border/30 rounded-xl p-1" align="end">
                    <DropdownMenuItem onClick={() => navigate('/profile')} className="rounded-lg h-10 text-sm">
                      <User className="mr-2 h-4 w-4" /> {t('nav.profile')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/creator')} className="rounded-lg h-10 text-sm">
                      <Briefcase className="mr-2 h-4 w-4" /> {t('nav.creatorStudio')}
                    </DropdownMenuItem>
                    {isAdmin && (
                      <DropdownMenuItem onClick={() => navigate('/winner-54/dashboard')} className="rounded-lg h-10 text-sm">
                        <Shield className="mr-2 h-4 w-4" /> {t('nav.adminPortal')}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => navigate('/settings')} className="rounded-lg h-10 text-sm">
                      <Settings className="mr-2 h-4 w-4" /> {t('general.settings')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setShowUploadModal(true)} className="rounded-lg h-10 text-sm">
                      <Upload className="mr-2 h-4 w-4" /> {t('nav.upload')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={signOut} className="text-destructive rounded-lg h-10 text-sm">
                      {t('nav.signout')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <Button 
                size="sm" 
                className="h-8 rounded-full bg-primary text-primary-foreground text-xs px-4"
                onClick={() => navigate('/login')}
              >
                {t('nav.login')}
              </Button>
            )}

            {/* Desktop nav links */}
            <div className="hidden md:flex items-center gap-4 ml-4">
              <span onClick={() => navigate('/')} className="text-sm text-foreground cursor-pointer hover:text-primary transition-smooth">{t('nav.home')}</span>
              <span onClick={() => navigate('/browse')} className="text-sm text-muted-foreground cursor-pointer hover:text-primary transition-smooth">{t('nav.browse')}</span>
              <span onClick={() => navigate('/charts')} className="text-sm text-muted-foreground cursor-pointer hover:text-primary transition-smooth">{t('nav.charts')}</span>
              <span onClick={() => navigate('/search')} className="text-sm text-muted-foreground cursor-pointer hover:text-primary transition-smooth">Search</span>
            </div>
          </div>
        </div>
      </div>
      
      <UploadModal 
        isOpen={showUploadModal} 
        onClose={() => setShowUploadModal(false)} 
      />
    </nav>
  );
};

export default Navigation;
