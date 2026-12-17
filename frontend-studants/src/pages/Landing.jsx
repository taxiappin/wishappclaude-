import { ArrowRight, BookOpen, CalendarCheck, Check, ChevronDown, HandHeart, Handshake, MapPin, MessageCircle, Search, Send, Shield, Sparkles, Star, Store, Timer, Users, Zap } from 'lucide-react';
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
  return <div ref={ref} className={className} style={{ opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateY(24px)', transition: `opacity .7s cubic-bezier(.22,1,.36,1) ${delay}s, transform .7s cubic-bezier(.22,1,.36,1) ${delay}s` }}>{children}</div>;
};

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: '1px solid rgba(0,0,0,.08)' }}>
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-4 py-5 text-left font-bold transition-colors" style={{ fontSize: 17, color: '#1e2133' }}>
        {q}<ChevronDown className={`size-5 shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} style={{ color: open ? '#0b4dff' : '#999' }} />
      </button>
      <div className={`grid transition-all duration-300 ${open ? 'grid-rows-[1fr] pb-5' : 'grid-rows-[0fr]'}`}>
        <p className="overflow-hidden" style={{ fontSize: 14, lineHeight: 1.7, color: '#667' }}>{a}</p>
      </div>
    </div>
  );
}

const Pill = ({ children, dark, lime }) => (
  <span className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-bold uppercase tracking-wider" style={{
    background: lime ? '#b8f25b' : dark ? '#1e2133' : '#fff',
    color: lime ? '#1a2e0a' : dark ? '#fff' : '#1e2133',
    border: !dark && !lime ? '1px solid rgba(0,0,0,.1)' : 'none',
  }}>{children}</span>
);

const PersonAvatar = ({ initials, bg, size = 56 }) => (
  <div className="grid place-items-center rounded-full font-bold text-white" style={{ width: size, height: size, background: bg, fontSize: size * 0.28 }}>{initials}</div>
);

const PhoneMockup = ({ children, className = '' }) => (
  <div className={`relative ${className}`}>
    <div className="overflow-hidden rounded-[2.2rem] shadow-2xl" style={{ border: '6px solid #1e2133', background: '#1e2133', width: 240 }}>
      <div className="flex h-7 items-center justify-center"><div className="h-[5px] w-16 rounded-full" style={{ background: 'rgba(255,255,255,.15)' }} /></div>
      <div className="rounded-t-xl bg-white">{children}</div>
    </div>
  </div>
);

const FAQ = [
  { q: 'Who can see my wish?', a: 'Only people inside the distance you choose: 10, 20 or 50 km. No followers needed.' },
  { q: 'What happens when a post expires?', a: 'It disappears from everyone\'s feed on the date you set. Hidden immediately.' },
  { q: 'Is donating safe?', a: 'Every donation request is verified by our team. Payments go through Razorpay.' },
  { q: 'Do I pay to use Wishapp?', a: 'Completely free. Posting, browsing, chatting and booking — all free. Always.' },
  { q: 'How is this different from Facebook?', a: 'You don\'t need followers. Your wish reaches everyone nearby automatically. Posts expire.' },
  { q: 'Can businesses use it?', a: 'Yes. List your services, reply to wishes, get booked, build ratings. Zero ad spend.' },
];

export default function Landing() {
  return (
    <div className="min-h-dvh" style={{ background: '#fff', color: '#1e2133', fontFamily: "'DM Sans', 'Poppins', system-ui, sans-serif" }}>
      <style>{`
        @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        .l-float { animation: float 5s ease-in-out infinite; }
        .l-float-d { animation: float 6s ease-in-out infinite; animation-delay: -2s; }
      `}</style>

      {/* ========== NAV ========== */}
      <header className="sticky top-0 z-50" style={{ background: 'rgba(255,255,255,.88)', backdropFilter: 'blur(20px)' }}>
        <div className="mx-auto flex h-16 max-w-[76rem] items-center gap-4 px-5 md:h-[72px] md:px-8">
          <Link to="/welcome" className="flex items-center gap-2.5">
            <Glyph size={30} /><span className="text-[20px] font-extrabold tracking-tight" style={{ fontFamily: "'Poppins', sans-serif" }}>Wishapp</span>
          </Link>
          <span className="flex-1" />
          <nav className="hidden items-center gap-7 text-[14px] font-semibold md:flex" style={{ color: '#667' }}>
            <a href="#features" className="transition-colors hover:text-[#1e2133]">Features</a>
            <a href="#how" className="transition-colors hover:text-[#1e2133]">How it works</a>
            <a href="#faq" className="transition-colors hover:text-[#1e2133]">FAQ</a>
          </nav>
          <Link to="/login" className="hidden text-[14px] font-semibold sm:block" style={{ color: '#667' }}>Log in</Link>
          <Link to="/join" className="inline-flex h-10 items-center gap-2 rounded-full px-5 text-[13px] font-bold text-white" style={{ background: '#1e2133' }}>Get started</Link>
        </div>
      </header>

      {/* ========== HERO — White bg, bold text left, phone right ========== */}
      <section className="relative overflow-hidden px-5 pb-16 pt-12 md:px-8 md:pb-24 md:pt-20">
        <div className="mx-auto grid max-w-[76rem] items-center gap-10 md:grid-cols-2 md:gap-16">
          <Reveal>
            <Pill>Wishapp <Sparkles className="size-3.5" /></Pill>
            <h1 className="mt-6 leading-[1.05] font-extrabold tracking-tight" style={{ fontSize: 'clamp(2.4rem, 6vw, 4rem)', fontFamily: "'Poppins', sans-serif" }}>
              Your neighbourhood,<br /><span style={{ color: '#0b4dff' }}>your wishes</span> fulfilled.
            </h1>
            <p className="mt-5 max-w-[26rem] leading-relaxed" style={{ fontSize: 17, color: '#667' }}>
              Post what you need. People nearby see it and reply with proposals. Compare, chat and choose — all in one app.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/join" className="inline-flex h-[52px] items-center gap-2.5 rounded-full px-7 text-[15px] font-bold text-white transition-all hover:brightness-110" style={{ background: '#0b4dff' }}>
                Post your first wish <ArrowRight className="size-4" />
              </Link>
              <Link to="/login" className="inline-flex h-[52px] items-center gap-2 rounded-full border px-6 text-[14px] font-bold transition-all hover:bg-black/[.03]" style={{ borderColor: 'rgba(0,0,0,.12)', color: '#1e2133' }}>
                Log in
              </Link>
            </div>
            <div className="mt-6 flex items-center gap-4">
              <div className="flex -space-x-2">
                {['#0b4dff', '#667eea', '#8b5cf6', '#f59e0b'].map((c, i) => <PersonAvatar key={i} initials={['PR', 'KM', 'SA', 'ME'][i]} bg={c} size={36} />)}
              </div>
              <p style={{ fontSize: 13, color: '#999' }}>2,400+ neighbours already on Wishapp</p>
            </div>
          </Reveal>

          <Reveal delay={0.15} className="relative flex justify-center md:justify-end">
            <PhoneMockup className="l-float">
              <div className="p-3">
                <div className="flex items-center gap-1.5 pb-2.5"><Glyph size={14} /><span className="text-[10px] font-bold" style={{ color: '#1e2133' }}>Wishapp</span></div>
                <div className="mb-3 flex gap-2">{['You', 'Sa', 'Ki', 'Ra'].map((n, i) => (
                  <div key={n} className="grid w-10 justify-items-center gap-0.5">
                    <div className="grid size-9 place-items-center rounded-full p-[2px]" style={{ background: i === 0 ? 'transparent' : 'conic-gradient(from 210deg, #667eea, #b8f25b, #667eea)', border: i === 0 ? '1.5px dashed #0b4dff' : 'none' }}>
                      <span className="grid size-7 place-items-center rounded-full text-[8px] font-bold text-white" style={{ background: ['#0b4dff', '#f59e0b', '#8b5cf6', '#10b981'][i] }}>{n}</span>
                    </div>
                    <span style={{ fontSize: 7, color: '#999' }}>{n}</span>
                  </div>
                ))}</div>
                {[
                  { cat: 'Service', title: 'Need a plumber nearby', loc: 'Madhapur · 2.3 km', bg: '#f0f4ff', catBg: '#0b4dff', cta: 'Propose' },
                  { cat: 'Sell', title: 'iPhone 13 Pro — ₹35,000', loc: 'Miyapur · 4.1 km', bg: '#f4ffe8', catBg: '#5a9e0b', cta: 'Enquire' },
                ].map(w => (
                  <div key={w.title} className="mb-2 overflow-hidden rounded-xl" style={{ border: '1px solid rgba(0,0,0,.06)' }}>
                    <div className="h-16 w-full" style={{ background: `linear-gradient(135deg, ${w.bg}, white)` }} />
                    <div className="p-2.5">
                      <span className="mb-1 inline-block rounded-full px-2 py-0.5 text-[7px] font-bold text-white" style={{ background: w.catBg }}>{w.cat}</span>
                      <p className="text-[9px] font-bold" style={{ color: '#1e2133' }}>{w.title}</p>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="flex items-center gap-0.5 text-[7px]" style={{ color: '#999' }}><MapPin className="size-2" />{w.loc}</span>
                        <span className="rounded-full px-2 py-0.5 text-[7px] font-bold text-white" style={{ background: '#0b4dff' }}>{w.cta}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </PhoneMockup>

            <div className="l-float-d absolute left-0 top-[15%] hidden md:block">
              <div className="flex items-center gap-2 rounded-2xl bg-white p-3 shadow-xl" style={{ border: '1px solid rgba(0,0,0,.06)' }}>
                <span className="grid size-9 place-items-center rounded-xl" style={{ background: '#f0f4ff' }}><Handshake className="size-4" style={{ color: '#0b4dff' }} /></span>
                <div><p className="text-[11px] font-bold" style={{ color: '#1e2133' }}>3 Proposals</p><p style={{ fontSize: 9, color: '#999' }}>Compare quotes</p></div>
              </div>
            </div>
            <div className="l-float absolute bottom-[10%] left-[-5%] hidden md:block">
              <div className="flex items-center gap-2 rounded-2xl bg-white p-3 shadow-xl" style={{ border: '1px solid rgba(0,0,0,.06)' }}>
                <span className="grid size-9 place-items-center rounded-xl" style={{ background: '#f4ffe8' }}><MapPin className="size-4" style={{ color: '#5a9e0b' }} /></span>
                <div><p className="text-[11px] font-bold" style={{ color: '#1e2133' }}>2 km away</p><p style={{ fontSize: 9, color: '#999' }}>Hyperlocal</p></div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ========== BLUE SECTION — Stats ========== */}
      <section className="px-5 py-16 md:px-8 md:py-20" style={{ background: '#0b4dff', color: '#fff' }}>
        <div className="mx-auto max-w-[76rem]">
          <Reveal className="mb-12 text-center">
            <h2 className="font-extrabold tracking-tight" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontFamily: "'Poppins', sans-serif" }}>
              The numbers speak<br />for <span style={{ color: '#b8f25b' }}>themselves.</span>
            </h2>
          </Reveal>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
            {[
              { v: '50km', l: 'Maximum reach', icon: MapPin },
              { v: '23+', l: 'Wish categories', icon: Sparkles },
              { v: '4s', l: 'Avg response time', icon: Zap },
              { v: '100%', l: 'Free forever', icon: Star },
            ].map((s, i) => (
              <Reveal key={s.l} delay={i * 0.08}>
                <div className="rounded-2xl p-5 text-center md:p-6" style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.12)' }}>
                  <s.icon className="mx-auto mb-3 size-6" style={{ color: '#b8f25b' }} />
                  <div className="font-extrabold" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.4rem)', fontFamily: "'Poppins', sans-serif" }}>{s.v}</div>
                  <div className="mt-1 text-[12px] font-medium uppercase tracking-wider" style={{ color: 'rgba(255,255,255,.5)' }}>{s.l}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========== FEATURES — White, alternating layout ========== */}
      <section id="features" className="px-5 py-20 md:px-8 md:py-32">
        <div className="mx-auto max-w-[76rem]">
          <Reveal className="mb-16 text-center">
            <Pill dark><Sparkles className="size-3.5" /> Features</Pill>
            <h2 className="mt-6 font-extrabold tracking-tight" style={{ fontSize: 'clamp(2rem, 5vw, 3.2rem)', fontFamily: "'Poppins', sans-serif" }}>
              Everything you need,<br /><span style={{ color: '#0b4dff' }}>one app.</span>
            </h2>
          </Reveal>

          {[
            { title: <>Post a wish,<br />get <span style={{ color: '#0b4dff' }}>proposals.</span></>, desc: 'Tell your neighbourhood what you need — a plumber, a tutor, furniture. Add photos, budget and an expiry date. Shops and pros nearby reply with prices.', items: ['Set category & budget', 'Add photos', 'Choose your radius'], icon: Send, bg: '#f0f4ff', right: true },
            { title: <>Chat, compare,<br /><span style={{ color: '#0b4dff' }}>group discuss.</span></>, desc: 'Multi-select the best proposals and create a group chat named after your wish. Discuss, negotiate and choose — all within the app. No external links allowed.', items: ['1-on-1 & group chat', 'No links for safety', 'Named after your wish'], icon: MessageCircle, bg: '#f4ffe8', right: false },
            { title: <>Book, track<br />and <span style={{ color: '#0b4dff' }}>rate.</span></>, desc: 'Book a provider for a specific day and time. Track the job from request to completion. Rate and review when done.', items: ['Pick day & time', 'Real-time tracking', '5-star rating system'], icon: CalendarCheck, bg: '#fff4f0', right: true },
            { title: <>Donate &<br /><span style={{ color: '#0b4dff' }}>crowdfund.</span></>, desc: 'When a neighbour needs help, the whole area can step in. Every donation request is verified before going live. Payments through Razorpay.', items: ['Verified requests only', 'Secure payments', 'Community support'], icon: HandHeart, bg: '#f0f0ff', right: false },
          ].map((f, idx) => (
            <Reveal key={idx} className={`mb-16 grid items-center gap-10 md:grid-cols-2 md:gap-16 ${!f.right ? 'md:[direction:rtl]' : ''}`}>
              <div className="rounded-3xl p-8 md:p-12" style={{ background: f.bg, direction: 'ltr' }}>
                <div className="relative mx-auto w-fit">
                  <div className="grid size-24 place-items-center rounded-3xl shadow-lg md:size-32" style={{ background: '#fff' }}>
                    <f.icon className="size-10 md:size-14" style={{ color: '#0b4dff' }} />
                  </div>
                  <div className="l-float absolute -right-8 -top-4">
                    <Pill lime><Check className="size-3" />{f.items[0]}</Pill>
                  </div>
                  <div className="l-float-d absolute -bottom-4 -left-6">
                    <Pill><Zap className="size-3" />{f.items[2]}</Pill>
                  </div>
                </div>
              </div>
              <div style={{ direction: 'ltr' }}>
                <h3 className="mb-4 font-extrabold leading-tight tracking-tight" style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.2rem)', fontFamily: "'Poppins', sans-serif" }}>{f.title}</h3>
                <p className="mb-5 leading-relaxed" style={{ fontSize: 16, color: '#667' }}>{f.desc}</p>
                <ul className="grid gap-2.5">{f.items.map(item => (
                  <li key={item} className="flex items-center gap-3 text-[14px] font-semibold" style={{ color: '#1e2133' }}>
                    <span className="grid size-6 shrink-0 place-items-center rounded-full" style={{ background: '#b8f25b' }}><Check className="size-3.5" style={{ color: '#1a2e0a' }} strokeWidth={3} /></span>
                    {item}
                  </li>
                ))}</ul>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ========== LIME SECTION — How it works ========== */}
      <section id="how" className="px-5 py-20 md:px-8 md:py-28" style={{ background: '#b8f25b', color: '#1a2e0a' }}>
        <div className="mx-auto max-w-[76rem]">
          <Reveal className="mb-14 text-center">
            <h2 className="font-extrabold tracking-tight" style={{ fontSize: 'clamp(2rem, 5vw, 3.2rem)', fontFamily: "'Poppins', sans-serif" }}>
              How Wishapp works.
            </h2>
            <p className="mx-auto mt-3 max-w-[28rem]" style={{ fontSize: 16, color: '#3d5a1a' }}>Four steps from wish to done.</p>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-4">
            {[
              { n: '01', title: 'Post your wish', desc: 'What you need, sell or share.', icon: Send },
              { n: '02', title: 'Neighbours see it', desc: 'Everyone within your radius.', icon: Users },
              { n: '03', title: 'Proposals arrive', desc: 'Providers reply with quotes.', icon: Handshake },
              { n: '04', title: 'Pick the best', desc: 'Book, chat, rate when done.', icon: Star },
            ].map((s, i) => (
              <Reveal key={s.n} delay={i * 0.1}>
                <div className="rounded-3xl bg-white p-6 shadow-sm" style={{ border: '1px solid rgba(0,0,0,.04)' }}>
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-extrabold" style={{ fontSize: 28, color: '#0b4dff', fontFamily: "'Poppins', sans-serif" }}>{s.n}</span>
                    <span className="grid size-10 place-items-center rounded-xl" style={{ background: '#f0f4ff' }}><s.icon className="size-5" style={{ color: '#0b4dff' }} /></span>
                  </div>
                  <h3 className="mb-1 text-[16px] font-bold" style={{ color: '#1e2133' }}>{s.title}</h3>
                  <p style={{ fontSize: 13, color: '#667' }}>{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========== FOR USERS / PROVIDERS ========== */}
      <section className="px-5 py-20 md:px-8 md:py-28">
        <div className="mx-auto max-w-[76rem]">
          <Reveal className="mb-14 text-center">
            <h2 className="font-extrabold tracking-tight" style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontFamily: "'Poppins', sans-serif" }}>
              Built for <span style={{ color: '#0b4dff' }}>both sides.</span>
            </h2>
          </Reveal>
          <div className="grid gap-6 md:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-3xl p-8 md:p-10" style={{ background: '#f0f4ff', border: '1px solid rgba(11,77,255,.08)' }}>
                <Pill><Search className="size-3.5" /> If you have a wish</Pill>
                <h3 className="mb-5 mt-5 font-extrabold leading-tight" style={{ fontSize: 24, fontFamily: "'Poppins', sans-serif" }}>Find it nearby.<br />Compare. Choose.</h3>
                <ul className="grid gap-3">{['Find services & products around you', 'Compare quotes side by side', 'Sell your things to the best offer', 'See local news, offers & events'].map(x => (
                  <li key={x} className="flex items-start gap-3 text-[14px]" style={{ color: '#445' }}>
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full" style={{ background: '#0b4dff' }}><Check className="size-3.5 text-white" strokeWidth={3} /></span>{x}
                  </li>
                ))}</ul>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="h-full rounded-3xl p-8 md:p-10" style={{ background: '#1e2133', color: '#fff' }}>
                <Pill lime><Store className="size-3.5" /> If you run a shop</Pill>
                <h3 className="mb-5 mt-5 font-extrabold leading-tight" style={{ fontSize: 24, fontFamily: "'Poppins', sans-serif" }}>Get leads without<br />followers.</h3>
                <ul className="grid gap-3">{['List your services with prices', 'Reply to wishes near you', 'Show offers to local people', 'Get booked and build ratings'].map(x => (
                  <li key={x} className="flex items-start gap-3 text-[14px]" style={{ color: 'rgba(255,255,255,.65)' }}>
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full" style={{ background: '#b8f25b' }}><Check className="size-3.5" style={{ color: '#1a2e0a' }} strokeWidth={3} /></span>{x}
                  </li>
                ))}</ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ========== BLUE — Testimonials ========== */}
      <section className="px-5 py-20 md:px-8 md:py-28" style={{ background: '#0b4dff', color: '#fff' }}>
        <div className="mx-auto max-w-[76rem]">
          <Reveal className="mb-14 text-center">
            <h2 className="font-extrabold tracking-tight" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontFamily: "'Poppins', sans-serif" }}>
              What people <span style={{ color: '#b8f25b' }}>say.</span>
            </h2>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { name: 'Priya R.', area: 'Madhapur', text: 'Found an AC technician in 20 minutes. Three quotes, picked the cheapest. This is how local services should work.', color: '#667eea' },
              { name: 'Kiran M.', area: 'Miyapur', text: 'Sold my old sofa within a day. People nearby actually came to see it. No shipping, no hassle.', color: '#f59e0b' },
              { name: 'Sana K.', area: 'Gachibowli', text: 'The donation feature helped us raise money for a neighbour\'s surgery. The whole colony came together.', color: '#8b5cf6' },
            ].map((t, i) => (
              <Reveal key={t.name} delay={i * 0.1}>
                <div className="h-full rounded-3xl bg-white p-6" style={{ color: '#1e2133' }}>
                  <div className="mb-3 flex gap-0.5">{Array.from({ length: 5 }, (_, j) => <Star key={j} className="size-4" style={{ fill: '#f5a300', color: '#f5a300' }} />)}</div>
                  <p className="mb-5 text-[14px] leading-relaxed" style={{ color: '#445' }}>"{t.text}"</p>
                  <div className="flex items-center gap-3" style={{ borderTop: '1px solid rgba(0,0,0,.06)', paddingTop: 16 }}>
                    <PersonAvatar initials={t.name[0] + (t.name.split(' ')[1]?.[0] || '')} bg={t.color} size={40} />
                    <div><b className="text-[13px]">{t.name}</b><span className="block text-[11px]" style={{ color: '#999' }}>{t.area}, Hyderabad</span></div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========== SAFETY ========== */}
      <section className="px-5 py-20 md:px-8 md:py-28">
        <div className="mx-auto max-w-[76rem]">
          <Reveal className="mb-12 text-center">
            <h2 className="font-extrabold tracking-tight" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontFamily: "'Poppins', sans-serif" }}>
              Safe by <span style={{ color: '#0b4dff' }}>design.</span>
            </h2>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Shield, title: 'Verified donations', desc: 'Every request checked before going live.' },
              { icon: Timer, title: 'Posts expire', desc: 'You set the date. After that — hidden.' },
              { icon: MapPin, title: 'Your radius only', desc: '10, 20 or 50 km. Only people inside see it.' },
              { icon: BookOpen, title: 'No links in chat', desc: 'Prevents scam links. Chat stays safe.' },
            ].map((s, i) => (
              <Reveal key={s.title} delay={i * 0.07}>
                <div className="rounded-2xl p-5 text-center" style={{ background: '#f0f4ff', border: '1px solid rgba(11,77,255,.06)' }}>
                  <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl" style={{ background: '#b8f25b' }}><s.icon className="size-5" style={{ color: '#1a2e0a' }} /></span>
                  <h3 className="text-[14px] font-bold" style={{ color: '#1e2133' }}>{s.title}</h3>
                  <p className="mt-1.5 text-[12px]" style={{ color: '#999' }}>{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========== FAQ ========== */}
      <section id="faq" className="px-5 py-20 md:px-8 md:py-28" style={{ background: '#f0f4ff' }}>
        <div className="mx-auto max-w-[48rem]">
          <Reveal className="mb-10 text-center">
            <h2 className="font-extrabold tracking-tight" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontFamily: "'Poppins', sans-serif" }}>Frequently asked<br /><span style={{ color: '#0b4dff' }}>questions.</span></h2>
          </Reveal>
          <Reveal>{FAQ.map(f => <FaqItem key={f.q} q={f.q} a={f.a} />)}</Reveal>
        </div>
      </section>

      {/* ========== FINAL CTA — Lime ========== */}
      <section className="px-5 py-20 md:px-8 md:py-28" style={{ background: '#b8f25b' }}>
        <Reveal className="mx-auto max-w-[36rem] text-center">
          <Glyph size={48} />
          <h2 className="mt-5 font-extrabold tracking-tight" style={{ fontSize: 'clamp(2rem, 6vw, 3.4rem)', fontFamily: "'Poppins', sans-serif", color: '#1a2e0a' }}>
            Make your first<br />wish today.
          </h2>
          <p className="mx-auto mt-3 max-w-[22rem]" style={{ fontSize: 16, color: '#3d5a1a' }}>Free to join. Free to post. Your neighbours are waiting.</p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link to="/join" className="inline-flex h-[56px] w-full items-center justify-center gap-3 rounded-2xl text-[16px] font-extrabold text-white transition-all hover:brightness-110 active:scale-[.97] sm:w-auto sm:px-10" style={{ background: '#1e2133' }}>
              Sign Up <ArrowRight className="size-5" />
            </Link>
          </div>
          <p className="mt-5" style={{ fontSize: 13, color: '#3d5a1a99' }}>Already have an account? <Link to="/login" className="font-semibold hover:underline" style={{ color: '#1a2e0a' }}>Log in</Link></p>
        </Reveal>
      </section>

      {/* ========== FOOTER ========== */}
      <footer style={{ borderTop: '1px solid rgba(0,0,0,.06)' }}>
        <div className="mx-auto flex max-w-[76rem] flex-col items-center gap-4 px-5 py-8 text-center md:flex-row md:justify-between md:px-8 md:text-left">
          <div className="flex items-center gap-2"><Glyph size={24} /><span className="text-[14px] font-bold" style={{ color: '#1e2133' }}>Wishapp</span><span style={{ fontSize: 12, color: '#999' }}>· Don't search for it. Just wish for it.</span></div>
          <span style={{ fontSize: 11, color: '#bbb' }}>&copy; 2026 Wishapp. Made with love in Hyderabad.</span>
        </div>
      </footer>
    </div>
  );
}
