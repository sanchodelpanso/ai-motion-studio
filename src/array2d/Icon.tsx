import { ArrowRight, Check, CircleHelp, Download, Expand, Monitor, Moon, Pause, Play, RotateCcw, Settings2, SkipBack, SkipForward, Sun, Upload, X, type LucideIcon } from 'lucide-react';

type Name = 'play' | 'pause' | 'previous' | 'next' | 'reset' | 'expand' | 'close' | 'download' | 'upload' | 'arrow' | 'check' | 'settings' | 'help' | 'sun' | 'moon' | 'monitor';
const icons: Record<Name, LucideIcon> = {
  sun: Sun,
  moon: Moon,
  monitor: Monitor,
  play: Play,
  pause: Pause,
  previous: SkipBack,
  next: SkipForward,
  reset: RotateCcw,
  expand: Expand,
  close: X,
  download: Download,
  upload: Upload,
  arrow: ArrowRight,
  check: Check,
  settings: Settings2,
  help: CircleHelp,
};
export default function Icon({ name, size = 18 }: { name: Name; size?: number }) {
  const Glyph = icons[name];
  return <Glyph size={size} strokeWidth={1.7} fill={name === 'play' ? 'currentColor' : 'none'} />;
}
