import { useState, useEffect } from 'react';
import lmusicLogo from '@/assets/lmusic-logo.png';

const SplashScreen = ({ onComplete }: { onComplete: () => void }) => {
  const [fadeOut, setFadeOut] = useState(false);
  const [logoVisible, setLogoVisible] = useState(false);
  const [textVisible, setTextVisible] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem('splash_shown')) {
      onComplete();
      return;
    }

    const t1 = setTimeout(() => setLogoVisible(true), 200);
    const t2 = setTimeout(() => setTextVisible(true), 800);
    const t3 = setTimeout(() => {
      setFadeOut(true);
      setTimeout(() => {
        sessionStorage.setItem('splash_shown', '1');
        onComplete();
      }, 500);
    }, 2500);

    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onComplete]);

  return (
    <div className={`fixed inset-0 z-[9999] bg-background flex flex-col items-center justify-center transition-opacity duration-500 ${fadeOut ? 'opacity-0' : 'opacity-100'}`}>
      {/* Animated background rings */}
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
        <div className="absolute w-[600px] h-[600px] rounded-full border border-primary/10 animate-ping" style={{ animationDuration: '3s' }} />
        <div className="absolute w-[400px] h-[400px] rounded-full border border-primary/15 animate-ping" style={{ animationDuration: '2.5s', animationDelay: '0.3s' }} />
        <div className="absolute w-[200px] h-[200px] rounded-full border border-primary/20 animate-ping" style={{ animationDuration: '2s', animationDelay: '0.6s' }} />
      </div>

      {/* Logo */}
      <div className={`relative z-10 transition-all duration-700 ${logoVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`}>
        <div className="w-32 h-32 rounded-3xl overflow-hidden shadow-2xl shadow-primary/30 ring-2 ring-primary/20 bg-card flex items-center justify-center p-3">
          <img src={lmusicLogo} alt="L-Music" className="w-full h-full object-contain" />
        </div>
      </div>

      {/* Text */}
      <div className={`relative z-10 mt-6 text-center transition-all duration-700 ${textVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <h1 className="text-3xl font-bold text-foreground tracking-wider">L-Music</h1>
        <p className="text-sm text-muted-foreground mt-1 tracking-widest uppercase">Feel the beat</p>
      </div>

      {/* Loading bar */}
      <div className={`relative z-10 mt-10 w-40 h-0.5 bg-muted rounded-full overflow-hidden transition-opacity duration-500 ${textVisible ? 'opacity-100' : 'opacity-0'}`}>
        <div className="h-full bg-gradient-to-r from-primary to-accent rounded-full splash-loading-bar" />
      </div>
    </div>
  );
};

export default SplashScreen;
