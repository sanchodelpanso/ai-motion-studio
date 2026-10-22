import { createRoot } from 'react-dom/client';
// The faces the 2D looks draw with, as on the storyboard page.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/archivo/wdth-italic.css';
// Cyrillic for the interface: the faces above set Latin only.
import '@fontsource-variable/golos-text';
import '@fontsource-variable/source-serif-4/opsz.css';
import '@fontsource-variable/source-serif-4/opsz-italic.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import '@fontsource-variable/dm-sans';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/roboto-condensed/700.css';
import '../app.css';
import '../storyboard/arrow-keys.ts';
import '../storyboard/tooltips.ts';
import '../storyboard/storyboard.css';
import './review.css';
import ReviewPage from './ReviewPage.tsx';

createRoot(document.getElementById('root')!).render(<ReviewPage />);
