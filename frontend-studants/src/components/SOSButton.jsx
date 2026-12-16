import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function SOSButton() {
  const [loading, setLoading] = useState(false);
  const send = async () => {
    if (!confirm('Send SOS to everyone within 1 km? Use only in real emergencies.')) return;
    setLoading(true);
    try {
      await api.post('/sos', { message: 'I need immediate help!' });
      toast.success('SOS sent! Nearby people have been alerted.');
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };
  return <Button variant="destructive" size="sm" onClick={send} disabled={loading} className="gap-1.5"><AlertTriangle className="size-4" /> SOS</Button>;
}
