import { ArrowLeft, MessageCircle, Search, Send, ShieldCheck, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '@/api';
import { useAuth, useRealtime } from '@/auth';
import { Empty, UserAvatar } from '@/components/social/bits';
import { Chips } from '@/components/social/FilterSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ago, hasLink, LINK_MESSAGE } from '@/meta';

const FILTERS = [['all', 'ALL'], ['service', 'Services'], ['job', 'Jobs'], ['buy,sell', 'Buy and sell'], ['match', 'Match'], ['task', 'Tasks']];

export default function Chats() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const [convs, setConvs] = useState([]);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [flt, setFlt] = useState('all');
  const end = useRef();
  const loadConvs = useCallback(() => api.get('/chats').then((r) => setConvs(r.conversations)), []);
  useEffect(() => { loadConvs(); }, [loadConvs]);
  useEffect(() => { setMsgs([]); if (id) api.get(`/chats/${id}/messages`).then((r) => setMsgs(r.messages)); }, [id]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs]);
  useRealtime(useCallback((ev) => {
    if (ev.type === 'message') { if (String(ev.conversationId) === id) setMsgs((m) => (m.some((x) => x.id === ev.message.id) ? m : [...m, ev.message])); loadConvs(); }
    else if (ev.type === 'conversation') loadConvs();
  }, [id, loadConvs]));
  const send = async (e) => {
    e.preventDefault(); const body = text.trim(); if (!body) return;
    if (hasLink(body)) { toast.error(LINK_MESSAGE); return; }
    try {
      const { message } = await api.post(`/chats/${id}/messages`, { body }); setText('');
      setMsgs((m) => (m.some((x) => x.id === message.id) ? m : [...m, message]));
    } catch (x) { toast.error(x.message); }
  };

  const c = convs.find((x) => String(x.id) === id);
  const shown = convs.filter((c) => (flt === 'all' || flt.split(',').includes(c.category)) && `${c.title} ${c.members} ${c.postTitle ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className={cn('md:grid md:h-[calc(100dvh-6rem)] md:grid-cols-[24rem_minmax(0,1fr)] md:overflow-hidden md:rounded-3xl md:border md:bg-card', id && 'fixed inset-0 z-40 bg-card md:static')}>
      <section aria-label="Chats" className={cn('min-w-0 gap-4 overflow-y-auto md:border-r md:p-3', id ? 'hidden md:grid md:content-start' : 'grid content-start')}>
        <div className="relative"><Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Search chats" className="rounded-full pl-9" placeholder="Search chats" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Chips value={flt} onChange={setFlt} className="flex-nowrap overflow-x-auto [scrollbar-width:none] [&>button]:shrink-0" options={FILTERS.map(([value, label]) => ({ value, label: value === 'all' ? `ALL (${convs.length})` : label }))} />
      <div className="grid min-w-0 gap-2.5 [&>*]:min-w-0">{shown.map((c) => (
        <Link key={c.id} to={`/chats/${c.id}`} className="card-surface press flex min-w-0 items-center gap-3 overflow-hidden p-3.5">
          <UserAvatar name={c.isGroup ? c.title : c.members || c.title} className="size-12" />
          <div className="min-w-0 flex-1"><div className="flex items-baseline justify-between gap-2"><b className="truncate">{c.isGroup ? c.title : c.members || c.title}</b><span className="text-xs text-muted-foreground">{c.lastAt ? ago(c.lastAt) : ''}</span></div>
            <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">{c.isGroup && <Users className="size-3.5 shrink-0" />}<span className="truncate">{c.isGroup ? c.members : c.postTitle ? `About: ${c.postTitle}` : c.title} · {c.lastMessage ?? 'No messages yet'}</span></p></div></Link>))}</div>
      {!shown.length && <Empty icon={MessageCircle} title="No chats yet">Choose proposals on one of your wishes to start a chat.</Empty>}
      </section>
      <section aria-label="Conversation" className={cn('min-w-0 flex-col bg-[#e9eef6] dark:bg-[#0f1328]', id ? 'flex h-dvh md:h-auto md:min-h-0' : 'hidden md:grid md:place-items-center')}>
        {id ? (<>
        <header className="flex items-center gap-3 border-b bg-card px-3 pt-[max(.625rem,env(safe-area-inset-top))] pb-2.5 md:pt-2.5">
          <button className="grid size-10 place-items-center rounded-full hover:bg-secondary md:hidden" aria-label="Back to chats" onClick={() => nav('/chats')}><ArrowLeft className="size-5" /></button>
          <UserAvatar name={c?.members || c?.title} className="size-10" />
          <div className="min-w-0 flex-1 leading-tight"><b className="block truncate">{c?.title ?? 'Chat'}</b><span className="block truncate text-xs text-muted-foreground">{c?.isGroup ? `Group · ${c.members}` : c?.postTitle ? `About: ${c.postTitle}` : c?.members}</span></div></header>
        <p className="flex items-center justify-center gap-1.5 bg-card/80 px-3 py-1.5 text-center text-xs text-muted-foreground"><ShieldCheck className="size-3.5 shrink-0" />For your safety, links can't be shared here. Keep payments and details inside Wishapp.</p>
        <div className="flex flex-1 flex-col gap-1.5 overflow-auto px-3 py-3">{msgs.map((m) => { const me = m.senderId === user.id; return (
          <div key={m.id} className={cn('bubble grid max-w-[80%] gap-0.5', me ? 'me self-end' : 'them self-start')}>{!me && <b className="text-[12px] text-primary">{m.senderName}</b>}<span>{m.body}</span><span className="self-end text-[10px] text-muted-foreground">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>); })}<div ref={end} /></div>
        <form className="flex items-center gap-2 border-t bg-card p-2.5 pb-[max(.625rem,env(safe-area-inset-bottom))]" onSubmit={send}>
          <Input aria-label="Message" aria-invalid={hasLink(text) || undefined} className="h-11 rounded-full bg-muted aria-invalid:ring-2 aria-invalid:ring-destructive" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message" maxLength={4000} />
          <Button size="icon" aria-label="Send" className="size-11"><Send /></Button></form>
        </>) : <Empty icon={MessageCircle} title="Pick a chat">Choose a conversation on the left, or start one from a wish or a provider.</Empty>}
      </section>
    </div>
  );
}
