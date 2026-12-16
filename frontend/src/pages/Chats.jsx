import { ArrowLeft, MessageCircle, Search, Send, Users } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '@/api';
import { useAuth, useRealtime } from '@/auth';
import { Empty, UserAvatar } from '@/components/social/bits';
import { Chips } from '@/components/social/FilterSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ago } from '@/meta';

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
    e.preventDefault(); const body = text.trim(); if (!body) return; setText('');
    const { message } = await api.post(`/chats/${id}/messages`, { body });
    setMsgs((m) => (m.some((x) => x.id === message.id) ? m : [...m, message]));
  };

  if (id) {
    const c = convs.find((x) => String(x.id) === id);
    return (
      <div className="mx-auto flex h-dvh max-w-xl flex-col bg-background">
        <header className="flex items-center gap-3 border-b bg-card px-3 py-2.5">
          <Button variant="ghost" size="icon-sm" aria-label="Back to chats" onClick={() => nav('/chats')}><ArrowLeft /></Button>
          <UserAvatar name={c?.members || c?.title} className="size-9" />
          <div className="min-w-0 flex-1 leading-tight"><b className="block truncate">{c?.title ?? 'Chat'}</b><span className="block truncate text-xs text-muted-foreground">{c?.members}</span></div></header>
        <div className="flex flex-1 flex-col gap-2 overflow-auto p-4">{msgs.map((m) => (
          <div key={m.id} className={cn('grid max-w-[80%] gap-0.5 rounded-2xl px-3.5 py-2 text-[15px]', m.senderId === user.id ? 'self-end rounded-br-md bg-primary text-primary-foreground' : 'self-start rounded-bl-md border bg-card')}>
            {m.senderId !== user.id && <b className="text-xs opacity-70">{m.senderName}</b>}<span>{m.body}</span></div>))}<div ref={end} /></div>
        <form className="flex gap-2 border-t bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" onSubmit={send}>
          <Input aria-label="Message" className="rounded-full" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" maxLength={4000} />
          <Button size="icon" aria-label="Send"><Send /></Button></form>
      </div>);
  }
  const shown = convs.filter((c) => (flt === 'all' || flt.split(',').includes(c.category)) && `${c.title} ${c.members}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="grid gap-4">
      <h1 className="display tilt text-[2.4rem]">Chats</h1>
      <div className="relative"><Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Search chats" className="rounded-full pl-9" placeholder="Search chats" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Chips value={flt} onChange={setFlt} className="flex-nowrap overflow-x-auto [scrollbar-width:none] [&>button]:shrink-0" options={FILTERS.map(([value, label]) => ({ value, label: value === 'all' ? `ALL (${convs.length})` : label }))} />
      <div className="grid gap-3">{shown.map((c) => (
        <Link key={c.id} to={`/chats/${c.id}`} className="flex items-center gap-3 rounded-2xl border bg-card p-3.5 shadow-xs hover:bg-secondary">
          <UserAvatar name={c.members || c.title} className="size-12" />
          <div className="min-w-0 flex-1"><div className="flex items-baseline justify-between gap-2"><b className="truncate">{c.members || c.title}</b><span className="text-xs text-muted-foreground">{c.lastAt ? ago(c.lastAt) : ''}</span></div>
            <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">{c.isGroup && <Users className="size-3.5 shrink-0" />}<span className="truncate">{c.title} · {c.lastMessage ?? 'No messages yet'}</span></p></div></Link>))}</div>
      {!shown.length && <Empty icon={MessageCircle} title="No chats yet">Choose proposals on one of your wishes to start a chat.</Empty>}
    </div>
  );
}
