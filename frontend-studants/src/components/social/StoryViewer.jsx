import { ChevronLeft, ChevronRight, Heart, MapPin, MessageCircle, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api';
import { UserAvatar } from './bits';
import { CATS, ago } from '@/meta';
import { cn } from '@/lib/utils';

function ProgressBar({ total, current, progress }) {
  return (
    <div className="flex gap-1" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
          <div className="h-full bg-white transition-[width] duration-100 ease-linear"
            style={{ width: i < current ? '100%' : i === current ? `${progress}%` : '0%' }} />
        </div>
      ))}
    </div>
  );
}

function StorySlide({ post }) {
  const I = CATS[post.category]?.icon;
  const catLabel = CATS[post.category]?.label ?? post.category;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center text-white">
      {post.photos?.[0] ? (
        <img src={post.photos[0]} alt="" className="max-h-[45vh] w-full max-w-[20rem] rounded-2xl object-cover" />
      ) : (
        <div className="grid size-28 place-items-center rounded-3xl bg-white/15">
          {I && <I className="size-14 text-white/80" />}
        </div>
      )}
      <div className="max-w-sm">
        <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wide">
          {I && <I className="size-3.5" />}{catLabel}
          {post.intent && <span className="ml-1 opacity-70">· {post.intent}</span>}
        </span>
        <h3 className="mt-3 font-display text-xl font-bold leading-tight">{post.title}</h3>
        {post.description && <p className="mt-2 line-clamp-3 text-sm text-white/80">{post.description}</p>}
        {post.budget > 0 && <p className="mt-2 text-lg font-bold">₹{post.budget.toLocaleString('en-IN')}</p>}
      </div>
    </div>
  );
}

export default function StoryViewer({ people, startIndex, onClose }) {
  const nav = useNavigate();
  const [personIdx, setPersonIdx] = useState(startIndex);
  const [slideIdx, setSlideIdx] = useState(0);
  const [posts, setPosts] = useState({});
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef(null);
  const pausedRef = useRef(false);
  const DURATION = 5000;

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const person = people[personIdx];
  const slides = posts[person?.id] ?? [];

  const loadPosts = useCallback(async (pid) => {
    if (posts[pid]) return;
    setLoading(true);
    try {
      const r = await api.get(`/posts?all=1&author=${pid}&limit=10`);
      setPosts((prev) => ({ ...prev, [pid]: r.posts?.length ? r.posts : [] }));
    } catch {
      setPosts((prev) => ({ ...prev, [pid]: [] }));
    } finally {
      setLoading(false);
    }
  }, [posts]);

  useEffect(() => {
    if (person) loadPosts(person.id);
  }, [person?.id, loadPosts]);

  const goNext = useCallback(() => {
    if (slideIdx < slides.length - 1) {
      setSlideIdx(slideIdx + 1);
      setProgress(0);
    } else if (personIdx < people.length - 1) {
      setPersonIdx(personIdx + 1);
      setSlideIdx(0);
      setProgress(0);
    } else {
      onClose();
    }
  }, [slideIdx, slides.length, personIdx, people.length, onClose]);

  const goPrev = useCallback(() => {
    if (slideIdx > 0) {
      setSlideIdx(slideIdx - 1);
      setProgress(0);
    } else if (personIdx > 0) {
      setPersonIdx(personIdx - 1);
      setSlideIdx(0);
      setProgress(0);
    }
  }, [slideIdx, personIdx]);

  useEffect(() => {
    if (loading || !slides.length) return;
    setProgress(0);
    const start = Date.now();
    const tick = () => {
      if (pausedRef.current) { timerRef.current = requestAnimationFrame(tick); return; }
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / DURATION) * 100);
      setProgress(pct);
      if (pct >= 100) goNext();
      else timerRef.current = requestAnimationFrame(tick);
    };
    timerRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(timerRef.current);
  }, [loading, slides.length, slideIdx, personIdx, goNext]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, goNext, goPrev]);

  const handleTap = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width * 0.3) goPrev();
    else goNext();
  };

  if (!person) return null;

  const bgColors = ['from-blue-600 to-indigo-900', 'from-emerald-600 to-teal-900', 'from-purple-600 to-indigo-900', 'from-orange-500 to-red-700', 'from-cyan-600 to-blue-900'];
  const bg = bgColors[personIdx % bgColors.length];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black" role="dialog" aria-label={`${person.name}'s stories`}>
      <div className={cn('relative flex h-full w-full max-w-[28rem] flex-col overflow-hidden bg-gradient-to-b md:h-[calc(100dvh-3rem)] md:rounded-2xl', bg)}>
        <div className="absolute inset-x-0 top-0 z-20 p-3 pb-0">
          <ProgressBar total={slides.length || 1} current={slideIdx} progress={progress} />
          <div className="mt-3 flex items-center gap-3">
            <button onClick={() => nav(`/people/${person.id}`)} className="flex items-center gap-2.5">
              <UserAvatar name={person.name} className="size-9 ring-2 ring-white/50" />
              <div className="text-left text-white">
                <b className="text-sm font-semibold">{person.name}</b>
                <span className="flex items-center gap-1 text-[11px] text-white/70">
                  {person.areaLabel && <><MapPin className="size-3" />{person.areaLabel}</>}
                  {person.distanceKm != null && <span>· {person.distanceKm} km</span>}
                </span>
              </div>
            </button>
            <span className="flex-1" />
            <button onClick={onClose} className="grid size-9 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25" aria-label="Close">
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 cursor-pointer select-none items-center pt-20 pb-20"
          onClick={handleTap}
          onPointerDown={() => { pausedRef.current = true; }}
          onPointerUp={() => { pausedRef.current = false; }}>
          {loading ? (
            <div className="flex w-full flex-col items-center gap-3 text-white/60">
              <div className="size-10 animate-spin rounded-full border-2 border-white/20 border-t-white/80" />
            </div>
          ) : slides.length === 0 ? (
            <div className="flex w-full flex-col items-center gap-3 px-6 text-center text-white/60">
              <MessageCircle className="size-10" />
              <p className="text-sm">No active wishes</p>
            </div>
          ) : (
            <StorySlide post={slides[slideIdx]} />
          )}
        </div>

        {slides.length > 0 && (
          <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-4 p-4">
            <button onClick={() => nav(`/posts/${slides[slideIdx]?.id}`)}
              className="flex items-center gap-2 rounded-full bg-white/20 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/30">
              <Heart className="size-4" /> View wish
            </button>
            <button onClick={() => { const p = slides[slideIdx]; if (p) api.post('/chats/direct', { userId: person.id, postId: p.id }).then((r) => nav(`/chats/${r.id}`)).catch(() => {}); }}
              className="flex items-center gap-2 rounded-full bg-white/20 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/30">
              <MessageCircle className="size-4" /> Message
            </button>
          </div>
        )}

        <button onClick={goPrev} aria-label="Previous" className="absolute top-1/2 left-2 z-20 hidden -translate-y-1/2 rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20 md:block"><ChevronLeft className="size-5" /></button>
        <button onClick={goNext} aria-label="Next" className="absolute top-1/2 right-2 z-20 hidden -translate-y-1/2 rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20 md:block"><ChevronRight className="size-5" /></button>
      </div>

      {personIdx > 0 && (
        <button onClick={() => { setPersonIdx(personIdx - 1); setSlideIdx(0); setProgress(0); }}
          className="absolute left-4 top-1/2 hidden -translate-y-1/2 opacity-60 hover:opacity-100 xl:block" aria-label="Previous person">
          <div className="grid size-16 place-items-center rounded-full bg-white/10">
            <UserAvatar name={people[personIdx - 1].name} className="size-12" />
          </div>
        </button>
      )}
      {personIdx < people.length - 1 && (
        <button onClick={() => { setPersonIdx(personIdx + 1); setSlideIdx(0); setProgress(0); }}
          className="absolute right-4 top-1/2 hidden -translate-y-1/2 opacity-60 hover:opacity-100 xl:block" aria-label="Next person">
          <div className="grid size-16 place-items-center rounded-full bg-white/10">
            <UserAvatar name={people[personIdx + 1].name} className="size-12" />
          </div>
        </button>
      )}
    </div>,
    document.body
  );
}
