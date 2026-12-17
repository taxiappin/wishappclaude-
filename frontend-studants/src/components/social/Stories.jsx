import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { UserAvatar } from './bits';
import StoryViewer from './StoryViewer';

const Circle = ({ onClick, label, children, className }) => (
  <button onClick={onClick} className={`grid w-[72px] shrink-0 justify-items-center gap-2 text-center md:w-[88px] md:gap-2.5 ${className ?? ''}`} aria-label={label}>
    <span className="relative">{children}</span>
    <span className="w-full truncate text-[11px] font-semibold md:text-[12px]">{label}</span>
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
      <section aria-label="Neighbours and shops nearby" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 noscroll md:mx-0 md:gap-3 md:px-0 md:pt-1">
        <Circle onClick={() => nav(`/people/${user.id}`)} label="Your story">
          <span className="block rounded-full border-[2.5px] border-border p-[2px] md:p-[3px]"><UserAvatar name={user.name} className="size-[54px] md:size-[68px] md:text-lg" /></span>
          <span className="absolute -right-0.5 -bottom-0.5 grid size-6 place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow-md"><Plus className="size-3.5" strokeWidth={3} /></span>
        </Circle>
        {(people ?? Array.from({ length: 5 })).map((p, i) => p ? (
          <Circle key={p.id} onClick={() => setViewerIdx(i)} label={p.name.split(' ')[0]}>
            <span className={`block rounded-full p-[2.5px] md:p-[3px] ${p.online ? 'story-ring' : 'bg-gradient-to-br from-border to-muted'}`}><span className="block rounded-full bg-card p-[2px]"><UserAvatar name={p.name} className="size-[52px] md:size-[66px] md:text-lg" /></span></span>
            {p.online && <span className="absolute inset-x-0 -bottom-1.5 mx-auto w-fit rounded-md bg-lime px-1.5 py-0.5 text-[8px] leading-none font-extrabold tracking-wider text-[#14210a] uppercase shadow-sm md:text-[9px]">Live</span>}
          </Circle>) : <div key={i} className="grid w-[72px] shrink-0 justify-items-center gap-1.5 md:w-[88px]"><div className="size-[58px] animate-pulse rounded-full bg-muted md:size-[72px]" /><div className="h-3 w-10 animate-pulse rounded bg-muted" /></div>)}
      </section>
      {viewerIdx != null && people && (
        <StoryViewer people={people} startIndex={viewerIdx} onClose={() => setViewerIdx(null)} />
      )}
    </>
  );
}
