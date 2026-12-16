import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { UserAvatar } from './bits';
import StoryViewer from './StoryViewer';

const Circle = ({ onClick, label, children, className }) => (
  <button onClick={onClick} className={`grid w-[68px] shrink-0 justify-items-center gap-2 text-center md:w-[92px] md:gap-3 ${className ?? ''}`} aria-label={label}>
    <span className="relative">{children}</span>
    <span className="w-full truncate text-xs font-medium md:text-[13px]">{label}</span>
  </button>
);

export default function Stories() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [people, setPeople] = useState(null);
  const [viewerIdx, setViewerIdx] = useState(null);

  useEffect(() => { api.get('/users/nearby').then((r) => setPeople(r.people)).catch(() => setPeople([])); }, [user.radiusKm, user.lat]);

  return (
    <>
      <section aria-label="Neighbours and shops nearby" className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 noscroll md:mx-0 md:gap-4 md:px-0 md:pt-1">
        <Circle onClick={() => nav(`/people/${user.id}`)} label="Your story">
          <span className="block rounded-full border-2 border-border p-0.5 md:p-[3px]"><UserAvatar name={user.name} className="size-[58px] md:size-[78px] md:text-xl" /></span>
          <span className="absolute -right-0.5 -bottom-0.5 grid size-6 place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground"><Plus className="size-3.5" strokeWidth={3} /></span>
        </Circle>
        {(people ?? Array.from({ length: 5 })).map((p, i) => p ? (
          <Circle key={p.id} onClick={() => setViewerIdx(i)} label={p.name.split(' ')[0]}>
            <span className={`block rounded-full p-[2.5px] md:p-[3px] ${p.online ? 'story-ring' : 'bg-border'}`}><span className="block rounded-full bg-card p-0.5"><UserAvatar name={p.name} className="size-[56px] md:size-[74px] md:text-xl" /></span></span>
            {p.online && <span className="absolute inset-x-0 -bottom-2 mx-auto w-fit rounded-md bg-lime px-1.5 py-0.5 text-[9px] leading-none font-extrabold tracking-wide text-[#14210a] uppercase md:text-[10px]">Online</span>}
          </Circle>) : <div key={i} className="grid w-[68px] shrink-0 justify-items-center gap-1.5 md:w-[92px]"><div className="size-16 animate-pulse rounded-full bg-muted md:size-20" /><div className="h-3 w-10 animate-pulse rounded bg-muted" /></div>)}
      </section>
      {viewerIdx != null && people && (
        <StoryViewer people={people} startIndex={viewerIdx} onClose={() => setViewerIdx(null)} />
      )}
    </>
  );
}
