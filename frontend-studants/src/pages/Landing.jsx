import { ArrowRight, Bookmark, CalendarCheck, ChevronDown, HandHeart, Handshake, MapPin, MessageCircle, Search, Send, Shield, Sparkles, Star, Store, Timer, Users, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Glyph } from '@/components/brand/Logo';

function useReveal() {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const ob = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVis(true); ob.disconnect(); } }, { threshold: 0.1 });
    ob.observe(ref.current);
    return () => ob.disconnect();
  }, []);
  return [ref, vis];
}
const Reveal = ({ children, className = '', delay = 0 }) => {
  const [ref, vis] = useReveal();
  return <div ref={ref} className={className} style={{ opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateY(28px)', transition: `opacity .7s cubic-bezier(.22,1,.36,1) ${delay}s, transform .7s cubic-bezier(.22,1,.36,1) ${delay}s` }}>{children}</div>;
};

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-white/10">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-4 py-5 text-left text-[16px] font-bold text-white/90 transition-colors hover:text-[#b8f25b]">
        {q}<ChevronDown className={`size-5 shrink-0 text-white/30 transition-transform duration-300 ${open ? 'rotate-180 text-[#b8f25b]' : ''}`} />
      </button>
      <div className={`grid transition-all duration-300 ${open ? 'grid-rows-[1fr] pb-5' : 'grid-rows-[0fr]'}`}>
        <p className="overflow-hidden text-[14px] leading-relaxed text-white/50">{a}</p>
      </div>
    </div>
  );
}

const GlassCard = ({ children, className = '' }) => (
  <div className={`rounded-2xl ${className}`} style={{ background: '#131737', border: '1px solid rgba(255,255,255,.08)' }}>{children}</div>
);

const Arrow = ({ className = '' }) => (
  <svg viewBox="0 0 60 50" fill="none" className={`text-[#b8f25b] ${className}`}>
    <path d="M5 40 C15 10, 35 5, 55 15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" strokeDasharray="4 4" />
    <path d="M48 8 L55 15 L46 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
);

const FEATURES = [
  { icon: Send, title: 'Post your wish', desc: 'Tell your neighbourhood what you need. Add photos, budget and an expiry date.', stat: '4s', statLabel: 'avg response' },
  { icon: Handshake, title: 'Get proposals', desc: 'Shops and pros nearby reply with prices. Compare quotes side by side.', stat: '23+', statLabel: 'categories' },
  { icon: MessageCircle, title: 'Group chat', desc: 'Multi-select proposals and create a group. Discuss, negotiate, choose.', stat: '0', statLabel: 'links allowed' },
  { icon: CalendarCheck, title: 'Book & track', desc: 'Book a provider for a day and time. Track from request to rating.', stat: '5★', statLabel: 'rating system' },
  { icon: HandHeart, title: 'Donate & fund', desc: 'When a neighbour needs help, the whole area can step in with verified donations.', stat: '100%', statLabel: 'verified' },
  { icon: MapPin, title: 'Hyperlocal', desc: 'Only people within your chosen radius see your wish. 10, 20 or 50 km.', stat: '50km', statLabel: 'max radius' },
];

const FAQ = [
  { q: 'Who can see my wish?', a: 'Only people inside the distance you choose: 10, 20 or 50 km. No followers needed. No algorithm. Just proximity.' },
  { q: 'What happens when a post expires?', a: 'It disappears from everyone\'s feed on the date you set. Hidden immediately. We don\'t store expired wishes.' },
  { q: 'Is donating safe?', a: 'Every donation request is verified by our team before it goes live. Payments go through Razorpay with full encryption.' },
  { q: 'Do I pay to use Wishapp?', a: 'Completely free. Posting, browsing, chatting and booking — all free. Always.' },
  { q: 'How is this different from Facebook?', a: 'You don\'t need followers. Your wish reaches everyone nearby automatically. Posts expire. No endless scrolling. Just wishes that get fulfilled.' },
  { q: 'Can businesses use it?', a: 'Yes. List your services, reply to wishes near you, get booked, build ratings. No ad spend needed — leads come to you.' },
];

export default function Landing() {
  return (
    <div className="min-h-dvh bg-[#0a0e27] text-white selection:bg-[#b8f25b] selection:text-[#0a0e27]">
      <style>{`
        @keyframes float { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-14px) rotate(1deg); } }
        @keyframes float2 { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-10px) rotate(-2deg); } }
        @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse-lime { 0%,100% { box-shadow: 0 0 0 0 rgba(184,242,91,.4); } 50% { box-shadow: 0 0 0 16px rgba(184,242,91,0); } }
        .float-1 { animation: float 6s ease-in-out infinite; }
        .float-2 { animation: float2 5s ease-in-out infinite; animation-delay: -1.5s; }
        .float-3 { animation: float 7s ease-in-out infinite; animation-delay: -3s; }
        .cta-pulse { animation: pulse-lime 2.5s ease-in-out infinite; }
        .gradient-text { background: linear-gradient(135deg, #b8f25b 0%, #7df25b 50%, #5bf2a8 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
      `}</style>

      {/* ========== NAV ========== */}
      <header className="fixed top-0 z-50 w-full">
        <div className="mx-auto flex h-16 max-w-[76rem] items-center gap-4 px-5 md:h-20 md:px-8">
          <Link to="/welcome" className="flex items-center gap-2.5" aria-label="Wishapp">
            <Glyph size={32} /><span className="font-display text-xl font-extrabold tracking-tight text-white">Wishapp</span>
          </Link>
          <span className="flex-1" />
          <nav className="hidden items-center gap-8 text-[13px] font-medium uppercase tracking-wider text-white/40 md:flex">
            <a href="#features" className="transition-colors hover:text-white">Features</a>
            <a href="#how" className="transition-colors hover:text-white">How it works</a>
            <a href="#faq" className="transition-colors hover:text-white">FAQ</a>
          </nav>
          <Link to="/login" className="hidden text-[13px] font-semibold text-white/50 transition-colors hover:text-white sm:block">Log in</Link>
          <Link to="/join" className="inline-flex h-10 items-center gap-2 rounded-full bg-white/[.08] border border-white/[.12] px-5 text-[13px] font-bold text-white transition-all hover:bg-white/[.14]">Get started</Link>
        </div>
      </header>

      {/* ========== HERO ========== */}
      <section className="relative overflow-hidden px-5 pb-10 pt-28 md:px-8 md:pb-20 md:pt-40">
        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute left-1/2 top-[20%] h-[600px] w-[800px] -translate-x-1/2 rounded-full opacity-30 blur-[120px]" style={{ background: 'radial-gradient(ellipse, #1a3bff 0%, #0a0e27 70%)' }} />
          <div className="absolute right-[10%] top-[30%] h-[300px] w-[300px] rounded-full opacity-20 blur-[80px]" style={{ background: '#b8f25b' }} />
        </div>

        <div className="relative mx-auto max-w-[76rem]">
          {/* Giant typography */}
          <div className="relative z-10 text-center">
            <Reveal>
              <h1 className="font-display text-[clamp(3rem,11vw,8rem)] leading-[0.92] font-black tracking-tighter">
                <span className="text-white">#WISH</span><br />
                <span className="gradient-text">NEARBY</span><br />
                <span className="text-white">PEOPLE</span>
              </h1>
            </Reveal>

            {/* Floating cards over the text */}
            <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden>
              {/* Phone card */}
              <div className="float-1 absolute right-[8%] top-[5%]">
                <GlassCard className="w-[180px] p-3">
                  <div className="flex items-center gap-2 pb-2"><Glyph size={14} /><span className="text-[10px] font-bold text-white/80">Wishapp</span></div>
                  <div className="rounded-xl bg-white/[.06] p-2.5">
                    <span className="mb-1 inline-block rounded-full bg-[#0b4dff]/30 px-2 py-0.5 text-[8px] font-bold text-[#6b9fff]">Service</span>
                    <p className="text-[10px] font-bold text-white/80">Need a plumber nearby</p>
                    <div className="mt-1.5 flex items-center gap-1 text-[8px] text-white/30"><MapPin className="size-2.5" /> 2.3 km · Madhapur</div>
                  </div>
                  <div className="mt-2 rounded-xl bg-white/[.06] p-2.5">
                    <span className="mb-1 inline-block rounded-full bg-[#b8f25b]/20 px-2 py-0.5 text-[8px] font-bold text-[#b8f25b]">Sell</span>
                    <p className="text-[10px] font-bold text-white/80">iPhone 13 Pro — ₹35,000</p>
                  </div>
                </GlassCard>
              </div>

              {/* Profile card */}
              <div className="float-2 absolute left-[5%] top-[15%]">
                <GlassCard className="w-[160px] p-3">
                  <div className="flex items-center gap-2.5">
                    <div className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-[#0b4dff] to-[#667eea] text-[11px] font-bold">PR</div>
                    <div><p className="text-[11px] font-bold text-white/90">priya.eth</p><p className="text-[9px] text-white/40">12,450 points</p></div>
                  </div>
                </GlassCard>
              </div>

              {/* Arrow decorations */}
              <Arrow className="absolute right-[28%] top-[8%] w-14 rotate-[20deg]" />
              <Arrow className="absolute left-[25%] bottom-[20%] w-12 -rotate-[30deg] -scale-x-100" />

              {/* Stats badge */}
              <div className="float-3 absolute bottom-[15%] right-[12%]">
                <div className="flex h-12 items-center gap-2 rounded-full border border-[#b8f25b]/30 bg-[#b8f25b] px-5 text-[12px] font-extrabold uppercase tracking-wider text-[#0a0e27]">
                  <Zap className="size-4" /> Get started for free
                </div>
              </div>
            </div>
          </div>

          {/* Subtitle + CTA */}
          <Reveal delay={0.15} className="relative z-20 mx-auto mt-8 max-w-[32rem] text-center md:mt-12">
            <p className="text-[15px] leading-relaxed text-white/40 md:text-[17px]">
              Post what you need. Your neighbourhood fulfils it.<br />
              Like Facebook + WhatsApp for people near you.
            </p>
            <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link to="/join" className="cta-pulse flex h-[56px] w-full items-center justify-center gap-3 rounded-2xl bg-[#b8f25b] text-[16px] font-extrabold text-[#0a0e27] transition-all hover:brightness-110 active:scale-[.97] sm:w-auto sm:px-10">
                Post your first wish <ArrowRight className="size-5" />
              </Link>
              <Link to="/login" className="flex h-[56px] w-full items-center justify-center gap-2 rounded-2xl border border-white/[.12] bg-white/[.04] text-[14px] font-bold text-white/70 transition-all hover:border-white/20 hover:bg-white/[.08] sm:w-auto sm:px-8">
                Log in
              </Link>
            </div>
            <p className="mt-5 text-[13px] text-white/25">Free forever · No followers needed · Posts expire</p>
          </Reveal>
        </div>
      </section>

      {/* ========== STATS STRIP ========== */}
      <section className="border-y border-white/[.06]">
        <div className="mx-auto grid max-w-[76rem] grid-cols-2 md:grid-cols-4">
          {[{ v: '50km', l: 'Reach radius', icon: MapPin }, { v: '23+', l: 'Categories', icon: Bookmark }, { v: '4s', l: 'Avg response', icon: Zap }, { v: '100%', l: 'Free always', icon: Sparkles }].map((s, i) => (
            <Reveal key={s.l} delay={i * 0.08} className={`flex items-center gap-4 px-6 py-7 md:py-9 ${i < 3 ? 'border-r border-white/[.06]' : ''} ${i === 1 ? 'border-r-0 md:border-r' : ''}`}>
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[.05]"><s.icon className="size-5 text-[#b8f25b]" /></span>
              <div>
                <div className="font-display text-[22px] font-extrabold text-white md:text-[26px]">{s.v}</div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-white/30">{s.l}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ========== FEATURES ========== */}
      <section id="features" className="relative mx-auto max-w-[76rem] px-5 py-20 md:px-8 md:py-32">
        <Reveal className="mb-16 text-center">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#b8f25b]/20 bg-[#b8f25b]/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#b8f25b]"><Sparkles className="size-3.5" /> Core features</span>
          <h2 className="font-display text-[clamp(2rem,5vw,3.6rem)] leading-[1.05] font-extrabold tracking-tight">
            Everything happens<br /><span className="gradient-text">in your neighbourhood</span>
          </h2>
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.06}>
              <GlassCard className="group relative h-full overflow-hidden p-6 transition-all duration-300 hover:border-[#b8f25b]/20 hover:bg-white/[.06]">
                <div className="mb-5 flex items-start justify-between">
                  <span className="grid size-12 place-items-center rounded-2xl bg-[#b8f25b]/10"><f.icon className="size-5 text-[#b8f25b]" /></span>
                  <div className="text-right">
                    <div className="font-display text-[22px] font-extrabold text-white/80">{f.stat}</div>
                    <div className="text-[10px] uppercase tracking-wider text-white/25">{f.statLabel}</div>
                  </div>
                </div>
                <h3 className="mb-2 font-display text-[18px] font-bold text-white">{f.title}</h3>
                <p className="text-[13px] leading-relaxed text-white/40">{f.desc}</p>
                <div className="pointer-events-none absolute -bottom-10 -right-10 size-32 rounded-full bg-[#b8f25b]/[.03] transition-all duration-500 group-hover:scale-150 group-hover:bg-[#b8f25b]/[.06]" />
              </GlassCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ========== HOW IT WORKS ========== */}
      <section id="how" className="relative overflow-hidden border-y border-white/[.06] py-20 md:py-32">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute left-[10%] top-1/2 h-[400px] w-[400px] -translate-y-1/2 rounded-full opacity-10 blur-[100px]" style={{ background: '#b8f25b' }} />
        </div>
        <div className="relative mx-auto max-w-[76rem] px-5 md:px-8">
          <Reveal className="mb-16 text-center">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.04] px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-white/50"><Zap className="size-3.5 text-[#b8f25b]" /> How it works</span>
            <h2 className="font-display text-[clamp(2rem,5vw,3.6rem)] leading-[1.05] font-extrabold tracking-tight">
              From <span className="gradient-text">wish</span> to <span className="gradient-text">done</span><br />in four steps
            </h2>
          </Reveal>

          <div className="grid gap-6 md:grid-cols-4">
            {[
              { n: '01', title: 'Post your wish', desc: 'What you need, sell or share. Set category, budget and expiry date.', icon: Send },
              { n: '02', title: 'People see it', desc: 'Everyone within your radius gets it in their feed. No followers.', icon: Users },
              { n: '03', title: 'Proposals arrive', desc: 'Providers reply with quotes. You compare and shortlist.', icon: Handshake },
              { n: '04', title: 'Pick the best', desc: 'Book, chat, create a group. Rate when done.', icon: Star },
            ].map((s, i) => (
              <Reveal key={s.n} delay={i * 0.1}>
                <div className="relative text-center md:text-left">
                  <div className="mx-auto mb-5 grid size-20 place-items-center rounded-3xl border border-white/[.08] bg-white/[.03] md:mx-0">
                    <span className="font-display text-[28px] font-black gradient-text">{s.n}</span>
                  </div>
                  <h3 className="mb-2 font-display text-[17px] font-bold">{s.title}</h3>
                  <p className="text-[13px] leading-relaxed text-white/40">{s.desc}</p>
                  {i < 3 && <ArrowRight className="mx-auto mt-4 size-5 rotate-90 text-white/10 md:absolute md:-right-3 md:top-8 md:rotate-0" />}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========== FOR USERS / PROVIDERS ========== */}
      <section className="mx-auto max-w-[76rem] px-5 py-20 md:px-8 md:py-32">
        <Reveal className="mb-16 text-center">
          <h2 className="font-display text-[clamp(2rem,5vw,3.6rem)] leading-[1.05] font-extrabold tracking-tight">
            Built for <span className="gradient-text">both sides</span>
          </h2>
        </Reveal>
        <div className="grid gap-5 md:grid-cols-2">
          <Reveal>
            <GlassCard className="relative h-full overflow-hidden p-8 md:p-10">
              <div className="pointer-events-none absolute -right-20 -top-20 size-48 rounded-full bg-[#0b4dff]/10 blur-[60px]" />
              <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#0b4dff]/15 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#6b9fff]"><Search className="size-3.5" /> If you have a wish</span>
              <h3 className="mb-5 font-display text-[24px] font-extrabold">Find it nearby.<br />Compare. Choose.</h3>
              <ul className="grid gap-3.5">{['Find services and products around you', 'Compare quotes side by side', 'Sell your things to the best offer', 'See local news, offers and events', 'Only the topics you care about'].map((x) => (
                <li key={x} className="flex items-start gap-3 text-[14px] text-white/60"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#0b4dff]/20"><Zap className="size-3 text-[#6b9fff]" /></span>{x}</li>
              ))}</ul>
            </GlassCard>
          </Reveal>
          <Reveal delay={0.1}>
            <GlassCard className="relative h-full overflow-hidden p-8 md:p-10">
              <div className="pointer-events-none absolute -right-20 -top-20 size-48 rounded-full bg-[#b8f25b]/10 blur-[60px]" />
              <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#b8f25b]/15 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#b8f25b]"><Store className="size-3.5" /> If you run a shop</span>
              <h3 className="mb-5 font-display text-[24px] font-extrabold">Get leads without<br />followers.</h3>
              <ul className="grid gap-3.5">{['List your services with prices', 'Reply to wishes near you', 'Show offers to local people', 'Get booked and build ratings', 'Zero ad spend — leads come to you'].map((x) => (
                <li key={x} className="flex items-start gap-3 text-[14px] text-white/60"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#b8f25b]/20"><Zap className="size-3 text-[#b8f25b]" /></span>{x}</li>
              ))}</ul>
            </GlassCard>
          </Reveal>
        </div>
      </section>

      {/* ========== TESTIMONIALS ========== */}
      <section className="border-y border-white/[.06] py-20 md:py-28">
        <div className="mx-auto max-w-[76rem] px-5 md:px-8">
          <Reveal className="mb-14 text-center">
            <h2 className="font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-tight font-extrabold tracking-tight">What people <span className="gradient-text">say</span></h2>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { name: 'Priya R.', area: 'Madhapur', text: 'Found an AC technician in 20 minutes. Three quotes, picked the cheapest. This is how local services should work.', color: 'from-[#0b4dff] to-[#667eea]' },
              { name: 'Kiran M.', area: 'Miyapur', text: 'Sold my old sofa within a day. People nearby actually came to see it. No shipping, no hassle.', color: 'from-[#b8f25b] to-[#7df25b]' },
              { name: 'Sana K.', area: 'Gachibowli', text: 'The donation feature helped us raise money for a neighbour\'s surgery. The whole colony came together.', color: 'from-[#8b5cf6] to-[#a78bfa]' },
            ].map((t, i) => (
              <Reveal key={t.name} delay={i * 0.1}>
                <GlassCard className="h-full p-6">
                  <div className="mb-4 flex gap-0.5">{Array.from({ length: 5 }, (_, j) => <Star key={j} className="size-4 fill-[#b8f25b] text-[#b8f25b]" />)}</div>
                  <p className="mb-5 text-[14px] leading-relaxed text-white/55">"{t.text}"</p>
                  <div className="flex items-center gap-3 border-t border-white/[.06] pt-4">
                    <span className={`grid size-10 place-items-center rounded-full bg-gradient-to-br ${t.color} text-[11px] font-bold text-white`}>{t.name[0]}{t.name.split(' ')[1]?.[0]}</span>
                    <div><b className="text-[13px] text-white/80">{t.name}</b><span className="block text-[11px] text-white/30">{t.area}, Hyderabad</span></div>
                  </div>
                </GlassCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========== SAFETY ========== */}
      <section className="mx-auto max-w-[76rem] px-5 py-20 md:px-8 md:py-28">
        <Reveal className="mb-12 text-center">
          <h2 className="font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-tight font-extrabold tracking-tight">Safe by <span className="gradient-text">design</span></h2>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Shield, title: 'Verified donations', desc: 'Every request checked before going live.' },
            { icon: Timer, title: 'Posts expire', desc: 'You set the date. After that — hidden.' },
            { icon: MapPin, title: 'Your radius only', desc: '10, 20 or 50 km. Only people inside see it.' },
            { icon: MessageCircle, title: 'No links in chat', desc: 'Prevents scam links. Chat stays safe.' },
          ].map((s, i) => (
            <Reveal key={s.title} delay={i * 0.07}>
              <GlassCard className="p-5 text-center transition-all duration-300 hover:border-[#b8f25b]/15">
                <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-[#b8f25b]/10"><s.icon className="size-5 text-[#b8f25b]" /></span>
                <h3 className="font-display text-[14px] font-bold text-white/90">{s.title}</h3>
                <p className="mt-1.5 text-[12px] text-white/35">{s.desc}</p>
              </GlassCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ========== FAQ ========== */}
      <section id="faq" className="border-t border-white/[.06] py-20 md:py-28">
        <div className="mx-auto max-w-[48rem] px-5 md:px-8">
          <Reveal className="mb-10 text-center">
            <h2 className="font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-tight font-extrabold tracking-tight">Frequently asked<br /><span className="gradient-text">questions</span></h2>
          </Reveal>
          <Reveal>{FAQ.map((f) => <FaqItem key={f.q} q={f.q} a={f.a} />)}</Reveal>
        </div>
      </section>

      {/* ========== FINAL CTA ========== */}
      <section className="px-5 py-20 md:px-8 md:py-32">
        <Reveal className="mx-auto max-w-[40rem] text-center">
          <h2 className="font-display text-[clamp(2.4rem,7vw,5rem)] leading-[0.95] font-black tracking-tighter">
            <span className="text-white">Make your</span><br />
            <span className="gradient-text">first wish.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[24rem] text-[15px] text-white/35">Free to join. Free to post. Your neighbours are waiting.</p>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link to="/join" className="cta-pulse flex h-[56px] w-full items-center justify-center gap-3 rounded-2xl bg-[#b8f25b] text-[16px] font-extrabold text-[#0a0e27] transition-all hover:brightness-110 active:scale-[.97] sm:w-auto sm:px-10">
              Sign Up <ArrowRight className="size-5" />
            </Link>
          </div>
          <p className="mt-5 text-[13px] text-white/25">Already have an account? <Link to="/login" className="font-semibold text-white/50 hover:text-white">Log in</Link></p>
        </Reveal>
      </section>

      {/* ========== FOOTER ========== */}
      <footer className="border-t border-white/[.06]">
        <div className="mx-auto flex max-w-[76rem] flex-col items-center gap-4 px-5 py-8 text-center md:flex-row md:justify-between md:px-8 md:text-left">
          <div className="flex items-center gap-2"><Glyph size={24} /><span className="font-display text-[14px] font-bold text-white/70">Wishapp</span><span className="text-[12px] text-white/25">· Don't search for it. Just wish for it.</span></div>
          <span className="text-[11px] text-white/20">&copy; 2026 Wishapp. Made with love in Hyderabad.</span>
        </div>
      </footer>
    </div>
  );
}
