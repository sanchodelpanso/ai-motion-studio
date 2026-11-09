import { createRoot } from 'react-dom/client';
// The storyboard's own faces, from the artifact it was imported from.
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
// The faces 3D text is drawn in, as in the studio.
import '@fontsource-variable/dm-sans';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/roboto-condensed/700.css';
import { loadFonts } from '../fonts.ts';
import '../app.css';
import '../no-tab-focus.ts';
import './arrow-keys.ts';
import './storyboard.css';
import DevPage from './DevMonitor.tsx';
import StoryboardPage from './Storyboard.tsx';
import NewStoryboardPage from './NewStoryboard.tsx';
import { RefAutocomplete } from '../looks/RefUI.tsx';

// new-storyboard.html is the brief for a new storyboard, on the storyboard page's faces and styles.
const Page = document.body.dataset.page === 'dev' ? DevPage : document.body.dataset.page === 'new' ? NewStoryboardPage : StoryboardPage;
loadFonts().then(() => createRoot(document.getElementById('root')!).render(<><Page /><RefAutocomplete /></>));
