import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

type Theme = 'dark' | 'light' | 'red';

interface ThemeContextType {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  setTheme: () => {},
  toggleTheme: () => {},
});

export const useTheme = () => useContext(ThemeContext);

const ORDER: Theme[] = ['dark', 'light', 'red'];

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('xenco-theme');
    return saved === 'light' || saved === 'dark' || saved === 'red' ? saved : 'dark';
  });

  useEffect(() => {
    localStorage.setItem('xenco-theme', theme);
    const root = document.documentElement;
    root.classList.remove('light', 'dark', 'red');
    root.classList.add(theme);
  }, [theme]);

  const setTheme = (t: Theme) => setThemeState(t);
  const toggleTheme = () =>
    setThemeState(prev => ORDER[(ORDER.indexOf(prev) + 1) % ORDER.length]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
