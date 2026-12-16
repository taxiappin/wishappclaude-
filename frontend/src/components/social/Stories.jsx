import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { UserAvatar } from './bits';

const Tile = ({ to, label, children }) => (
  <Link to={to} className="grid w-[68px] shrink-0 justify-items-center gap-1.5 text-center"><span className="relative">{children}</span><span className="w-full truncate text-xs font-medium">{label}</span></Link>
);
export default function Stories() {
  const { user } = useAuth();
  const [people, setPeople] = useState(null);
  useEffect(() => { api.get('/users/nearby').then((r) => setPeople(r.people)).catch(() => setPeople([])); }, [user.radiusKm, user.lat]);
  return (
    <section aria-label="Neighbours and shops nearby" className="-mx-4 flex gap-3 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <Tile to={`/people/${user.id}`} label="Yours">
        <span className="block rounded-full border-2 border-border p-0.5"><UserAvatar name={user.name} className="size-[58px]" /></span>
        <span className="absolute -right-0.5 -bottom-0.5 grid size-6 place-items-center rounded-full border-2 border-background bg-primary text-primary-foreground"><Plus className="size-3.5" strokeWidth={3} /></span>
      </Tile>
      {(people ?? Array.from({ length: 5 })).map((p, i) => p ? (
        <Tile key={p.id} to={`/people/${p.id}`} label={p.name.split(' ')[0]}>
          <span className={`block rounded-full border-2 p-0.5 ${p.online ? 'border-sun' : 'border-border'}`}><UserAvatar name={p.name} className="size-[58px]" /></span>
          {p.online && <span className="absolute right-0 bottom-0.5 size-4 rounded-full border-2 border-background bg-success" aria-label="Online" />}
        </Tile>) : <div key={i} className="grid w-[68px] shrink-0 justify-items-center gap-1.5"><div className="size-16 animate-pulse rounded-full bg-muted" /><div className="h-3 w-10 animate-pulse rounded bg-muted" /></div>)}
    </section>
  );
}
