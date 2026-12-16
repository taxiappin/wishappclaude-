import { Check, Copy, Link2, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function ShareSheet({ title, text, url, onClose }) {
  const [copied, setCopied] = useState(false);
  const full = url || window.location.href;
  const msg = encodeURIComponent(`${title}\n${text ? text + '\n' : ''}${full}`);

  const copy = async () => {
    try { await navigator.clipboard.writeText(full); setCopied(true); toast.success('Link copied!'); setTimeout(() => setCopied(false), 2000); }
    catch { toast.error('Copy failed'); }
  };

  const whatsapp = () => window.open(`https://wa.me/?text=${msg}`, '_blank');
  const native = async () => {
    try { await navigator.share({ title, text, url: full }); onClose?.(); }
    catch { /* user cancelled */ }
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center bg-black/50" onClick={onClose}>
      <div className="w-full max-w-sm rounded-t-2xl sm:rounded-2xl bg-card p-5 space-y-3" onClick={e => e.stopPropagation()}>
        <h3 className="font-semibold text-lg">Share</h3>
        <Button onClick={whatsapp} className="w-full bg-[#25D366] hover:bg-[#1da851] text-white gap-2"><MessageCircle className="size-5" /> Share on WhatsApp</Button>
        <Button variant="outline" onClick={copy} className="w-full gap-2">{copied ? <><Check className="size-5" /> Copied!</> : <><Copy className="size-5" /> Copy link</>}</Button>
        {navigator.share && <Button variant="outline" onClick={native} className="w-full gap-2"><Link2 className="size-5" /> More options</Button>}
        <button onClick={onClose} className="w-full text-center text-sm text-muted-foreground py-2">Cancel</button>
      </div>
    </div>
  );
}
