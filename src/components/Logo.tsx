import lmusicLogo from '@/assets/lmusic-logo.png';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  alt?: string;
}

/**
 * Theme-aware app logo. The PNG is recolored via CSS filters
 * declared in index.css under .light / .red roots so the logo
 * always reads correctly against the active theme background.
 */
const Logo = ({ className, alt = 'L-Music' }: LogoProps) => (
  <img
    src={lmusicLogo}
    alt={alt}
    className={cn('theme-logo object-contain', className)}
  />
);

export default Logo;
