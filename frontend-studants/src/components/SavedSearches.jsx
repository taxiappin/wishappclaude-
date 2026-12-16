import { Bell, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '@/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { CATS } from '@/meta';

export function SaveSearchButton({ query, category, radiusKm }) {
  const [saved, setSaved] = useState(false);
  const save = async () => {
    try { await api.post('/saved-searches', { query, category, radiusKm }); setSaved(true); toast.success('Search saved! You\'ll get alerts for new matches.'); }
    catch (e) { toast.error(e.message); }
  };
  if (saved) return <span className="text-xs text-green-600 flex items-center gap-1"><Bell className="size-3" /> Saved</span>;
  return <button onClick={save} className="text-xs text-primary hover:underline flex items-center gap-1"><Bell className="size-3" /> Save search</button>;
}

export function SavedSearchesList() {
  const [items, setItems] = useState([]);
  useEffect(() => { api.get('/saved-searches').then(d => setItems(d.searches)).catch(() => {}); }, []);
  const remove = async (id) => { await api.del(`/saved-searches/${id}`); setItems(items.filter(s => s.id !== id)); };
  if (!items.length) return <p className="text-sm text-muted-foreground">No saved searches</p>;
  return (
    <div className="space-y-2">
      {items.map(s => (
        <div key={s.id} className="flex items-center gap-3 rounded-xl border p-3">
          <Search className="size-4 text-muted-foreground shrink-0" />
          <div className="flex-1 min-w-0">
            <span className="text-sm font-medium">{s.query || 'All'}</span>
            {s.category && <span className="ml-2 text-xs text-muted-foreground">{CATS[s.category]?.label || s.category}</span>}
            <span className="text-xs text-muted-foreground ml-2">{s.radius_km} km</span>
          </div>
          <button onClick={() => remove(s.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
        </div>
      ))}
    </div>
  );
}
