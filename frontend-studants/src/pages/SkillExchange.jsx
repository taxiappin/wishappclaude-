import { ArrowLeftRight, Plus, Trash2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '@/api';
import { toast } from 'sonner';

export default function SkillExchange() {
  const [mine, setMine] = useState([]);
  const [nearby, setNearby] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ offerSkill: '', wantSkill: '', description: '', expiresInDays: 30 });

  const load = () => api.get('/skill-exchange').then(r => { setMine(r.data.mine); setNearby(r.data.nearby); });
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    const r = await api.post('/skill-exchange', form);
    if (r.ok) {
      toast.success(r.data.matched ? 'Match found!' : 'Posted — we\'ll notify you on a match');
      setShowForm(false);
      setForm({ offerSkill: '', wantSkill: '', description: '', expiresInDays: 30 });
      load();
    }
  };

  const remove = async (id) => {
    await api.del(`/skill-exchange/${id}`);
    load();
  };

  return (
    <div className="page-scroll">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold">Skill Exchange</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-1 text-sm px-3 py-1.5 rounded-full">
          <Plus size={16} /> Offer a skill
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card-surface p-4 mb-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="I can teach..." value={form.offerSkill} onChange={e => setForm({ ...form, offerSkill: e.target.value })} className="input" required />
            <input placeholder="I want to learn..." value={form.wantSkill} onChange={e => setForm({ ...form, wantSkill: e.target.value })} className="input" required />
          </div>
          <textarea placeholder="Details (optional)" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="input" rows={2} />
          <button type="submit" className="btn-primary w-full py-2 rounded-xl text-sm">Post exchange</button>
        </form>
      )}

      {mine.length > 0 && (
        <section className="mb-6">
          <h2 className="text-sm font-medium text-muted mb-2">My exchanges</h2>
          {mine.map(s => (
            <div key={s.id} className="card-surface p-3 mb-2 flex items-center gap-3">
              <ArrowLeftRight size={20} className="text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{s.offer_skill} <span className="text-muted">↔</span> {s.want_skill}</p>
                <p className="text-xs text-muted">{s.status === 'matched' ? `Matched with ${s.matched_name}` : 'Looking for a match...'}</p>
              </div>
              <button onClick={() => remove(s.id)} className="text-muted hover:text-red-500"><Trash2 size={16} /></button>
            </div>
          ))}
        </section>
      )}

      <section>
        <h2 className="text-sm font-medium text-muted mb-2">Nearby exchanges</h2>
        {nearby.length === 0 ? (
          <div className="text-center py-8 text-muted">
            <Users size={32} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">No exchanges nearby yet</p>
          </div>
        ) : nearby.map(s => (
          <div key={s.id} className="card-surface p-3 mb-2">
            <p className="text-sm font-medium">{s.name} offers <span className="text-primary">{s.offer_skill}</span></p>
            <p className="text-xs text-muted">Wants: {s.want_skill}{s.description ? ` — ${s.description}` : ''}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
