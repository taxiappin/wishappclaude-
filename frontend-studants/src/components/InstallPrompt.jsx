import { Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

export default function InstallPrompt() {
  const [prompt, setPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('wishapp-install-dismissed')) return;
    const handler = (e) => { e.preventDefault(); setPrompt(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!prompt || dismissed) return null;

  const install = async () => {
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === 'accepted') setPrompt(null);
  };
  const dismiss = () => { setDismissed(true); localStorage.setItem('wishapp-install-dismissed', '1'); };

  return (
    <div className="fixed bottom-20 inset-x-4 sm:left-auto sm:right-4 sm:w-80 z-50 rounded-2xl bg-card shadow-xl border p-4 flex items-start gap-3 animate-in slide-in-from-bottom">
      <div className="size-10 rounded-xl bg-primary/10 grid place-items-center shrink-0"><Download className="size-5 text-primary" /></div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">Install Wishapp</p>
        <p className="text-xs text-muted-foreground">Add to your home screen for the best experience</p>
        <div className="flex gap-2 mt-2">
          <Button size="sm" onClick={install}>Install</Button>
          <Button size="sm" variant="ghost" onClick={dismiss}>Not now</Button>
        </div>
      </div>
      <button onClick={dismiss} className="text-muted-foreground"><X className="size-4" /></button>
    </div>
  );
}
