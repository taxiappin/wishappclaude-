import { Megaphone } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function PromoteDialog({ postId, onClose }) {
  const [days, setDays] = useState(7);
  const [amount, setAmount] = useState(100);
  const [loading, setLoading] = useState(false);
  const submit = async () => {
    setLoading(true);
    try {
      await api.post(`/posts/${postId}/promote`, { days, amount });
      toast.success(`Wish promoted for ${days} days!`);
      onClose();
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };
  return (
    <div className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center bg-black/50" onClick={onClose}>
      <div className="w-full max-w-sm rounded-t-2xl sm:rounded-2xl bg-card p-5 space-y-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-2 font-semibold"><Megaphone className="size-5 text-primary" /> Promote this wish</div>
        <p className="text-sm text-muted-foreground">Your wish will appear at the top of feeds for more visibility.</p>
        <div className="space-y-2">
          <label className="text-sm font-medium">Duration (days)</label>
          <Input type="number" min={1} max={30} value={days} onChange={e => setDays(Number(e.target.value))} />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Budget (₹)</label>
          <Input type="number" min={10} max={5000} value={amount} onChange={e => setAmount(Number(e.target.value))} />
        </div>
        <p className="text-xs text-muted-foreground">₹{amount} for {days} days = ₹{Math.round(amount / days)}/day</p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button onClick={submit} disabled={loading} className="flex-1">{loading ? 'Promoting...' : `Promote ₹${amount}`}</Button>
        </div>
      </div>
    </div>
  );
}
