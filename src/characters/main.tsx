import { createRoot } from 'react-dom/client';
import '@fontsource-variable/archivo/wdth.css';
// Cyrillic for the interface: the face above sets Latin only.
import '@fontsource-variable/golos-text';
import '@fontsource-variable/dm-sans';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '../app.css';
import '../no-tab-focus.ts';
import '../storyboard/storyboard.css';
import './characters.css';
import CharactersPage from './CharactersPage.tsx';

createRoot(document.getElementById('root')!).render(<CharactersPage />);
