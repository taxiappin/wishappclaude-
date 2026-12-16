import { useState } from 'react';
import { AlertTriangle, Ban, Flag } from 'lucide-react';
import { api } from '@/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const REASONS = ['Spam or scam', 'Inappropriate content', 'Harassment', 'Fake profile', 'Other'];

export function ReportDialog({ targetId, targetType = 'post', onClose }) {
  const [reason, setReason] = useState('');
  const [custom, setCustom] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const r = reason === 'Other' ? custom : reason;
    if (!r || r.length < 5) return toast.error('Please select or describe the reason');
    setLoading(true);
    try {
      await api.post(`/reports/${targetId}`, { reason: r, targetType });
      toast.success('Report submitted');
      onClose();
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center bg-black/50" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-card p-5 space-y-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-2 text-destructive font-semibold"><Flag className="size-5" /> Report</div>
        <div className="space-y-2">
          {REASONS.map(r => (
            <label key={r} className="flex items-center gap-2 rounded-xl border p-3 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/5">
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-primary" />
              <span className="text-sm">{r}</span>
            </label>
          ))}
          {reason === 'Other' && <textarea className="w-full rounded-xl border p-3 text-sm" rows={2} placeholder="Describe the issue..." value={custom} onChange={e => setCustom(e.target.value)} />}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button variant="destructive" onClick={submit} disabled={loading} className="flex-1">{loading ? 'Sending...' : 'Submit report'}</Button>
        </div>
      </div>
    </div>
  );
}

export function BlockButton({ userId, userName, onBlock }) {
  const [loading, setLoading] = useState(false);
  const block = async () => {
    if (!confirm(`Block ${userName}? They won't be able to see your wishes or contact you.`)) return;
    setLoading(true);
    try {
      await api.post(`/blocks/${userId}`);
      toast.success(`${userName} blocked`);
      onBlock?.();
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };
  return <button onClick={block} disabled={loading} className="flex items-center gap-1.5 text-sm text-destructive hover:underline"><Ban className="size-4" /> Block</button>;
}
