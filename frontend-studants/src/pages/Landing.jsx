import { ArrowRight, BookOpen, CalendarCheck, Check, ChevronDown, HandHeart, Handshake, MapPin, MessageCircle, Search, Send, Shield, Sparkles, Star, Store, Timer, Users, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Glyph, LogoMark } from '@/components/brand/Logo';

function useReveal() {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const ob = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVis(true); ob.disconnect(); } }, { threshold: 0.12 });
    ob.observe(ref.current);
    return () => ob.disconnect();
  }, []);
  return [ref, vis];
}
const Reveal = ({ children, className = '', delay = 0 }) => {
  const [ref, vis] = useReveal();
  return <div ref={ref} className={className} style={{ opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateY(24px)', transition: `opacity .65s ease ${delay}s, transform .65s ease ${delay}s` }}>{children}</div>;
};

const FloatingPill = ({ children, className, style }) => (
  <div className={`absolute rounded-2xl bg-white px-4 py-2.5 shadow-xl shadow-black/8 ${className}`} style={{ ...style, animation: 'float 5s ease-in-out infinite', animationDelay: style?.animationDelay || '0s' }}>
    {children}
  </div>
);

const Avatar = ({ name, color, className, style }) => (
  <div className={`absolute grid size-14 place-items-center rounded-full border-[3px] border-white shadow-lg md:size-16 ${color} ${className}`} style={{ ...style, animation: 'float 6s ease-in-out infinite', animationDelay: style?.animationDelay || '0s' }}>
    <span className="text-[15px] font-bold text-white md:text-[17px]">{name}</span>
  </div>
);

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border/50">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-4 py-5 text-left text-[17px] font-semibold transition-colors hover:text-primary">
        {q}<ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`grid transition-all duration-300 ${open ? 'grid-rows-[1fr] pb-5' : 'grid-rows-[0fr]'}`}>
        <p className="overflow-hidden text-[15px] leading-relaxed text-muted-foreground">{a}</p>
      </div>
    </div>
  );
}

const FEATURES = [
  { icon: Sparkles, title: 'Post a wish', desc: 'Describe what you need — a plumber, a tutor, a sofa. Add photos, budget and expiry.', color: 'bg-primary/10 text-primary' },
  { icon: MapPin, title: 'Hyperlocal feed', desc: 'People within 10–50 km see it instantly. No followers needed.', color: 'bg-lime/20 text-lime-ink' },
  { icon: Handshake, title: 'Get proposals', desc: 'Shops reply with a price and message. Compare side by side.', color: 'bg-primary/10 text-primary' },
  { icon: MessageCircle, title: 'Chat & group chat', desc: 'Talk to one or select several and create a group chat.', color: 'bg-blue-soft text-blue' },
  { icon: CalendarCheck, title: 'Book & track', desc: 'Book a provider for a day and time. Rate when done.', color: 'bg-lime/20 text-lime-ink' },
  { icon: HandHeart, title: 'Donate & crowdfund', desc: 'When a neighbour needs help, the whole area can step in.', color: 'bg-primary/10 text-primary' },
];

const HOW = [
  { step: '01', title: 'Post your wish', desc: 'What you need, sell or share. Set category, budget and expiry.', icon: Send },
  { step: '02', title: 'Neighbours see it', desc: 'Everyone within your radius gets it in their feed.', icon: Users },
  { step: '03', title: 'Proposals arrive', desc: 'Providers reply with quotes. Compare and shortlist.', icon: Handshake },
  { step: '04', title: 'Pick and done', desc: 'Choose the best, book if needed, rate when done.', icon: Check },
];

const TESTIMONIALS = [
  { name: 'Priya R.', area: 'Madhapur', text: 'Found an AC technician in 20 minutes. Three quotes, picked the cheapest.', rating: 5 },
  { name: 'Kiran M.', area: 'Miyapur', text: 'Sold my old sofa within a day. People nearby actually came to see it.', rating: 5 },
  { name: 'Sana K.', area: 'Gachibowli', text: 'The donation feature helped us raise money for a neighbour\'s surgery.', rating: 5 },
];

const FAQ = [
  { q: 'Who can see my wish?', a: 'Only people inside the distance you choose: 10, 20 or 50 km. No followers needed.' },
  { q: 'What happens when a post expires?', a: 'It disappears from everyone\'s feed on the date you set. Hidden immediately.' },
  { q: 'Is donating safe?', a: 'Every donation request is verified by our team. Payments go through Razorpay.' },
  { q: 'Do I pay to use Wishapp?', a: 'Completely free. Posting, browsing, chatting and booking — all free.' },
  { q: 'Can I book a service provider?', a: 'Yes. Pick a provider, choose a day and time, confirm. You agree the price directly.' },
  { q: 'How is this different from Facebook?', a: 'You don\'t need followers. Your wish reaches everyone nearby automatically.' },
];

export default function Landing() {
  return (
    <div className="min-h-dvh bg-white text-foreground">
      <style>{`
        @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
        @keyframes pulse-ring { 0% { transform: scale(1); opacity:.3; } 100% { transform: scale(1.8); opacity:0; } }
      `}</style>

      {/* Minimal top bar */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[76rem] items-center gap-4 px-5 md:px-8">
          <Link to="/welcome" className="flex items-center gap-2" aria-label="Wishapp home">
            <Glyph size={34} /><span className="font-display text-xl font-extrabold tracking-tight">Wishapp</span>
          </Link>
          <span className="flex-1" />
          <nav className="hidden items-center gap-7 text-[14px] font-medium text-foreground/50 md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#how" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#faq" className="transition-colors hover:text-foreground">FAQ</a>
          </nav>
          <Link to="/login" className="hidden text-[14px] font-semibold text-foreground/60 hover:text-foreground sm:block">Log in</Link>
          <Link to="/join" className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-[14px] font-bold text-white">Get started</Link>
        </div>
      </header>

      {/* ========== HERO — centered, illustration-style ========== */}
      <section className="relative overflow-hidden pb-8 pt-10 md:pb-16 md:pt-20">
        {/* Soft radial glow behind phone */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute left-1/2 top-[12%] size-[500px] -translate-x-1/2 rounded-full bg-gradient-radial from-blue-soft/60 via-blue-soft/20 to-transparent blur-2xl md:size-[700px]" style={{ background: 'radial-gradient(circle, rgba(230,240,255,.7) 0%, rgba(230,240,255,.2) 50%, transparent 70%)' }} />
        </div>

        <div className="relative mx-auto max-w-[76rem] px-5 md:px-8">
          {/* Phone + floating elements */}
          <div className="relative mx-auto mb-10 h-[340px] w-[320px] md:mb-14 md:h-[420px] md:w-[400px]">
            {/* Central phone */}
            <div className="absolute left-1/2 top-1/2 w-[180px] -translate-x-1/2 -translate-y-1/2 md:w-[220px]">
              <div className="overflow-hidden rounded-[2rem] border-[5px] border-[#1e2133] bg-card shadow-2xl">
                <div className="flex h-6 items-center justify-center bg-[#1e2133]"><div className="h-[4px] w-14 rounded-full bg-white/20" /></div>
                <div className="bg-card p-3">
                  <div className="flex items-center gap-1.5 pb-2"><Glyph size={16} /><span className="font-display text-[10px] font-bold">Wishapp</span></div>
                  <div className="mb-2 flex gap-1.5">{['You', 'Sa', 'Ki'].map((n, i) => <div key={n} className="grid w-9 justify-items-center gap-0.5"><span className={`grid size-8 place-items-center rounded-full ${i === 0 ? 'border border-dashed border-primary' : 'story-ring p-[1.5px]'}`}><span className="grid size-6 place-items-center rounded-full bg-muted text-[7px] font-bold">{n}</span></span><span className="text-[7px]">{n === 'You' ? 'You' : n}</span></div>)}</div>
                  {[{ cat: 'Service', title: 'Need a plumber', c: 'bg-blue-soft' }, { cat: 'Sell', title: 'iPhone 13 Pro', c: 'bg-lime-soft' }].map((w) => (
                    <div key={w.title} className="mb-1.5 rounded-xl border p-2">
                      <span className={`mb-1 inline-block rounded-full px-1.5 py-0.5 text-[7px] font-bold ${w.c}`}>{w.cat}</span>
                      <p className="text-[9px] font-bold leading-tight">{w.title}</p>
                    </div>))}
                </div>
              </div>
            </div>

            {/* Floating avatars */}
            <Avatar name="PR" color="bg-primary" className="left-0 top-[15%] md:left-[-8%] md:top-[10%]" style={{ animationDelay: '0s' }} />
            <Avatar name="KM" color="bg-[#667eea]" className="right-0 top-[8%] md:right-[-5%]" style={{ animationDelay: '-1.5s' }} />
            <Avatar name="SA" color="bg-[#f59e0b]" className="left-[5%] bottom-[18%] md:left-[-3%]" style={{ animationDelay: '-3s' }} />
            <Avatar name="ME" color="bg-[#8b5cf6]" className="right-[2%] bottom-[12%] md:right-[-6%]" style={{ animationDelay: '-2s' }} />

            {/* Floating feature pills */}
            <FloatingPill className="left-[-5%] top-[48%] md:left-[-12%]" style={{ animationDelay: '-1s' }}>
              <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-lime/30"><Handshake className="size-4 text-[#14210a]" /></span><span className="text-[12px] font-bold">3 Proposals</span></div>
            </FloatingPill>

            <FloatingPill className="right-[-8%] top-[42%] md:right-[-15%]" style={{ animationDelay: '-2.5s' }}>
              <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-blue-soft"><MapPin className="size-4 text-primary" /></span><span className="text-[12px] font-bold">2 km away</span></div>
            </FloatingPill>

            {/* Stats card floating bottom-center */}
            <FloatingPill className="bottom-[-5%] left-1/2 -translate-x-1/2" style={{ animationDelay: '-0.5s' }}>
              <div className="flex items-center gap-3">
                <div><span className="text-[10px] text-muted-foreground">Wishes nearby</span><p className="font-display text-[20px] font-extrabold leading-none text-primary">1,250</p></div>
                <svg width="60" height="28" viewBox="0 0 60 28" fill="none"><path d="M2 26 C10 20, 18 8, 26 12 S42 2, 58 6" stroke="#0b4dff" strokeWidth="2.5" strokeLinecap="round" fill="none" /><circle cx="58" cy="6" r="4" fill="#0b4dff" /></svg>
              </div>
            </FloatingPill>

            {/* Dashed orbit ring */}
            <div className="pointer-events-none absolute inset-[8%] rounded-full border-2 border-dashed border-foreground/[.06]" aria-hidden />
          </div>

          {/* Headline — centered, bold, colored keywords */}
          <div className="mx-auto max-w-[36rem] text-center">
            <h1 className="font-display text-[clamp(2rem,7vw,3.6rem)] leading-[1.08] font-extrabold tracking-tight text-[#1e2133]">
              Struggling to find help<br /><span className="text-primary">nearby</span>?<br />
              <span className="relative inline-block">We got <span className="text-primary">you</span>.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-[28rem] text-[16px] leading-relaxed text-foreground/50 md:text-[18px]">
              Post your wish, Get proposals,<br className="sm:hidden" /> Compare and choose nearby.
            </p>
          </div>

          {/* CTA */}
          <div className="mx-auto mt-8 grid max-w-[20rem] gap-3 text-center">
            <Link to="/join" className="flex h-[56px] items-center justify-center gap-3 rounded-2xl bg-primary text-[17px] font-bold text-white shadow-lg shadow-primary/20 transition-all hover:shadow-xl active:scale-[.98]">
              Sign Up <ArrowRight className="size-5" />
            </Link>
            <p className="text-[14px] text-foreground/40">Already have an account? <Link to="/login" className="font-semibold text-primary hover:underline">Log In</Link></p>
          </div>
        </div>
      </section>

      {/* ========== TRUST STRIP ========== */}
      <section className="border-y border-border/30 bg-muted/20">
        <div className="mx-auto grid max-w-[60rem] grid-cols-2 divide-x divide-border/30 md:grid-cols-4">
          {[{ v: '50km', l: 'Reach radius' }, { v: '23+', l: 'Categories' }, { v: '4s', l: 'Avg response' }, { v: 'Free', l: 'Always' }].map((s) => (
            <Reveal key={s.l} className="py-7 text-center md:py-9">
              <div className="font-display text-[clamp(1.4rem,3.5vw,2rem)] font-extrabold text-primary">{s.v}</div>
              <div className="mt-0.5 text-[13px] text-muted-foreground">{s.l}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ========== FEATURES ========== */}
      <section id="features" className="mx-auto max-w-[76rem] px-5 py-20 md:px-8 md:py-28">
        <Reveal className="mb-14 text-center">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-blue-soft/50 px-4 py-1.5 text-[12px] font-bold text-primary uppercase tracking-wide"><Sparkles className="size-3.5" /> Features</span>
          <h2 className="mx-auto max-w-[32rem] font-display text-[clamp(1.7rem,4.5vw,2.8rem)] leading-tight font-extrabold tracking-tight">Everything you need in <span className="text-primary">one app</span></h2>
        </Reveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.07} className="group rounded-3xl border border-border/50 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-primary/15 hover:shadow-xl hover:shadow-primary/5">
              <span className={`mb-5 grid size-14 place-items-center rounded-2xl ${f.color}`}><f.icon className="size-6" /></span>
              <h3 className="font-display text-[18px] font-bold">{f.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{f.desc}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ========== HOW IT WORKS ========== */}
      <section id="how" className="bg-[#1e2133] py-20 text-white md:py-28">
        <div className="mx-auto max-w-[76rem] px-5 md:px-8">
          <Reveal className="mb-14 text-center">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[12px] font-bold text-lime uppercase tracking-wide"><Zap className="size-3.5" /> How it works</span>
            <h2 className="font-display text-[clamp(1.7rem,4.5vw,2.8rem)] leading-tight font-extrabold tracking-tight">Four steps from <span className="text-lime">wish</span> to done</h2>
          </Reveal>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW.map((h, i) => (
              <Reveal key={h.step} delay={i * 0.1} className="relative rounded-3xl border border-white/8 bg-white/[.03] p-7">
                <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-primary text-[20px] font-bold">{h.step}</span>
                <h3 className="font-display text-[18px] font-bold">{h.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-white/50">{h.desc}</p>
                {i < 3 && <ArrowRight className="absolute right-5 top-7 hidden size-5 text-white/15 lg:block" />}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========== FOR USERS / FOR BUSINESSES ========== */}
      <section className="mx-auto max-w-[76rem] px-5 py-20 md:px-8 md:py-28">
        <Reveal className="mb-14 text-center">
          <h2 className="font-display text-[clamp(1.7rem,4.5vw,2.8rem)] leading-tight font-extrabold tracking-tight">Built for <span className="text-primary">both sides</span></h2>
        </Reveal>
        <div className="grid gap-6 md:grid-cols-2">
          <Reveal className="rounded-3xl bg-gradient-to-br from-blue-soft/50 to-blue-soft/15 p-8 md:p-10">
            <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1.5 text-[12px] font-bold text-primary"><Search className="size-3.5" /> If you have a wish</span>
            <h3 className="font-display text-[22px] font-extrabold">Find it nearby. Compare. Choose.</h3>
            <ul className="mt-5 grid gap-3">{['Find services and products around you', 'Compare quotes side by side', 'Sell your things to the best offer', 'See local news, offers and events'].map((x) => (
              <li key={x} className="flex items-start gap-3 text-[15px]"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-primary"><Check className="size-3.5 text-white" strokeWidth={3} /></span>{x}</li>
            ))}</ul>
          </Reveal>
          <Reveal delay={0.1} className="rounded-3xl bg-[#1e2133] p-8 text-white md:p-10">
            <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/8 px-3.5 py-1.5 text-[12px] font-bold text-lime"><Store className="size-3.5" /> If you run a shop</span>
            <h3 className="font-display text-[22px] font-extrabold">Get leads without followers.</h3>
            <ul className="mt-5 grid gap-3">{['List your services with prices', 'Reply to wishes near you', 'Show offers to local people', 'Get booked and build ratings'].map((x) => (
              <li key={x} className="flex items-start gap-3 text-[15px] text-white/85"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-lime"><Check className="size-3.5 text-[#14210a]" strokeWidth={3} /></span>{x}</li>
            ))}</ul>
          </Reveal>
        </div>
      </section>

      {/* ========== TESTIMONIALS ========== */}
      <section className="border-y border-border/30 bg-muted/15 py-20 md:py-28">
        <div className="mx-auto max-w-[76rem] px-5 md:px-8">
          <Reveal className="mb-12 text-center">
            <h2 className="font-display text-[clamp(1.7rem,4.5vw,2.8rem)] leading-tight font-extrabold tracking-tight">What people say</h2>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((t, i) => (
              <Reveal key={t.name} delay={i * 0.1} className="rounded-3xl border border-border/50 bg-card p-6">
                <div className="mb-3 flex gap-0.5">{Array.from({ length: t.rating }, (_, j) => <Star key={j} className="size-4 fill-[#f5a300] text-[#f5a300]" />)}</div>
                <p className="text-[15px] leading-relaxed text-foreground/75">"{t.text}"</p>
                <div className="mt-4 flex items-center gap-3 border-t pt-4">
                  <span className="grid size-10 place-items-center rounded-full bg-primary text-[12px] font-bold text-white">{t.name[0]}{t.name.split(' ')[1]?.[0]}</span>
                  <div><b className="text-[14px]">{t.name}</b><span className="block text-[12px] text-muted-foreground">{t.area}</span></div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========== SAFETY ========== */}
      <section className="mx-auto max-w-[76rem] px-5 py-20 md:px-8 md:py-28">
        <Reveal className="mb-12 text-center">
          <h2 className="font-display text-[clamp(1.7rem,4.5vw,2.8rem)] leading-tight font-extrabold tracking-tight">Safe by <span className="text-primary">design</span></h2>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Shield, title: 'Verified donations', desc: 'Every request checked before going live.' },
            { icon: Timer, title: 'Posts expire', desc: 'You set the date. After that — hidden.' },
            { icon: MapPin, title: 'Your radius', desc: '10, 20 or 50 km. Only people inside see it.' },
            { icon: BookOpen, title: 'No links in chat', desc: 'Prevents scam links. Chat stays safe.' },
          ].map((s, i) => (
            <Reveal key={s.title} delay={i * 0.07} className="rounded-2xl border border-border/50 p-5 text-center">
              <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-lime/20"><s.icon className="size-5 text-[#14210a]" /></span>
              <h3 className="font-display text-[15px] font-bold">{s.title}</h3>
              <p className="mt-1.5 text-[13px] text-muted-foreground">{s.desc}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ========== FAQ ========== */}
      <section id="faq" className="border-t border-border/30 bg-muted/15 py-20 md:py-28">
        <div className="mx-auto max-w-[48rem] px-5 md:px-8">
          <Reveal className="mb-10 text-center">
            <h2 className="font-display text-[clamp(1.7rem,4.5vw,2.8rem)] leading-tight font-extrabold tracking-tight">Frequently asked questions</h2>
          </Reveal>
          <Reveal>{FAQ.map((f) => <FaqItem key={f.q} q={f.q} a={f.a} />)}</Reveal>
        </div>
      </section>

      {/* ========== FINAL CTA — same centered style as hero ========== */}
      <section className="px-5 py-20 md:px-8 md:py-28">
        <Reveal className="mx-auto max-w-[28rem] text-center">
          <LogoMark size={52} className="mx-auto mb-5" />
          <h2 className="font-display text-[clamp(1.8rem,5vw,2.8rem)] leading-tight font-extrabold tracking-tight text-[#1e2133]">
            Make your first<br /><span className="text-primary">wish</span> today.
          </h2>
          <p className="mx-auto mt-3 max-w-[22rem] text-[16px] text-foreground/45">Free to join. Free to post. Your neighbours are waiting.</p>
          <div className="mt-8 grid gap-3">
            <Link to="/join" className="flex h-[56px] items-center justify-center gap-3 rounded-2xl bg-primary text-[17px] font-bold text-white shadow-lg shadow-primary/20 transition-all hover:shadow-xl active:scale-[.98]">
              Sign Up <ArrowRight className="size-5" />
            </Link>
            <p className="text-[14px] text-foreground/40">Already have an account? <Link to="/login" className="font-semibold text-primary hover:underline">Log In</Link></p>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/30">
        <div className="mx-auto flex max-w-[76rem] flex-col items-center gap-5 px-5 py-8 text-center md:flex-row md:justify-between md:px-8 md:text-left">
          <div className="flex items-center gap-2"><Glyph size={26} /><span className="font-display text-[15px] font-bold">Wishapp</span><span className="text-[13px] text-muted-foreground">· Don't search for it. Just wish for it.</span></div>
          <span className="text-[12px] text-muted-foreground">&copy; 2026 Wishapp. Made with love in Hyderabad.</span>
        </div>
      </footer>
    </div>
  );
}
