import { createRoot } from 'react-dom/client';
import '@fontsource-variable/dm-sans';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/roboto-condensed/700.css';
import { loadFonts } from '../render/text.ts';
import Generator from './Generator.tsx';
import '../studio/studio.css';
import './generator.css';

loadFonts().then(() => createRoot(document.getElementById('root')!).render(<Generator />));
