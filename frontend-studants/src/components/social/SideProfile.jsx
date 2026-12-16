import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { UserAvatar } from './bits';

const handle = (n) => `@${n.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;

export default function SideProfile() {
  const { user } = useAuth(); const nav = useNavigate();
  const [person, setPerson] = useState(null); const [wishes, setWishes] = useState(null);
  useEffect(() => {
    api.get(`/users/${user.id}`).then((r) => setPerson(r.person)).catch(() => {});
    api.get('/posts?mine=1').then((r) => setWishes(r.posts.length)).catch(() => {});
  }, [user.id]);
  const stats = [['Wishes', wishes ?? '–'], ['Fulfilled', person?.fulfilledCount ?? '–'], ['Rating', person?.rating ?? '–']];
  return (
    <div className="grid gap-2 border-b pb-3">
      <button onClick={() => nav('/profile')} className="flex items-center gap-3 text-left" aria-label="Open your profile">
        <span className="story-ring shrink-0 rounded-full p-[2px]"><span className="block rounded-full bg-card p-[2px]"><UserAvatar name={user.name} className="size-11 text-sm" /></span></span>
        <div className="min-w-0"><b className="block truncate text-[15px] leading-tight font-semibold">{user.name}</b>
          <span className="block truncate text-[12px] text-muted-foreground">{handle(user.name)}</span></div>
      </button>
      <dl className="grid grid-cols-3 divide-x text-center">
        {stats.map(([k, v]) => <div key={k} className="px-1"><dd className="font-display text-[16px] leading-tight font-bold">{v}</dd><dt className="text-[11px] text-muted-foreground">{k}</dt></div>)}
      </dl>
    </div>
  );
}
