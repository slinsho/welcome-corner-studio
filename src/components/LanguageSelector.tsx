import { useLanguage } from '@/contexts/LanguageContext';
import { Globe } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

export default function LanguageSelector() {
  const { language, setLanguage, country, setCountry, availableLanguages, countries } = useLanguage();

  const currentCountry = countries.find(c => c.code === country);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full">
          <Globe className="h-4 w-4 text-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56 glass-card border-border/30 rounded-2xl p-1 max-h-80 overflow-y-auto" align="end">
        <DropdownMenuLabel className="text-xs text-muted-foreground px-3">Country</DropdownMenuLabel>
        {countries.map((c) => (
          <DropdownMenuItem
            key={c.code}
            onClick={() => setCountry(c.code)}
            className={`cursor-pointer rounded-xl h-9 ${country === c.code ? 'bg-primary/10 text-primary' : ''}`}
          >
            {c.name}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs text-muted-foreground px-3">
          Language ({currentCountry?.name})
        </DropdownMenuLabel>
        {availableLanguages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => setLanguage(lang.code)}
            className={`cursor-pointer rounded-xl h-9 ${language === lang.code ? 'bg-primary/10 text-primary font-medium' : ''}`}
          >
            {lang.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
