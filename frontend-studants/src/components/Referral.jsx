import { Check, Copy, Share2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '@/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function Referral() {
  const [data, setData] = useState(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => { api.get('/referral').then(setData).catch(() => {}); }, []);
  if (!data) return null;
  const link = `${window.location.origin}/register?ref=${data.code}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); toast.success('Copied!'); setTimeout(() => setCopied(false), 2000); }
    catch { toast.error('Copy failed'); }
  };
  const share = () => {
    const msg = encodeURIComponent(`Join me on Wishapp! Post your wish, your neighbourhood fulfils it.\n${link}`);
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };
  return (
    <div className="rounded-2xl border bg-card p-4 space-y-3">
      <div className="flex items-center gap-2 font-semibold"><Users className="size-5 text-primary" /> Invite friends</div>
      <p className="text-sm text-muted-foreground">Share your code and earn priority placement when friends join.</p>
      <div className="flex items-center gap-2 rounded-xl bg-muted px-4 py-2.5 font-mono text-lg tracking-widest">{data.code}
        <button onClick={copy} className="ml-auto">{copied ? <Check className="size-5 text-green-600" /> : <Copy className="size-5 text-muted-foreground" />}</button>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={share} className="flex-1 gap-1.5"><Share2 className="size-4" /> Share on WhatsApp</Button>
      </div>
      {data.count > 0 && <p className="text-sm text-muted-foreground">{data.count} friend{data.count !== 1 ? 's' : ''} joined with your code</p>}
    </div>
  );
}
