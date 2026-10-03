import { createRoot } from 'react-dom/client';
import '@fontsource-variable/dm-sans';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/roboto-condensed/700.css';
import { loadFonts } from '../render/text';
import Studio from './Studio';
import './studio.css';

// Text is drawn into textures, so fonts must be ready before the first frame.
loadFonts().then(() => createRoot(document.getElementById('root')!).render(<Studio />));
