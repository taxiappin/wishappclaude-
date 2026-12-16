import { ArrowRight, CalendarCheck, Check, HandHeart, MapPin, MessageCircle, Store, Timer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Glyph, LogoMark } from '@/components/brand/Logo';
import { ArtCover, ArtTile } from '@/components/brand/CategoryArt';

const Mark = ({ children }) => <span className="mark">{children}</span>;
const Sticker = ({ children, dark }) => <span className={`inline-flex h-7 w-fit items-center justify-self-start rounded-full px-3.5 text-[12px] font-bold ${dark ? 'bg-[#1e2133] text-white' : 'bg-lime text-[#14210a]'}`}>{children}</span>;
const Pill = ({ children, className = '', style }) => <span style={style} className={`drift inline-flex rounded-full border-2 border-white/85 px-4 py-1.5 text-[15px] font-bold ${className.includes('text-') ? '' : 'text-white'} ${className}`}>{children}</span>;
const Poster = ({ tone = 'white', className = '', children, id }) => {
  const t = { blue: 'bg-gradient-to-br from-[#0b4dff] to-[#3d77ff] text-white', navy: 'bg-[#1e2133] text-white', lime: 'bg-lime text-[#14210a]', white: 'border bg-card shadow-[var(--shadow-card)]', soft: 'bg-[#e6f0ff]' }[tone];
  return <section id={id} className={`relative min-w-0 overflow-hidden rounded-[28px] p-6 md:p-8 ${t} ${className}`}>{children}</section>;
};
const H2 = ({ children, className = '' }) => <h2 className={`font-display text-[clamp(1.9rem,4.4vw,3.1rem)] leading-[1.05] font-extrabold tracking-tight ${className}`}>{children}</h2>;
const Cta = ({ to, children, tone = 'lime' }) => <Link to={to} className={`inline-flex h-13 items-center justify-center gap-2 rounded-full px-7 text-base font-bold transition-transform active:scale-[.98] ${tone === 'lime' ? 'bg-lime text-[#14210a]' : tone === 'dark' ? 'bg-[#1e2133] text-white' : 'border-2 border-white/85 text-white'}`}>{children}</Link>;

const STEPS = [
  ['01', 'Post a wish', 'Say what you need, sell or want to share. Add photos, a budget and the day it expires.', 'blue'],
  ['02', 'Neighbours see it', 'People within 10, 20 or 50 km of you see it, even if they do not follow you.', 'navy'],
  ['03', 'Proposals arrive', 'Shops and professionals reply with a price and a message. Cheapest first.', 'lime'],
  ['04', 'Chat and choose', 'Pick the best one, or tick several and turn them into a group chat.', 'white'],
];
const FAQ = [
  ['Who can see my wish?', 'Only people inside the distance you choose: 10, 20 or 50 km. They do not need to follow you.'],
  ['What happens when a post expires?', 'It disappears from everyone’s feed on the date you set. Expired posts are hidden from all users straight away.'],
  ['Is donating safe?', 'Donation requests are checked by our team before they go live, and payments are confirmed by the payment provider, never by the browser.'],
  ['Do I pay to book a provider?', 'Booking is free. You agree the price with the provider and pay them directly.'],
];

export default function Landing() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[72rem] items-center gap-4 px-4 md:px-6">
          <Link to="/welcome" className="flex items-center gap-2.5" aria-label="Wishapp home"><Glyph size={40} /><span className="font-display text-xl font-extrabold">Wishapp</span></Link>
          <nav aria-label="Sections" className="ml-6 hidden items-center gap-6 text-[15px] font-semibold text-muted-foreground lg:flex">
            <a href="#how" className="hover:text-foreground">How it works</a><a href="#sellers" className="hover:text-foreground">For shops</a><a href="#donate" className="hover:text-foreground">Donations</a><a href="#about" className="hover:text-foreground">About</a>
          </nav>
          <span className="flex-1" />
          <Link to="/login" className="whitespace-nowrap px-2 text-[15px] font-bold">Log in</Link>
          <Link to="/join" className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-primary px-4 text-[15px] font-bold text-white">Get started</Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-[72rem] gap-4 px-4 py-4 md:gap-5 md:px-6 md:py-6">
        {/* Hero */}
        <Poster tone="blue" className="min-h-[30rem] p-7 md:p-12">
          <div className="relative z-10 grid max-w-[40rem] gap-6">
            <Sticker>Hyperlocal wishes</Sticker>
            <h1 className="font-display text-[clamp(2.6rem,8vw,5.2rem)] leading-[1] font-extrabold tracking-tight">Don’t search for it. <Mark>Just wish for it.</Mark></h1>
            <p className="max-w-[34rem] text-lg text-white/85 md:text-xl">Post what you need, sell or offer. Neighbours within 10, 20 or 50 km reply with proposals. Like Facebook and WhatsApp for the people next door.</p>
            <div className="flex flex-wrap gap-3"><Cta to="/join">Post your first wish<ArrowRight className="size-5" /></Cta><Cta to="/login" tone="ghost">Log in</Cta></div>
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[44%] lg:block">
            <Pill className="absolute top-[12%] left-[8%] [--d:0s]">Plumber</Pill><Pill className="absolute top-[26%] right-[8%] [--d:-2s] bg-white text-[#0b4dff]">iPhone 12</Pill>
            <Pill className="absolute top-[46%] left-[22%] [--d:-4s]">Maths tuition</Pill><Pill className="absolute top-[62%] right-[12%] [--d:-1s]">Carpool</Pill>
            <Pill className="absolute top-[80%] left-[10%] [--d:-3s] bg-lime text-[#14210a] border-lime">AC service</Pill>
          </div>
        </Poster>

        {/* Bento teaser */}
        <div className="grid gap-4 md:grid-cols-3 md:gap-5">
          <Poster tone="white" className="grid content-between gap-4 p-4 md:p-5">
            <div className="relative overflow-hidden rounded-2xl"><ArtCover cat="service" className="aspect-[16/10]" /><span className="absolute top-2.5 left-2.5"><Sticker>Service</Sticker></span></div>
            <div><h3 className="font-display text-lg font-extrabold">Need a plumber in Madhapur</h3><p className="text-sm text-muted-foreground">Leaking kitchen tap. Evening visit please.</p></div>
            <div className="flex items-center justify-between border-t pt-3 text-sm"><span className="inline-flex items-center gap-1 font-semibold text-muted-foreground"><MapPin className="size-4" />1.6 km</span><b className="text-primary">3 proposals</b></div>
          </Poster>
          <Poster tone="navy" className="grid content-center gap-2.5 p-5">
            <div className="max-w-[70%] rounded-2xl rounded-bl-sm bg-[#0b4dff] px-4 py-2.5 text-sm font-semibold">Hey! I can come at 6pm.</div>
            <div className="ml-auto max-w-[75%] rounded-2xl rounded-br-sm bg-lime px-4 py-2.5 text-sm font-semibold text-[#14210a]">Perfect. How much?</div>
            <div className="max-w-[60%] rounded-2xl rounded-bl-sm bg-[#0b4dff] px-4 py-2.5 text-sm font-semibold">₹600, washer included.</div>
            <div className="ml-auto max-w-[75%] rounded-2xl rounded-br-sm bg-lime px-4 py-2.5 text-sm font-semibold text-[#14210a]">Yes please. Let’s book it.</div>
          </Poster>
          <Poster tone="lime" className="grid content-between gap-6">
            <Sticker dark>Your radius</Sticker>
            <div><b className="font-display text-[clamp(2.4rem,5vw,3.4rem)] leading-none font-extrabold whitespace-nowrap">10 · 20 · 50</b><p className="mt-1 text-lg font-bold">km, your choice</p></div>
            <p className="text-sm font-medium">Wishes reach people nearby. Nobody else.</p>
          </Poster>
        </div>

        {/* How it works */}
        <div id="how" className="grid gap-4 pt-6 md:gap-5 md:pt-10">
          <div className="grid gap-3 px-1"><Sticker>How it works</Sticker><H2 className="max-w-[34rem]">Four steps from <Mark>wish</Mark> to done.</H2></div>
          <div className="grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-4">
            {STEPS.map(([n, t, d, tone]) => (
              <Poster key={n} tone={tone} className="grid min-h-[16rem] content-between gap-8">
                <b className="font-display text-5xl leading-none font-extrabold opacity-90">{n}</b>
                <div><h3 className="font-display text-2xl font-extrabold">{t}</h3><p className={`mt-2 text-[15px] ${tone === 'white' ? 'text-muted-foreground' : tone === 'lime' ? 'text-[#14210a]/80' : 'text-white/80'}`}>{d}</p></div>
              </Poster>))}
          </div>
        </div>

        {/* Audiences */}
        <div id="sellers" className="grid gap-4 pt-6 md:grid-cols-2 md:gap-5 md:pt-10">
          <Poster tone="soft">
            <Sticker>If you have a wish</Sticker><H2 className="mt-4">Find it nearby. Compare. Choose.</H2>
            <ul className="mt-6 grid gap-3 text-[16px]">{['Find services and products around you', 'Compare quotes and pick the best', 'Sell your things to the best offer', 'See local news, offers and events', 'Only see the topics you care about'].map((x) => <li key={x} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-primary" strokeWidth={3} />{x}</li>)}</ul>
          </Poster>
          <Poster tone="navy">
            <Sticker>If you run a shop or service</Sticker><H2 className="mt-4">Get leads without followers.</H2>
            <ul className="mt-6 grid gap-3 text-[16px] text-white/90">{['List your services with prices', 'Reply to wishes near you', 'Show offers to local people', 'Get booked for a day and time', 'Build a rating from real jobs'].map((x) => <li key={x} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-lime" strokeWidth={3} />{x}</li>)}</ul>
          </Poster>
        </div>

        {/* Booking + Donations */}
        <div className="grid gap-4 md:grid-cols-2 md:gap-5">
          <Poster tone="blue" id="book">
            <div className="flex items-start justify-between gap-4"><div><Sticker>Book nearby</Sticker><H2 className="mt-4">Pick a provider. Pick a time.</H2></div><CalendarCheck className="hidden size-14 shrink-0 text-lime sm:block" strokeWidth={1.6} /></div>
            <div aria-hidden className="mt-7 grid grid-cols-7 gap-2.5">{Array.from({ length: 21 }, (_, i) => <span key={i} className={`grid aspect-square place-items-center rounded-full text-sm font-bold ${[3, 9, 15].includes(i) ? 'bg-white text-[#0b4dff]' : [10].includes(i) ? 'bg-lime text-[#14210a]' : 'bg-white/20'}`}>{[3, 9, 15].includes(i) ? 1 : i === 10 ? 2 : ''}</span>)}</div>
            <p className="mt-6 text-white/85">Plumbers, tutors, cleaners and cooks near you, with prices and ratings. They confirm, do the job, and you rate it.</p>
          </Poster>
          <Poster tone="white" id="donate" className="grid content-between gap-6">
            <div><Sticker>Donations</Sticker><H2 className="mt-4">When a neighbour needs help, the whole area can step in.</H2></div>
            <div className="flex items-center gap-4 rounded-2xl bg-[#e6f0ff] p-4"><ArtTile cat="donation" size={72} /><div className="min-w-0 flex-1"><b className="block truncate font-display">Help Lakshmi’s surgery</b><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white"><div className="h-full w-[31%] rounded-full bg-primary" /></div><span className="mt-1 block text-sm text-muted-foreground">₹76,500 raised of ₹2,50,000</span></div></div>
            <p className="inline-flex items-start gap-2 text-sm text-muted-foreground"><HandHeart className="mt-0.5 size-4 shrink-0 text-primary" />Every request is checked by our team before it goes live. Sample data shown.</p>
          </Poster>
        </div>

        {/* About */}
        <Poster id="about" tone="navy" className="mt-2 p-7 md:p-12">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div className="grid gap-5"><Sticker>About Wishapp</Sticker><H2>Facebook and WhatsApp, <Mark>for the people next door.</Mark></H2>
              <p className="max-w-[36rem] text-lg text-white/80">Most of what you need is within a few kilometres: a plumber, a tutor, a second-hand sofa, a lift to work, a hand in an emergency. Wishapp puts all of it in one local feed, with chat built in, so you can ask, compare and decide without searching the whole internet.</p></div>
            <div className="grid gap-3">{[[Timer, 'Posts expire', 'You choose the date. After it, the post is hidden from everyone.'], [MapPin, 'Local by design', 'Your radius decides who sees what. No followers needed.'], [MessageCircle, 'Chat built in', 'Talk to one provider, or group several into one chat.'], [Store, 'Fair to small shops', 'Every shop gets seen by the neighbourhood, big or small.']].map(([I, t, d]) => (
              <div key={t} className="flex gap-4 rounded-2xl bg-white/[.07] p-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-lime text-[#14210a]"><I className="size-5" /></span><div><b className="font-display">{t}</b><p className="text-sm text-white/70">{d}</p></div></div>))}</div>
          </div>
        </Poster>

        {/* FAQ */}
        <div className="grid gap-3 pt-6 md:pt-10">
          <H2 className="px-1">Good to know</H2>
          <div className="grid gap-3 md:grid-cols-2">{FAQ.map(([q, a]) => <div key={q} className="rounded-2xl border bg-card p-5"><b className="font-display text-lg">{q}</b><p className="mt-1.5 text-[15px] text-muted-foreground">{a}</p></div>)}</div>
        </div>

        {/* CTA */}
        <Poster tone="lime" className="mt-4 text-center md:p-14">
          <div className="mx-auto grid max-w-[38rem] justify-items-center gap-5">
            <LogoMark size={64} /><H2>Make your first wish today.</H2><p className="text-lg font-medium">Free to join. Free to post. Your neighbours are waiting.</p>
            <div className="flex flex-wrap justify-center gap-3"><Cta to="/join" tone="dark">Get started<ArrowRight className="size-5" /></Cta><Link to="/login" className="inline-flex h-13 items-center rounded-full border-2 border-[#14210a]/70 px-7 text-base font-bold">Log in</Link></div>
          </div>
        </Poster>
      </main>

      <footer className="mx-auto flex max-w-[72rem] flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground md:px-6">
        <span className="flex items-center gap-2"><Glyph size={28} /><b className="font-display text-foreground">Wishapp</b>· Don’t search for it. Just wish for it.</span>
        <span className="flex gap-5"><a href="#how" className="hover:text-foreground">How it works</a><a href="#about" className="hover:text-foreground">About</a><Link to="/login" className="hover:text-foreground">Log in</Link></span>
      </footer>
    </div>
  );
}
