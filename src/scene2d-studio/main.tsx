import { createRoot } from 'react-dom/client';
// The storyboard's faces, and those the looks draw their words in.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/archivo/wdth-italic.css';
// Cyrillic for the interface: the faces above set Latin only.
import '@fontsource-variable/golos-text';
import '@fontsource-variable/source-serif-4/opsz.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import '@fontsource-variable/dm-sans';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/roboto-condensed/700.css';
import { loadFonts } from '../fonts.ts';
import { loadLookFaces } from '../sg/fonts.ts';
import '../app.css';
import '../no-tab-focus.ts';
import '../storyboard/storyboard.css';
import './scene2d-studio.css';
import Scene2DPage from './Scene2DPage.tsx';

// Scenes are drawn on canvases, so the looks' faces load first; a face that fails leaves the fallback in its place.
Promise.all([loadFonts(), loadLookFaces()])
  .finally(() => createRoot(document.getElementById('root')!).render(<Scene2DPage />));
