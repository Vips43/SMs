// src/components/InstallButton.jsx
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { Download } from 'lucide-react';

export default function InstallButton() {
  const { isInstallable, promptInstall } = usePWAInstall();

  // Do not render anything if the app cannot be installed
  if (!isInstallable) return null;

  return (
    <button 
      onClick={promptInstall} 
      className="btn btn-primary gap-2"
      aria-label="Install App"
    >
      <Download className="w-4 h-4" />
      Install App
    </button>
  );
}
