import { ArrowLeft, CheckCircle2, MessageCircle, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { Stars, UserAvatar, Verified } from '@/components/social/bits';
import { WishCard } from '@/components/social/PostCard';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { inr } from '@/meta';

let checkoutPromise;
const loadCheckout = () => (checkoutPromise ??= new Promise((res, rej) => {
  const el = document.createElement('script'); el.src = 'https://checkout.razorpay.com/v1/checkout.js';
  el.onload = res; el.onerror = () => { checkoutPromise = null; rej(new Error('Could not load the payment window.')); }; document.head.appendChild(el);
}));

function RatingPicker({ value, onChange }) {
  return <div className="flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => (
    <button key={n} type="button" role="radio" aria-checked={n === value} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)} className="rounded p-0.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
      <svg viewBox="0 0 24 24" className={cn('size-8', n <= value ? 'fill-star text-star' : 'text-border')} fill={n <= value ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.75"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" /></svg></button>))}</div>;
}

export default function PostDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [post, setPost] = useState(null);
  const [err, setErr] = useState('');
  const [proposals, setProposals] = useState([]);
  const [sel, setSel] = useState(new Set());
  const [form, setForm] = useState({ message: '', price: '' });
  const [amount, setAmount] = useState('');
  const [rate, setRate] = useState({ proposalId: '', stars: 0 });
  const [busy, setBusy] = useState('');
  const owner = post?.author.id === user.id;

  const refresh = async () => setPost((await api.get(`/posts/${id}`)).post);
  useEffect(() => {
    api.get(`/posts/${id}`).then(async (r) => {
      setPost(r.post);
      if (r.post.author.id === user.id && r.post.category !== 'donation') setProposals((await api.get(`/posts/${id}/proposals`)).proposals);
    }).catch((e) => setErr(e.message));
  }, [id, user.id]);

  const run = (key, fn) => async (e) => { e?.preventDefault?.(); setErr(''); setBusy(key); try { await fn(); } catch (x) { toast.error(x.message); } finally { setBusy(''); } };
  const propose = run('propose', async () => { await api.post(`/posts/${id}/proposals`, { message: form.message, ...(form.price !== '' && { price: Number(form.price) }) }); toast.success('Proposal sent'); setForm({ message: '', price: '' }); });
  const startChat = run('chat', async () => { const { conversationId } = await api.post(`/posts/${id}/group`, { proposalIds: [...sel] }); nav(`/chats/${conversationId}`); });
  const fulfill = run('fulfill', async () => {
    await api.post(`/posts/${id}/fulfill`, { ...(rate.proposalId && { proposalId: Number(rate.proposalId) }), ...(rate.stars && { stars: rate.stars }) });
    toast.success('Marked as fulfilled'); await refresh();
  });
  const donate = run('donate', async () => {
    const d = await api.post(`/posts/${id}/donations`, { amount: Number(amount) });
    if (d.mode === 'mock') { await api.post(`/donations/${d.donationId}/mock-pay`); toast.success('Test payment received'); setAmount(''); return refresh(); }
    await loadCheckout();
    await new Promise((resolve) => {
      const rzp = new window.Razorpay({
        key: d.keyId, order_id: d.orderId, amount: d.amountPaise, currency: 'INR', name: 'Wishapp', description: post.title, prefill: { name: user.name, email: user.email },
        handler: async (r) => {
          try { await api.post(`/donations/${d.donationId}/verify`, { paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }); toast.success('Thank you. Your donation was received.'); setAmount(''); await refresh(); }
          catch (x) { toast.error(`${x.message} If you were charged, it will appear shortly.`); }
          resolve();
        },
        modal: { ondismiss: () => { toast('Payment cancelled'); resolve(); } },
      });
      rzp.on('payment.failed', (f) => toast.error(f.error?.description || 'Payment failed.')); rzp.open();
    });
  });
  const toggle = (pid) => setSel((s) => { const n = new Set(s); if (n.has(pid)) n.delete(pid); else n.add(pid); return n; });

  if (err && !post) return <Alert variant="destructive"><AlertDescription>{err}</AlertDescription></Alert>;
  if (!post) return <div className="grid gap-3"><Skeleton className="h-10 w-24" /><Skeleton className="h-80 rounded-xl" /></div>;
  const live = post.status === 'active';
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between"><Button variant="ghost" size="sm" onClick={() => nav(-1)}><ArrowLeft />Back</Button><span className="font-mono text-xs text-muted-foreground">{post.code}</span></div>
      <WishCard post={post} detail onDeleted={() => nav('/activity')} />

      {!owner && post.category === 'donation' && live && (
        <Card className="p-4"><form className="grid gap-3" onSubmit={donate}><h2 className="font-semibold">Donate</h2>
          <Field label="Amount (₹)" hint="Minimum ₹10. Payments are processed securely by Razorpay.">{(fid) => <Input id={fid} type="number" inputMode="numeric" min={10} step={1} required value={amount} onChange={(e) => setAmount(e.target.value)} />}</Field>
          <Button disabled={busy === 'donate'}>{busy === 'donate' ? 'Processing…' : 'Donate'}</Button></form></Card>)}

      {!owner && post.category !== 'donation' && live && (
        <Card className="p-4"><form className="grid gap-3" onSubmit={propose}><h2 className="font-semibold">{post.intent === 'offer' ? 'Get in touch' : 'Send a proposal'}</h2>
          <Field label="Message">{(fid) => <Textarea id={fid} required rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="What can you do, and when?" />}</Field>
          <Field label="Your quote (₹)" optional>{(fid) => <Input id={fid} type="number" inputMode="numeric" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />}</Field>
          <Button disabled={busy === 'propose'}><Send />{busy === 'propose' ? 'Sending…' : 'Send proposal'}</Button></form></Card>)}

      {owner && post.category !== 'donation' && (
        <section className="grid gap-3">
          <div className="flex items-baseline justify-between"><h2 className="text-lg font-semibold">Proposals</h2><span className="text-sm text-muted-foreground">{proposals.length} received</span></div>
          {proposals.map((p) => (
            <Card key={p.id} className="p-4"><label className="flex cursor-pointer items-start gap-3">
              <Checkbox checked={sel.has(p.id)} onCheckedChange={() => toggle(p.id)} aria-label={`Select ${p.name}`} className="mt-1" />
              <UserAvatar name={p.name} className="size-10" />
              <div className="grid min-w-0 flex-1 gap-1">
                <div className="flex flex-wrap items-center gap-2"><b>{p.name}</b>{p.verified ? <Verified /> : null}{p.price != null && <Badge variant="accent">{inr(p.price)}</Badge>}{p.status === 'shortlisted' && <Badge variant="success">Shortlisted</Badge>}</div>
                {p.rating && <Stars value={p.rating} size={12} count={p.ratingCount} />}<p className="text-[15px]">{p.message}</p></div>
            </label></Card>))}
          {!proposals.length && <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No proposals yet. They appear here as neighbours reply.</p>}
          {sel.size > 0 && <Button size="lg" disabled={busy === 'chat'} onClick={startChat}><MessageCircle />{sel.size === 1 ? 'Chat with 1 person' : `Start group chat with ${sel.size}`}</Button>}
          {live && (
            <Card className="gap-3 p-4"><h3 className="font-semibold">Is this wish done?</h3>
              <Field label="Fulfilled by">{(fid) => <NativeSelect id={fid} value={rate.proposalId} onChange={(e) => setRate({ ...rate, proposalId: e.target.value })}>
                <option value="">Someone else, or outside Wishapp</option>{proposals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</NativeSelect>}</Field>
              {rate.proposalId && <div className="grid gap-1.5"><span className="text-sm font-medium">Rate their work</span><RatingPicker value={rate.stars} onChange={(stars) => setRate({ ...rate, stars })} /></div>}
              <Button variant="outline" disabled={busy === 'fulfill'} onClick={fulfill}><CheckCircle2 />Mark as fulfilled</Button></Card>)}
        </section>)}
    </div>
  );
}
