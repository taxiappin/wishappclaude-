import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArtTile } from '@/components/brand/CategoryArt';
import { Button } from '@/components/ui/button';

/** Sun-yellow brand hero with a tilted headline, Telugu line and floating category stickers. */
export default function HomeHero() {
  return (
    <section className="panel panel-sun relative grid gap-3 overflow-hidden p-5 pt-6">
      <span className="eyebrow">Real neighbours. Real answers.</span>
      <h1 className="display tilt-lg relative z-10 text-[2.9rem]">Post a wish<br />Get proposals<small className="block text-[.62em]">Live closer</small></h1>
      <p className="telugu relative z-10 text-lg leading-tight">మీ కోరిక, మీ వీధి తీరుస్తుంది</p>
      <Button asChild variant="ink" className="relative z-10 w-fit"><Link to="/add">Add a wish<ArrowRight /></Link></Button>
      <div className="pointer-events-none absolute -right-3 top-5 grid gap-2" aria-hidden>
        <ArtTile cat="service" size={74} className="float -rotate-6 rounded-3xl border-[3px] border-ink shadow-[0_4px_0_rgb(29_26_61/.3)]" />
        <ArtTile cat="sell" size={64} className="float ml-8 rotate-6 rounded-3xl border-[3px] border-ink shadow-[0_4px_0_rgb(29_26_61/.3)]" />
      </div>
    </section>
  );
}
