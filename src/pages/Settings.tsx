import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, User, Volume2, Bell, FileText, Shield, HelpCircle, Trash2, LogOut, Globe, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { languageNames, type Language } from '@/lib/i18n/translations';
import MobileBottomNav from '@/components/MobileBottomNav';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const Settings = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, country, setCountry, availableLanguages, countries, t } = useLanguage();
  const [showLanguage, setShowLanguage] = useState(false);
  const [showCountry, setShowCountry] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const settingsGroups = [
    {
      title: 'Additional Features',
      items: [
        { icon: User, label: 'Account', onClick: () => navigate('/profile') },
        { icon: Volume2, label: 'Media Quality', onClick: () => {} },
        { icon: Bell, label: 'Notifications', onClick: () => navigate('/notifications') },
      ],
    },
    {
      title: 'Preferences',
      items: [
        { 
          icon: Globe, 
          label: t('general.country'), 
          value: countries.find(c => c.code === country)?.name,
          onClick: () => { setShowCountry(true); setShowLanguage(false); }
        },
        { 
          icon: Globe, 
          label: t('general.language'), 
          value: languageNames[language],
          onClick: () => { setShowLanguage(true); setShowCountry(false); }
        },
        {
          icon: theme === 'dark' ? Sun : Moon,
          label: 'Theme',
          value: theme === 'dark' ? 'Dark' : theme === 'light' ? 'Light' : 'Red & White',
          onClick: toggleTheme,
        },
      ],
    },
    {
      title: 'About',
      items: [
        { icon: Shield, label: 'Privacy Policy', onClick: () => {} },
        { icon: FileText, label: 'Terms of Use', onClick: () => {} },
        { icon: HelpCircle, label: 'Support', onClick: () => {} },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-40">
      {/* Header */}
      <div className="sticky top-0 z-40 glass-heavy border-b border-border/20 pt-safe">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </Button>
          <h1 className="text-xl font-bold text-foreground">{t('general.settings')}</h1>
        </div>
      </div>

      <div className="px-4 py-4 space-y-6">
        {/* Country Selector */}
        {showCountry && (
          <div className="animate-in slide-in-from-top-2">
            <h2 className="text-sm font-medium text-muted-foreground mb-3 px-1">Select Country</h2>
            <div className="bg-card rounded-2xl border border-border/20 overflow-hidden">
              {countries.map((c) => (
                <button
                  key={c.code}
                  onClick={() => { setCountry(c.code); setShowCountry(false); }}
                  className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/50 transition-smooth touch-feedback border-b border-border/10 last:border-0"
                >
                  <span className="text-sm text-foreground">{c.name}</span>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    country === c.code ? 'border-primary bg-primary' : 'border-muted-foreground/40'
                  }`}>
                    {country === c.code && <div className="w-2 h-2 rounded-full bg-primary-foreground" />}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Language Selector */}
        {showLanguage && (
          <div className="animate-in slide-in-from-top-2">
            <h2 className="text-sm font-medium text-muted-foreground mb-3 px-1">
              {t('general.language')} ({countries.find(c => c.code === country)?.name})
            </h2>
            <div className="bg-card rounded-2xl border border-border/20 overflow-hidden">
              {availableLanguages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => { setLanguage(lang.code as Language); setShowLanguage(false); }}
                  className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/50 transition-smooth touch-feedback border-b border-border/10 last:border-0"
                >
                  <span className="text-sm text-foreground">{lang.name}</span>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    language === lang.code ? 'border-primary bg-primary' : 'border-muted-foreground/40'
                  }`}>
                    {language === lang.code && <div className="w-2 h-2 rounded-full bg-primary-foreground" />}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Settings Groups */}
        {settingsGroups.map((group) => (
          <div key={group.title}>
            <h2 className="text-sm font-medium text-muted-foreground mb-3 px-1">{group.title}</h2>
            <div className="bg-card rounded-2xl border border-border/20 overflow-hidden">
              {group.items.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={idx}
                    onClick={item.onClick}
                    className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/50 transition-smooth touch-feedback border-b border-border/10 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5 text-muted-foreground" />
                      <span className="text-sm text-foreground">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {'value' in item && item.value && (
                        <span className="text-xs text-muted-foreground">{item.value}</span>
                      )}
                      <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Logout & Delete */}
        {user && (
          <div className="space-y-3">
            <button
              onClick={signOut}
              className="w-full flex items-center gap-3 px-4 py-3.5 bg-card rounded-2xl border border-border/20 hover:bg-muted/50 transition-smooth touch-feedback"
            >
              <LogOut className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm text-foreground">{t('general.logout')}</span>
            </button>

            <button
              onClick={() => setShowDeleteDialog(true)}
              className="w-full flex items-center gap-3 px-4 py-3.5 bg-card rounded-2xl border border-destructive/20 hover:bg-destructive/10 transition-smooth touch-feedback"
            >
              <Trash2 className="h-5 w-5 text-destructive" />
              <span className="text-sm text-destructive">Delete Account</span>
            </button>
          </div>
        )}
      </div>

      {/* Delete Account Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="glass-card border-border/30 rounded-2xl max-w-sm mx-auto">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center text-foreground">Delete Account</AlertDialogTitle>
            <AlertDialogDescription className="text-center text-muted-foreground">
              Are you sure you want to delete your account? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-col">
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-xl">
              Delete Account
            </AlertDialogAction>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <MobileBottomNav />
    </div>
  );
};

export default Settings;
