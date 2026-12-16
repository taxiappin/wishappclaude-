import { Building2, Clock, Globe, MapPin, Phone, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '@/api';
import { toast } from 'sonner';

const TYPES = ['shop', 'service', 'freelancer', 'restaurant', 'clinic', 'other'];

export default function BusinessProfile() {
  const [form, setForm] = useState({ businessName: '', businessType: 'service', description: '', hours: '', address: '', website: '', whatsapp: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/business-profile').then(r => {
      if (r.data?.profile) {
        const p = r.data.profile;
        setForm({ businessName: p.business_name, businessType: p.business_type, description: p.description, hours: p.hours, address: p.address, website: p.website, whatsapp: p.whatsapp });
      }
      setLoading(false);
    });
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const r = await api.put('/business-profile', form);
    if (r.ok) toast.success('Business profile saved');
  };

  if (loading) return <div className="page-scroll text-center py-8 text-muted">Loading...</div>;

  const set = (k, v) => setForm({ ...form, [k]: v });

  return (
    <div className="page-scroll">
      <h1 className="text-lg font-semibold mb-4 flex items-center gap-2"><Building2 size={20} /> Business Profile</h1>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-xs text-muted block mb-1">Business name *</label>
          <input value={form.businessName} onChange={e => set('businessName', e.target.value)} className="input" required />
        </div>
        <div>
          <label className="text-xs text-muted block mb-1">Type *</label>
          <div className="flex flex-wrap gap-2">
            {TYPES.map(t => (
              <button key={t} type="button" onClick={() => set('businessType', t)}
                className={`px-3 py-1 rounded-full text-xs capitalize transition-colors ${form.businessType === t ? 'bg-primary text-white' : 'bg-gray-100 text-ink'}`}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs text-muted block mb-1">Description</label>
          <textarea value={form.description} onChange={e => set('description', e.target.value)} className="input" rows={3} maxLength={500} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted block mb-1"><Clock size={12} className="inline" /> Hours</label>
            <input value={form.hours} onChange={e => set('hours', e.target.value)} placeholder="9am–6pm" className="input" />
          </div>
          <div>
            <label className="text-xs text-muted block mb-1"><Phone size={12} className="inline" /> WhatsApp</label>
            <input value={form.whatsapp} onChange={e => set('whatsapp', e.target.value)} placeholder="9876543210" className="input" />
          </div>
        </div>
        <div>
          <label className="text-xs text-muted block mb-1"><MapPin size={12} className="inline" /> Address</label>
          <input value={form.address} onChange={e => set('address', e.target.value)} className="input" />
        </div>
        <div>
          <label className="text-xs text-muted block mb-1"><Globe size={12} className="inline" /> Website</label>
          <input value={form.website} onChange={e => set('website', e.target.value)} placeholder="https://" className="input" />
        </div>
        <button type="submit" className="btn-primary w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2">
          <Save size={16} /> Save business profile
        </button>
      </form>
    </div>
  );
}
