import { useEffect, useState } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';
export type VisualStyle = 'studio' | 'bold' | 'editorial';
const THEME_KEY = 'array-studio.theme.v1';
const STYLE_KEY = 'array-studio.style.v1';

export function useTheme() {
  const [visualStyle, setVisualStyle] = useState<VisualStyle>(() => {
    try {
      const saved = localStorage.getItem(STYLE_KEY);
      return saved === 'bold' || saved === 'editorial' ? saved : 'studio';
    } catch { return 'studio'; }
  });
  const [preference, setPreference] = useState<ThemePreference>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'light' || saved === 'dark' ? saved : 'system';
    } catch { return 'system'; }
  });
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  const theme = preference === 'system' ? systemDark ? 'dark' : 'light' : preference;

  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const update = () => setSystemDark(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.visualStyle = visualStyle;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#17191e' : '#f0f1f5');
    try { localStorage.setItem(THEME_KEY, preference); } catch { /* Theme selection still works without storage. */ }
    try { localStorage.setItem(STYLE_KEY, visualStyle); } catch { /* The style remains usable in memory. */ }
  }, [theme, preference, visualStyle]);

  return { theme, preference, setPreference, visualStyle, setVisualStyle };
}
