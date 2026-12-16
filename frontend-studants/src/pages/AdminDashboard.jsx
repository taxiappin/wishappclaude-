import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import { toast } from 'sonner';
import { Users, FileText, MessageSquare, Flag, Calendar, DollarSign, Shield, Megaphone, Server, ChevronLeft, ChevronRight, Search, Ban, CheckCircle, Trash2, Eye, X } from 'lucide-react';

const tabs = ['Dashboard', 'Users', 'Posts', 'Reports', 'Review', 'Bookings', 'Donations', 'Announce', 'System'];

function StatCard({ icon: Icon, label, value, sub, color = 'bg-blue-50 text-blue-600' }) {
  return (
    <div className="rounded-2xl bg-white border border-gray-100 p-4 flex items-start gap-3">
      <div className={`rounded-xl p-2.5 ${color}`}><Icon size={20} /></div>
      <div><div className="text-2xl font-semibold text-gray-900">{value}</div><div className="text-sm text-gray-500">{label}</div>{sub && <div className="text-xs text-green-600 mt-0.5">{sub}</div>}</div>
    </div>
  );
}

function Pager({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center gap-2 justify-center mt-4">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)} className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30"><ChevronLeft size={18} /></button>
      <span className="text-sm text-gray-500">{page} / {pages}</span>
      <button disabled={page >= pages} onClick={() => onChange(page + 1)} className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30"><ChevronRight size={18} /></button>
    </div>
  );
}

function DashboardTab({ stats }) {
  if (!stats) return <div className="p-8 text-center text-gray-400">Loading...</div>;
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
      <StatCard icon={Users} label="Total users" value={stats.users} sub={`+${stats.todayUsers} today`} />
      <StatCard icon={FileText} label="Total posts" value={stats.posts} sub={`+${stats.todayPosts} today`} color="bg-lime-50 text-lime-600" />
      <StatCard icon={Eye} label="Active wishes" value={stats.activePosts} color="bg-green-50 text-green-600" />
      <StatCard icon={MessageSquare} label="Proposals" value={stats.proposals} color="bg-purple-50 text-purple-600" />
      <StatCard icon={DollarSign} label="Donations" value={`₹${stats.donations}`} color="bg-yellow-50 text-yellow-600" />
      <StatCard icon={Flag} label="Open reports" value={stats.openReports} color="bg-red-50 text-red-600" />
      <StatCard icon={Calendar} label="Bookings" value={stats.bookings} color="bg-cyan-50 text-cyan-600" />
      <StatCard icon={Ban} label="Banned users" value={stats.bannedUsers} color="bg-red-50 text-red-500" />
      <StatCard icon={Shield} label="Providers" value={stats.providers} color="bg-indigo-50 text-indigo-600" />
    </div>
  );
}

function UsersTab() {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const load = useCallback(async () => {
    const r = await api.get(`/admin/users?q=${q}&role=${role}&page=${page}`);
    setUsers(r.data.users); setPages(r.data.pages);
  }, [q, role, page]);
  useEffect(() => { load(); }, [load]);
  const act = async (uid, action, body) => {
    await api[action.startsWith('delete') ? 'del' : 'patch'](`/admin/users/${uid}/${action}`, body);
    toast.success('Done'); load();
  };
  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder="Search users..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm" /></div>
        <select value={role} onChange={e => { setRole(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white">
          <option value="">All roles</option><option value="user">User</option><option value="admin">Admin</option><option value="banned">Banned</option>
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-gray-500 border-b"><th className="pb-2 font-medium">Name</th><th className="pb-2 font-medium">Email</th><th className="pb-2 font-medium">Phone</th><th className="pb-2 font-medium">Role</th><th className="pb-2 font-medium">Verified</th><th className="pb-2 font-medium">Actions</th></tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-2.5 font-medium">{u.name}</td>
                <td className="py-2.5 text-gray-500">{u.email}</td>
                <td className="py-2.5 text-gray-500">{u.phone || '—'}</td>
                <td className="py-2.5"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.role === 'admin' ? 'bg-blue-100 text-blue-700' : u.role === 'banned' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>{u.role}</span></td>
                <td className="py-2.5">{u.verified ? <CheckCircle size={16} className="text-green-500" /> : '—'}</td>
                <td className="py-2.5 flex gap-1">
                  {!u.verified && <button onClick={() => act(u.id, 'verify')} className="text-xs px-2 py-1 rounded-lg bg-green-50 text-green-700 hover:bg-green-100" title="Verify">Verify</button>}
                  {u.role !== 'banned' && <button onClick={() => act(u.id, 'ban')} className="text-xs px-2 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100" title="Ban"><Ban size={13} /></button>}
                  {u.role === 'banned' && <button onClick={() => act(u.id, 'unban')} className="text-xs px-2 py-1 rounded-lg bg-green-50 text-green-700 hover:bg-green-100">Unban</button>}
                  {u.role !== 'admin' && <button onClick={() => act(u.id, 'role', { role: 'admin' })} className="text-xs px-2 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100">Make admin</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} onChange={setPage} />
    </div>
  );
}

function PostsTab() {
  const [posts, setPosts] = useState([]);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const load = useCallback(async () => {
    const r = await api.get(`/admin/posts?status=${status}&page=${page}`);
    setPosts(r.data.posts); setPages(r.data.pages);
  }, [status, page]);
  useEffect(() => { load(); }, [load]);
  const act = async (id, action, body) => {
    if (action === 'delete') { await api.del(`/admin/posts/${id}`); } else { await api.patch(`/admin/posts/${id}/status`, body); }
    toast.success('Done'); load();
  };
  return (
    <div>
      <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white mb-4">
        <option value="">All status</option><option value="active">Active</option><option value="closed">Closed</option><option value="flagged">Flagged</option><option value="pending_review">Pending review</option>
      </select>
      <div className="space-y-2">
        {posts.map(p => (
          <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-white border border-gray-100">
            <div>
              <div className="font-medium text-sm">{p.title}</div>
              <div className="text-xs text-gray-500">{p.author?.name} · {p.category} · <span className={p.status === 'active' ? 'text-green-600' : p.status === 'flagged' ? 'text-red-600' : 'text-gray-500'}>{p.status}</span></div>
            </div>
            <div className="flex gap-1">
              {p.status !== 'active' && <button onClick={() => act(p.id, 'status', { status: 'active' })} className="text-xs px-2 py-1 rounded-lg bg-green-50 text-green-700 hover:bg-green-100">Activate</button>}
              {p.status === 'active' && <button onClick={() => act(p.id, 'status', { status: 'flagged' })} className="text-xs px-2 py-1 rounded-lg bg-yellow-50 text-yellow-700 hover:bg-yellow-100">Flag</button>}
              <button onClick={() => act(p.id, 'delete')} className="text-xs px-2 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100"><Trash2 size={13} /></button>
            </div>
          </div>
        ))}
      </div>
      <Pager page={page} pages={pages} onChange={setPage} />
    </div>
  );
}

function ReportsTab() {
  const [reports, setReports] = useState([]);
  const [status, setStatus] = useState('open');
  const load = useCallback(async () => {
    const r = await api.get(`/admin/reports?status=${status}`);
    setReports(r.data.reports);
  }, [status]);
  useEffect(() => { load(); }, [load]);
  return (
    <div>
      <div className="flex gap-2 mb-4">
        {['open', 'resolved', 'dismissed'].map(s => <button key={s} onClick={() => setStatus(s)} className={`px-3 py-1.5 rounded-xl text-sm ${status === s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}>{s}</button>)}
      </div>
      <div className="space-y-2">
        {reports.map(r => (
          <div key={r.id} className="flex items-center justify-between p-3 rounded-xl bg-white border border-gray-100">
            <div>
              <div className="text-sm"><span className="font-medium">{r.reporter_name}</span> reported <span className="font-medium">{r.target_type} #{r.target_id}</span>{r.target_name && ` (${r.target_name})`}</div>
              <div className="text-xs text-gray-500">{r.reason}</div>
            </div>
            {r.status === 'open' && <div className="flex gap-1">
              <button onClick={async () => { await api.patch(`/admin/reports/${r.id}`, { status: 'resolved' }); toast.success('Resolved'); load(); }} className="text-xs px-2 py-1 rounded-lg bg-green-50 text-green-700">Resolve</button>
              <button onClick={async () => { await api.patch(`/admin/reports/${r.id}`, { status: 'dismissed' }); toast.success('Dismissed'); load(); }} className="text-xs px-2 py-1 rounded-lg bg-gray-100 text-gray-600">Dismiss</button>
            </div>}
          </div>
        ))}
        {!reports.length && <div className="text-center text-gray-400 py-8">No {status} reports</div>}
      </div>
    </div>
  );
}

function ReviewTab() {
  const [posts, setPosts] = useState([]);
  const load = async () => { const r = await api.get('/admin/review'); setPosts(r.data.posts); };
  useEffect(() => { load(); }, []);
  return (
    <div className="space-y-2">
      {posts.map(p => (
        <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-white border border-gray-100">
          <div><div className="font-medium text-sm">{p.title}</div><div className="text-xs text-gray-500">{p.author?.name} · {p.category}</div></div>
          <div className="flex gap-1">
            <button onClick={async () => { await api.post(`/admin/posts/${p.id}/approve`); toast.success('Approved'); load(); }} className="text-xs px-3 py-1.5 rounded-lg bg-green-600 text-white">Approve</button>
            <button onClick={async () => { await api.post(`/admin/posts/${p.id}/reject`); toast.success('Rejected'); load(); }} className="text-xs px-3 py-1.5 rounded-lg bg-red-600 text-white">Reject</button>
          </div>
        </div>
      ))}
      {!posts.length && <div className="text-center text-gray-400 py-8">No posts pending review</div>}
    </div>
  );
}

function BookingsTab() {
  const [bookings, setBookings] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  useEffect(() => {
    api.get(`/admin/bookings?page=${page}`).then(r => { setBookings(r.data.bookings); setPages(r.data.pages); });
  }, [page]);
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-gray-500 border-b"><th className="pb-2 font-medium">Customer</th><th className="pb-2 font-medium">Provider</th><th className="pb-2 font-medium">Status</th><th className="pb-2 font-medium">Date</th><th className="pb-2 font-medium">Rating</th></tr></thead>
          <tbody>
            {bookings.map(b => (
              <tr key={b.id} className="border-b border-gray-50">
                <td className="py-2.5">{b.customer_name}</td>
                <td className="py-2.5">{b.provider_name}</td>
                <td className="py-2.5"><span className={`px-2 py-0.5 rounded-full text-xs ${b.status === 'completed' ? 'bg-green-100 text-green-700' : b.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{b.status}</span></td>
                <td className="py-2.5 text-gray-500">{new Date(b.date).toLocaleDateString()}</td>
                <td className="py-2.5">{b.rating ? `${b.rating}/5` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} onChange={setPage} />
    </div>
  );
}

function DonationsTab() {
  const [donations, setDonations] = useState([]);
  const [total, setTotal] = useState(0);
  useEffect(() => { api.get('/admin/donations').then(r => { setDonations(r.data.donations); setTotal(r.data.total); }); }, []);
  return (
    <div>
      <div className="mb-4 p-4 rounded-xl bg-green-50 border border-green-100"><span className="text-sm text-green-700">Total collected:</span> <span className="text-xl font-semibold text-green-800">₹{total}</span></div>
      <div className="space-y-2">
        {donations.map(d => (
          <div key={d.id} className="flex items-center justify-between p-3 rounded-xl bg-white border border-gray-100">
            <div><div className="text-sm font-medium">{d.donor_name} → {d.post_title}</div><div className="text-xs text-gray-500">₹{d.amount} · {d.status}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AnnounceTab() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const send = async () => {
    if (!title.trim()) return;
    setSending(true);
    const r = await api.post('/admin/announce', { title, body });
    toast.success(`Sent to ${r.data.notified} users`);
    setTitle(''); setBody(''); setSending(false);
  };
  return (
    <div className="max-w-lg space-y-3">
      <div><label className="text-sm font-medium text-gray-700 block mb-1">Title</label><input value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm" placeholder="Announcement title" /></div>
      <div><label className="text-sm font-medium text-gray-700 block mb-1">Body (optional)</label><textarea value={body} onChange={e => setBody(e.target.value)} rows={3} className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm" placeholder="Details..." /></div>
      <button onClick={send} disabled={sending || !title.trim()} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium disabled:opacity-50 flex items-center gap-2"><Megaphone size={16} /> {sending ? 'Sending...' : 'Send to all users'}</button>
    </div>
  );
}

function SystemTab() {
  const [info, setInfo] = useState(null);
  useEffect(() => { api.get('/admin/system').then(r => setInfo(r.data)); }, []);
  if (!info) return <div className="p-8 text-center text-gray-400">Loading...</div>;
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <StatCard icon={Server} label="Node.js" value={info.nodeVersion} color="bg-green-50 text-green-600" />
      <StatCard icon={Server} label="Uptime" value={`${Math.floor(info.uptime / 3600)}h ${Math.floor((info.uptime % 3600) / 60)}m`} color="bg-blue-50 text-blue-600" />
      <StatCard icon={Server} label="Memory" value={`${info.memoryMB} MB`} color="bg-purple-50 text-purple-600" />
      <StatCard icon={Server} label="DB size" value={`${(info.dbSizeBytes / 1048576).toFixed(1)} MB`} color="bg-yellow-50 text-yellow-600" />
    </div>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('Dashboard');
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get('/admin/stats').then(r => setStats(r.data)).catch(() => toast.error('Admin access required')); }, []);

  const content = { Dashboard: <DashboardTab stats={stats} />, Users: <UsersTab />, Posts: <PostsTab />, Reports: <ReportsTab />, Review: <ReviewTab />, Bookings: <BookingsTab />, Donations: <DonationsTab />, Announce: <AnnounceTab />, System: <SystemTab /> };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b px-4 py-3 flex items-center gap-3">
        <Shield size={20} className="text-blue-600" />
        <h1 className="text-lg font-semibold">Admin Panel</h1>
        {stats && <span className="ml-auto text-xs text-gray-400">{stats.users} users · {stats.posts} posts</span>}
      </div>
      <div className="flex overflow-x-auto gap-1 px-4 py-2 bg-white border-b">
        {tabs.map(t => <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-xl text-sm whitespace-nowrap transition-colors ${tab === t ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>{t}</button>)}
      </div>
      <div className="p-4 max-w-6xl mx-auto">{content[tab]}</div>
    </div>
  );
}
