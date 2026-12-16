import { Flame } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, toGo } from '@/api';
import { ArtCover } from '@/components/brand/CategoryArt';
import { CATS, inr } from '@/meta';

/** "Offers near you": promo-style horizontal rail, so offers carry more visual weight than requests. */
export default function OffersRail() {
  const [offers, setOffers] = useState([]);
  useEffect(() => { api.get('/posts?all=1&intent=offer&limit=8').then((r) => setOffers(r.posts)).catch(() => {}); }, []);
  if (!offers.length) return null;
  return (
    <section aria-label="Offers near you" className="panel panel-mint grid gap-3 p-5">
      <div><span className="eyebrow">Fresh from your street</span><h2 className="display tilt text-[2rem]">Offers near you</h2></div>
      <div className="snap-x-row -mx-5 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {offers.map((p) => (
          <Link key={p.id} to={`/posts/${p.id}`} className="press lift w-[78%] shrink-0 overflow-hidden rounded-[1.125rem] bg-card">
            {p.images?.[0] ? <img src={p.images[0]} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" /> : <ArtCover cat={p.category} className="aspect-[16/9]" />}
            <div className="grid gap-1 p-3.5"><span className="flex items-center gap-1.5 text-xs font-semibold text-warm-foreground"><Flame className="size-3.5" />{toGo(p.expiresAt)} · {CATS[p.category].label}</span>
              <b className="line-clamp-2 leading-snug">{p.title}</b><span className="text-sm text-muted-foreground">{p.author.name}{p.price != null && ` · ${inr(p.price)}`}</span></div>
          </Link>))}
      </div>
    </section>
  );
}
