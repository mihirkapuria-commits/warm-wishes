import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  BookOpen,
  Wrench,
  IndianRupee,
  Cpu,
  Megaphone,
  Settings,
  ScrollText,
  LogOut,
  Search,
  Download,
  Plus,
  X
} from 'lucide-react';

type Props = { token: string; onLogout: () => void };

const tabs = [
  'Dashboard',
  'Users / Leads',
  'Customers',
  'Blog',
  'Utilities',
  'Pricing',
  'AI Providers',
  'AdSense',
  'Settings',
  'Audit Log'
] as const;
type Tab = (typeof tabs)[number];

const tabIcons: Record<Tab, React.ComponentType<{ className?: string }>> = {
  Dashboard: LayoutDashboard,
  'Users / Leads': Users,
  Customers: UserCheck,
  Blog: BookOpen,
  Utilities: Wrench,
  Pricing: IndianRupee,
  'AI Providers': Cpu,
  AdSense: Megaphone,
  Settings: Settings,
  'Audit Log': ScrollText
};

export function AdminPortal({ token, onLogout }: Props) {
  const [tab, setTab] = useState<Tab>('Dashboard');
  const [data, setData] = useState<any>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [pricing, setPricing] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [providerEditor, setProviderEditor] = useState<any>({
    provider_key: '',
    provider_name: '',
    role_description: '',
    model_id: '',
    api_base_url: ''
  });
  const [activity, setActivity] = useState<any>(null);
  const [refund, setRefund] = useState<any>({
    amount_inr: '',
    effective_date: new Date().toISOString().slice(0, 10),
    reason: ''
  });

  const load = async (view = tab) => {
    setBusy(true);
    try {
      if (view === 'Pricing') {
        const r = await fetch('/api/admin/pricing', { headers: { Authorization: 'Bearer ' + token } });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Unable to load pricing');
        setPricing(d.pricing || []);
        return;
      }
      if (view === 'AI Providers') {
        const r = await fetch('/api/admin/providers', { headers: { Authorization: 'Bearer ' + token } });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Unable to load providers');
        setProviders(d.providers || []);
        return;
      }
      const r = await fetch(
        '/api/admin/portal?view=' + encodeURIComponent(view.toLowerCase().replaceAll(' ', '_').replace('/', '')),
        { headers: { Authorization: 'Bearer ' + token } }
      );
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Unable to load admin data');
      setData(d);
    } catch (e: any) {
      setNotice(e.message || 'Could not load data');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    load(tab);
  }, [tab]);

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/pricing', { headers: { Authorization: 'Bearer ' + token } }).then((r) => r.json()),
      fetch('/api/admin/providers', { headers: { Authorization: 'Bearer ' + token } }).then((r) => r.json())
    ])
      .then(([p, a]) => {
        if (p.pricing) setPricing(p.pricing);
        if (a.providers) setProviders(a.providers);
      })
      .catch(() => {});
  }, [token]);

  const savePrice = async (service_type: string, price_inr: number) => {
    const r = await fetch('/api/admin/pricing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ service_type, price_inr })
    });
    const d = await r.json();
    setNotice(d.success ? 'Price updated.' : d.error || 'Unable to save price.');
  };

  const addProvider = async () => {
    const r = await fetch('/api/admin/providers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ action: 'add', ...providerEditor })
    });
    const x = await r.json();
    setNotice(x.success ? x.message : x.error || 'Unable to add provider.');
    if (x.success) {
      setProviderEditor({ provider_key: '', provider_name: '', role_description: '', model_id: '', api_base_url: '' });
      await load('AI Providers');
    }
  };

  const deleteProvider = async (p: any) => {
    if (!confirm('Delete ' + p.provider_name + ' from the provider list?')) return;
    const r = await fetch('/api/admin/providers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ action: 'delete', id: p.id })
    });
    const x = await r.json();
    setNotice(x.success ? x.message : x.error || 'Unable to delete provider.');
    if (x.success) await load('AI Providers');
  };

  const saveProvider = async (p: any) => {
    const r = await fetch('/api/admin/providers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({
        id: p.id,
        priority_rank: Number(p.priority_rank),
        is_enabled: Number(p.is_enabled),
        model_id: p.model_id
      })
    });
    const d = await r.json();
    setNotice(d.success ? 'AI provider settings updated.' : d.error || 'Unable to update provider.');
  };

  const openActivity = async (customerId: string) => {
    setBusy(true);
    try {
      const r = await fetch('/api/admin/portal?view=customer_activity&customer_id=' + encodeURIComponent(customerId), {
        headers: { Authorization: 'Bearer ' + token }
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Unable to load user activity');
      setActivity(d);
    } catch (e: any) {
      setNotice(e.message || 'Unable to load user activity');
    } finally {
      setBusy(false);
    }
  };

  const uploadBlogImage = async (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setNotice('Choose a JPEG, PNG or WebP image up to 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const r = await fetch('/api/admin/blog-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify({ dataUrl: reader.result })
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Image upload failed');
        setEditor((old: any) => ({ ...old, cover_image_url: d.imageUrl }));
        setNotice('Blog image uploaded.');
      } catch (e: any) {
        setNotice(e.message || 'Image upload failed');
      }
    };
    reader.readAsDataURL(file);
  };

  const exportCsv = () => {
    const rows = data.records || [];
    if (!rows.length) return;
    const keys = Object.keys(rows[0]);
    const esc = (v: any) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = [keys.map(esc).join(','), ...rows.map((row: any) => keys.map((k) => esc(row[k])).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = tab.toLowerCase().replaceAll(' ', '-') + '.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const act = async (action: string, payload: any = {}) => {
    setBusy(true);
    setNotice('');
    try {
      const r = await fetch('/api/admin/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ action, ...payload })
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Action failed');
      setNotice(d.message || 'Saved successfully.');
      setEditor(null);
      await load(tab);
    } catch (e: any) {
      setNotice(e.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    'mt-1.5 w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-3.5 py-2.5 text-sm font-normal text-[#1C1C18] outline-none transition focus:border-[#410C25] focus:ring-2 focus:ring-[#410C25]/15';

  const field = (label: string, key: string, type = 'text') => (
    <label className="block text-xs font-medium text-[#514347]">
      {label}
      <input
        type={type}
        value={editor?.[key] ?? ''}
        onChange={(e) => setEditor({ ...editor, [key]: e.target.value })}
        className={inputCls}
      />
    </label>
  );

  const area = (label: string, key: string) => (
    <label className="block text-xs font-medium text-[#514347]">
      {label}
      <textarea
        rows={7}
        value={editor?.[key] ?? ''}
        onChange={(e) => setEditor({ ...editor, [key]: e.target.value })}
        className={inputCls}
      />
    </label>
  );

  const savePost = () => act('save_blog_post', { post: editor });
  const saveUtility = (publish = false) =>
    act('save_utility', { utility: { ...editor, is_published: publish ? 1 : Number(editor?.is_published || 0) } });

  const customersCount = Number(data.metrics?.customers || 0);
  const milestoneTarget = Math.max(1, Number(data.metrics?.customer_milestone_target || 100));
  const milestonePct = Math.min(100, Math.round((customersCount / milestoneTarget) * 100));

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 font-body text-[#1C1C18] sm:px-6 lg:px-8 lg:py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Persistent 256px Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col rounded-2xl border border-[#D6C1C6]/55 bg-[#F7F3ED] p-5 lg:sticky lg:top-24 lg:flex">
          <div className="border-b border-[#D6C1C6]/45 pb-4">
            <p className="font-headline text-xl font-semibold text-[#410C25]">MyWarmWishes</p>
            <p className="mt-0.5 text-xs text-[#514347]">Admin Console</p>
          </div>

          <nav aria-label="Administration sections" className="mt-4 flex flex-col gap-1">
            {tabs.map((t) => {
              const Icon = tabIcons[t];
              const active = tab === t;
              return (
                <button
                  key={t}
                  onClick={() => {
                    setTab(t);
                    setEditor(null);
                  }}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#410C25] text-white shadow-stationery'
                      : 'text-[#514347] hover:bg-[#F3DDE2]/65 hover:text-[#410C25]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{t}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-6 border-t border-[#D6C1C6]/45 pt-4">
            <button
              onClick={onLogout}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#D6C1C6] bg-white px-4 py-2.5 text-sm font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/70"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* Mobile / Tablet Navigation Bar */}
        <div className="space-y-3 lg:hidden">
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#410C25] px-5 py-4 text-white shadow-stationery">
            <div>
              <p className="font-headline text-xl font-semibold">Admin Console</p>
              <p className="text-xs text-[#FFD9E4]/85">Operations, customers & publishing</p>
            </div>
            <button
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>

          <nav aria-label="Administration sections" className="flex gap-2 overflow-x-auto pb-1">
            {tabs.map((t) => {
              const Icon = tabIcons[t];
              const active = tab === t;
              return (
                <button
                  key={t}
                  onClick={() => {
                    setTab(t);
                    setEditor(null);
                  }}
                  className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#410C25] text-white'
                      : 'border border-[#D6C1C6]/70 bg-white text-[#514347] hover:text-[#410C25]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D6C1C6]/45 pb-4">
            <div>
              <h1 className="font-headline text-3xl font-semibold text-[#410C25]">{tab}</h1>
              <p className="mt-0.5 text-sm text-[#514347]">
                {tab === 'Dashboard' && 'Overview of accounts, downloads, and recent administration activity.'}
                {(tab === 'Users / Leads' || tab === 'Customers') &&
                  'Search accounts, inspect wallet history, issue refunds, or export records.'}
                {tab === 'Blog' && 'Draft, publish, and manage journal articles.'}
                {tab === 'Utilities' && 'Manage helpful tool cards and external links shown on the public site.'}
                {tab === 'Pricing' && 'Update per-download greeting pricing in INR.'}
                {tab === 'AI Providers' && 'Configure provider priority ordering and model identifiers.'}
                {tab === 'AdSense' && 'Manage Google AdSense publisher ID and slot preferences.'}
                {tab === 'Settings' && 'Configure customer milestones and supported greeting languages.'}
                {tab === 'Audit Log' && 'Review recorded administrative actions and timestamps.'}
              </p>
            </div>
            {busy && <span className="text-xs font-medium text-[#8A4C59]">Loading…</span>}
          </div>

          {notice && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#8C5A12]/25 bg-[#FBF0DC] px-4 py-3 text-sm text-[#5C3A08]">
              <span>{notice}</span>
              <button
                onClick={() => setNotice('')}
                aria-label="Dismiss notice"
                className="cursor-pointer rounded-full p-1 text-[#5C3A08]/70 hover:bg-[#5C3A08]/10 hover:text-[#5C3A08]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Dashboard */}
          {tab === 'Dashboard' && (
            <section className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Object.entries(data.metrics || {}).map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-2xl border border-[#D6C1C6]/50 bg-white p-6 shadow-stationery"
                  >
                    <p className="text-xs font-medium capitalize text-[#514347]">{k.replaceAll('_', ' ')}</p>
                    <p className="mt-2 tabular-nums font-headline text-4xl font-semibold text-[#410C25]">
                      {String(v)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[#D6C1C6]/50 bg-[#F7F3ED] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[#410C25]">Customer milestone progress</span>
                  <span className="tabular-nums text-[#514347]">
                    {customersCount} of {milestoneTarget} customers ({milestonePct}%)
                  </span>
                </div>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#E6E2DC]">
                  <div
                    className="h-full rounded-full bg-[#410C25] transition-all duration-300"
                    style={{ width: `${milestonePct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[#514347]">
                  {customersCount >= milestoneTarget
                    ? 'Target reached — congratulations!'
                    : 'Tracking customers with completed downloads.'}
                </p>
              </div>

              <div className="rounded-2xl border border-[#D6C1C6]/50 bg-white p-6 shadow-stationery">
                <h2 className="font-headline text-xl font-semibold text-[#410C25]">Recent activity</h2>
                <div className="mt-4 divide-y divide-[#D6C1C6]/35">
                  {(data.recent || []).length ? (
                    (data.recent || []).map((x: any) => (
                      <div key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                        <span className="font-medium text-[#1C1C18]">{x.action}</span>
                        <span className="font-mono-code tabular-nums text-xs text-[#847377]">{x.created_at}</span>
                      </div>
                    ))
                  ) : (
                    <p className="py-4 text-sm text-[#514347]">No recent administrative activity yet.</p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Users / Leads & Customers */}
          {(tab === 'Users / Leads' || tab === 'Customers') && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-80">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#847377]" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, email or phone"
                    className="w-full rounded-full border border-[#D6C1C6] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1C1C18] outline-none transition focus:border-[#410C25] focus:ring-2 focus:ring-[#410C25]/15"
                  />
                </div>
                <button
                  onClick={exportCsv}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D6C1C6] bg-white px-4 py-2.5 text-sm font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/60"
                >
                  <Download className="h-4 w-4" /> Export CSV
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#D6C1C6]/55 bg-white shadow-stationery">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1250px] text-left text-xs">
                    <thead className="bg-[#F7F3ED] text-[#514347]">
                      <tr className="border-b border-[#D6C1C6]/50">
                        <th className="px-4 py-3 font-semibold">ID</th>
                        <th className="px-4 py-3 font-semibold">Name / Email</th>
                        <th className="px-4 py-3 font-semibold">Mobile</th>
                        <th className="px-4 py-3 font-semibold">Registered</th>
                        <th className="px-4 py-3 font-semibold">Last login</th>
                        <th className="px-4 py-3 font-semibold">Location</th>
                        <th className="px-4 py-3 font-semibold text-right">Opening ₹</th>
                        <th className="px-4 py-3 font-semibold text-right">Used ₹</th>
                        <th className="px-4 py-3 font-semibold text-right">Refunded ₹</th>
                        <th className="px-4 py-3 font-semibold text-right">Closing ₹</th>
                        <th className="px-4 py-3 font-semibold text-right">Cards</th>
                        <th className="px-4 py-3 font-semibold text-right">Downloads</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D6C1C6]/35">
                      {(data.records || [])
                        .filter((x: any) =>
                          (x.name + ' ' + x.email + ' ' + (x.mobile || '')).toLowerCase().includes(search.toLowerCase())
                        )
                        .map((x: any) => (
                          <tr key={x.id} className="transition-colors hover:bg-[#FDF9F3]">
                            <td className="px-4 py-3 font-mono-code tabular-nums text-[#514347]">
                              {x.customer_number ? String(x.customer_number).padStart(6, '0') : '—'}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#1C1C18]">{x.name}</p>
                              <p className="text-[#514347]">{x.email}</p>
                            </td>
                            <td className="px-4 py-3 tabular-nums text-[#514347]">{x.mobile || '—'}</td>
                            <td className="px-4 py-3 font-mono-code tabular-nums text-[#847377]">{x.created_at || '—'}</td>
                            <td className="px-4 py-3 font-mono-code tabular-nums text-[#847377]">
                              {x.last_login_at || 'Never'}
                            </td>
                            <td className="px-4 py-3 text-[#514347]">{x.last_login_location || '—'}</td>
                            <td className="px-4 py-3 text-right tabular-nums text-[#514347]">
                              {Number(x.opening_balance || 0).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-[#514347]">
                              {Number(x.used_balance || 0).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-[#514347]">
                              {Number(x.refunded_balance || 0).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#410C25]">
                              {Number(x.closing_balance || 0).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-[#514347]">{x.greeting_count || 0}</td>
                            <td className="px-4 py-3 text-right tabular-nums text-[#514347]">{x.download_count || 0}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => openActivity(x.id)}
                                  className="cursor-pointer rounded-full border border-[#D6C1C6] bg-white px-3 py-1 font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/70"
                                >
                                  Activity
                                </button>
                                <button
                                  onClick={() => {
                                    setActivity({ customer: x, activity: [], ledger: [], wishes: [], purchases: [] });
                                    setRefund({
                                      amount_inr: '',
                                      effective_date: new Date().toISOString().slice(0, 10),
                                      reason: ''
                                    });
                                  }}
                                  className="cursor-pointer rounded-full border border-[#D6C1C6] bg-[#FDF9F3] px-3 py-1 font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/70"
                                >
                                  Refund
                                </button>
                                <button
                                  onClick={() =>
                                    confirm(
                                      'Permanently delete this account and its linked wishes, purchases and wallet ledger?'
                                    ) && act('delete_customer', { id: x.id })
                                  }
                                  className="cursor-pointer rounded-full border border-[#BA1A1A]/25 px-3 py-1 font-medium text-[#93000A] transition-colors hover:bg-[#FFDAD6]"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <p className="text-xs text-[#847377]">
                Opening, used, refunded and closing balances are calculated for the current calendar year through today (India time). Login location is approximate and supplied by the network provider.
              </p>
            </section>
          )}

          {/* Pricing */}
          {tab === 'Pricing' && (
            <section className="rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-stationery">
              <h2 className="font-headline text-xl font-semibold text-[#410C25]">Greeting pricing (INR)</h2>
              <div className="mt-4 divide-y divide-[#D6C1C6]/35">
                {pricing.map((p: any) => (
                  <div key={p.service_type} className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <span className="text-sm font-medium capitalize text-[#1C1C18]">
                      {p.service_type.replaceAll('_', ' ')}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="number"
                        min="0"
                        max="10000"
                        step="0.5"
                        value={p.price_inr}
                        onChange={(e) =>
                          setPricing((old) =>
                            old.map((x) => (x.service_type === p.service_type ? { ...x, price_inr: e.target.value } : x))
                          )
                        }
                        className="w-32 rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-3.5 py-2 tabular-nums text-sm text-[#1C1C18] outline-none focus:border-[#410C25]"
                      />
                      <button
                        onClick={() => savePrice(p.service_type, Number(p.price_inr))}
                        className="cursor-pointer rounded-full bg-[#410C25] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#5C223B]"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* AI Providers */}
          {tab === 'AI Providers' && (
            <section className="space-y-6">
              <div className="rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-stationery">
                <p className="text-sm text-[#514347]">
                  Add or remove provider records and configure model IDs and priority. A new provider also needs server-side credentials and a compatible integration before it can process greetings. Do not enter API secrets here.
                </p>
                <div className="mt-5 divide-y divide-[#D6C1C6]/35">
                  {providers.map((p: any) => (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                      <div className="min-w-[260px] space-y-2">
                        <div>
                          <p className="font-semibold text-[#1C1C18]">{p.provider_name}</p>
                          <p className="font-mono-code text-xs text-[#847377]">
                            {p.provider_key} · {p.role_description}
                          </p>
                        </div>
                        <label className="block text-xs font-medium text-[#514347]">
                          Model ID
                          <input
                            value={p.model_id || ''}
                            onChange={(e) =>
                              setProviders((old) =>
                                old.map((x) => (x.id === p.id ? { ...x, model_id: e.target.value } : x))
                              )
                            }
                            className="mt-1 w-64 max-w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-3 py-2 font-mono-code text-xs text-[#1C1C18] outline-none focus:border-[#410C25]"
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="text-xs font-medium text-[#514347]">
                          Priority
                          <input
                            type="number"
                            min="1"
                            max="1000"
                            value={p.priority_rank}
                            onChange={(e) =>
                              setProviders((old) =>
                                old.map((x) =>
                                  x.id === p.id ? { ...x, priority_rank: Number(e.target.value) } : x
                                )
                              )
                            }
                            className="mt-1 block w-20 rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-3 py-2 tabular-nums text-sm outline-none focus:border-[#410C25]"
                          />
                        </label>
                        <label className="flex items-center gap-2 text-sm text-[#1C1C18]">
                          <input
                            type="checkbox"
                            checked={!!p.is_enabled}
                            onChange={(e) =>
                              setProviders((old) =>
                                old.map((x) => (x.id === p.id ? { ...x, is_enabled: e.target.checked ? 1 : 0 } : x))
                              )
                            }
                            className="accent-[#410C25]"
                          />
                          Enabled
                        </label>
                        <button
                          onClick={() => saveProvider(p)}
                          className="cursor-pointer rounded-full bg-[#410C25] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#5C223B]"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => deleteProvider(p)}
                          className="cursor-pointer rounded-full border border-[#BA1A1A]/25 px-4 py-2 text-xs font-medium text-[#93000A] transition-colors hover:bg-[#FFDAD6]"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border border-[#D6C1C6]/55 bg-[#F7F3ED] p-6">
                <h2 className="font-headline text-xl font-semibold text-[#410C25]">Add provider</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-medium text-[#514347]">
                    Provider key
                    <input
                      value={providerEditor.provider_key}
                      onChange={(e) => setProviderEditor({ ...providerEditor, provider_key: e.target.value })}
                      placeholder="e.g. openai"
                      className={inputCls}
                    />
                  </label>
                  <label className="text-xs font-medium text-[#514347]">
                    Provider name
                    <input
                      value={providerEditor.provider_name}
                      onChange={(e) => setProviderEditor({ ...providerEditor, provider_name: e.target.value })}
                      placeholder="e.g. OpenAI"
                      className={inputCls}
                    />
                  </label>
                  <label className="text-xs font-medium text-[#514347]">
                    Role / purpose
                    <input
                      value={providerEditor.role_description}
                      onChange={(e) => setProviderEditor({ ...providerEditor, role_description: e.target.value })}
                      placeholder="e.g. Greeting image generation"
                      className={inputCls}
                    />
                  </label>
                  <label className="text-xs font-medium text-[#514347]">
                    Model ID
                    <input
                      value={providerEditor.model_id}
                      onChange={(e) => setProviderEditor({ ...providerEditor, model_id: e.target.value })}
                      placeholder="Model identifier"
                      className={inputCls}
                    />
                  </label>
                  <label className="text-xs font-medium text-[#514347] sm:col-span-2">
                    API base URL (optional)
                    <input
                      value={providerEditor.api_base_url}
                      onChange={(e) => setProviderEditor({ ...providerEditor, api_base_url: e.target.value })}
                      placeholder="https://..."
                      className={inputCls}
                    />
                  </label>
                </div>
                <button
                  onClick={addProvider}
                  disabled={busy}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#410C25] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#5C223B]"
                >
                  <Plus className="h-4 w-4" /> Add provider
                </button>
              </div>
            </section>
          )}

          {/* Blog */}
          {tab === 'Blog' && (
            <section className="space-y-6">
              <div className="rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-stationery">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6C1C6]/35 pb-4">
                  <h2 className="font-headline text-xl font-semibold text-[#410C25]">Articles</h2>
                  <button
                    onClick={() =>
                      setEditor({
                        title: '',
                        slug: '',
                        excerpt: '',
                        content: '',
                        cover_image_url: '',
                        category: '',
                        seo_title: '',
                        seo_description: '',
                        status: 'draft'
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#410C25] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#5C223B]"
                  >
                    <Plus className="h-4 w-4" /> New article
                  </button>
                </div>

                <div className="divide-y divide-[#D6C1C6]/35">
                  {(data.posts || []).map((p: any) => (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div>
                        <p className="font-semibold text-[#1C1C18]">{p.title}</p>
                        <p className="mt-0.5 text-xs text-[#514347]">
                          <span className="font-mono-code">/{p.slug}</span> ·{' '}
                          <span className={p.status === 'published' ? 'font-medium text-[#2E6B40]' : 'text-[#8C5A12]'}>
                            {p.status}
                          </span>
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditor(p)}
                          className="cursor-pointer rounded-full border border-[#D6C1C6] bg-white px-4 py-1.5 text-xs font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/60"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() =>
                            act('toggle_blog_post', {
                              id: p.id,
                              status: p.status === 'published' ? 'draft' : 'published'
                            })
                          }
                          className="cursor-pointer rounded-full border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-1.5 text-xs font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/60"
                        >
                          {p.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          onClick={() => confirm('Delete this post?') && act('delete_blog_post', { id: p.id })}
                          className="cursor-pointer rounded-full border border-[#BA1A1A]/25 px-4 py-1.5 text-xs font-medium text-[#93000A] transition-colors hover:bg-[#FFDAD6]"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {editor && (
                <div className="space-y-4 rounded-2xl border border-[#D6C1C6]/60 bg-[#F7F3ED] p-6">
                  <h3 className="font-headline text-2xl font-semibold text-[#410C25]">
                    {editor.id ? 'Edit article' : 'New article'}
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {field('Title', 'title')}
                    {field('URL slug', 'slug')}
                  </div>
                  {field('Excerpt', 'excerpt')}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {field('Cover image URL', 'cover_image_url')}
                    <label className="block text-xs font-medium text-[#514347]">
                      Upload cover image
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => uploadBlogImage(e.target.files?.[0])}
                        className="mt-1.5 block w-full rounded-xl border border-[#D6C1C6] bg-white px-3 py-2 text-xs text-[#514347] file:mr-3 file:rounded-full file:border-0 file:bg-[#410C25] file:px-3.5 file:py-1.5 file:text-xs file:font-medium file:text-white"
                      />
                    </label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {field('Category', 'category')}
                    {field('SEO title', 'seo_title')}
                    {field('SEO description', 'seo_description')}
                  </div>
                  {area('Article content (HTML or plain text)', 'content')}
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <button
                      onClick={savePost}
                      disabled={busy}
                      className="cursor-pointer rounded-full bg-[#410C25] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#5C223B]"
                    >
                      Save draft
                    </button>
                    <button
                      onClick={() => act('save_blog_post', { post: { ...editor, status: 'published' } })}
                      className="cursor-pointer rounded-full bg-[#2E6B40] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#184626]"
                    >
                      Save & publish
                    </button>
                    <button
                      onClick={() => setEditor(null)}
                      className="cursor-pointer rounded-full border border-[#D6C1C6] bg-white px-5 py-2.5 text-sm font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/60"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Utilities */}
          {tab === 'Utilities' && (
            <section className="space-y-6">
              <div className="rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-stationery">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6C1C6]/35 pb-4">
                  <p className="text-sm text-[#514347]">
                    Add a calculator link, useful tool, or external resource to the public website.
                  </p>
                  <button
                    onClick={() =>
                      setEditor({
                        title: '',
                        slug: '',
                        description: '',
                        utility_type: 'link',
                        target_url: '',
                        sort_order: (data.utilities || []).length + 1,
                        is_published: 0
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#410C25] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#5C223B]"
                  >
                    <Plus className="h-4 w-4" /> Add utility
                  </button>
                </div>
                <div className="divide-y divide-[#D6C1C6]/35">
                  {(data.utilities || []).map((u: any) => (
                    <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div>
                        <p className="font-semibold text-[#1C1C18]">{u.title}</p>
                        <p className="mt-0.5 text-xs text-[#514347]">
                          <span className="font-mono-code">/{u.slug}</span> ·{' '}
                          <span className={u.is_published ? 'font-medium text-[#2E6B40]' : 'text-[#847377]'}>
                            {u.is_published ? 'Published' : 'Hidden'}
                          </span>
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditor(u)}
                          className="cursor-pointer rounded-full border border-[#D6C1C6] bg-white px-4 py-1.5 text-xs font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/60"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => act('toggle_utility', { id: u.id, is_published: u.is_published ? 0 : 1 })}
                          className="cursor-pointer rounded-full border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-1.5 text-xs font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/60"
                        >
                          {u.is_published ? 'Hide' : 'Publish'}
                        </button>
                        <button
                          onClick={() => confirm('Delete this utility?') && act('delete_utility', { id: u.id })}
                          className="cursor-pointer rounded-full border border-[#BA1A1A]/25 px-4 py-1.5 text-xs font-medium text-[#93000A] transition-colors hover:bg-[#FFDAD6]"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {editor && (
                <div className="space-y-4 rounded-2xl border border-[#D6C1C6]/60 bg-[#F7F3ED] p-6">
                  <h3 className="font-headline text-2xl font-semibold text-[#410C25]">
                    {editor.id ? 'Edit utility' : 'Add a new utility'}
                  </h3>
                  <p className="text-sm text-[#514347]">
                    Add a card linking visitors to an external tool or resource. Publishing makes it visible immediately.
                  </p>
                  <label className="block text-xs font-medium text-[#514347]">
                    1. Utility name
                    <input
                      value={editor.title || ''}
                      onChange={(e) =>
                        setEditor({
                          ...editor,
                          title: e.target.value,
                          slug: editor.id
                            ? editor.slug
                            : e.target.value
                                .toLowerCase()
                                .trim()
                                .replace(/[^a-z0-9]+/g, '-')
                                .replace(/^-|-$/g, '')
                        })
                      }
                      placeholder="Example: Gold Jewellery Calculator"
                      className={inputCls}
                    />
                  </label>
                  <label className="block text-xs font-medium text-[#514347]">
                    2. Website address (slug)
                    <input
                      value={editor.slug || ''}
                      onChange={(e) => setEditor({ ...editor, slug: e.target.value })}
                      placeholder="gold-jewellery-calculator"
                      className={inputCls}
                    />
                    <span className="mt-1 block text-xs font-normal text-[#847377]">
                      Lowercase letters and hyphens only; do not include /.
                    </span>
                  </label>
                  <label className="block text-xs font-medium text-[#514347]">
                    3. Short description
                    <textarea
                      rows={2}
                      value={editor.description || ''}
                      onChange={(e) => setEditor({ ...editor, description: e.target.value })}
                      placeholder="Explain what visitors can do with this utility."
                      className={inputCls}
                    />
                  </label>
                  <div className="rounded-xl bg-[#F3DDE2]/70 px-4 py-3 text-xs text-[#51222C]">
                    This form adds a card on MyWarmWishes linking to an external website; building an in-house tool requires a separate code change.
                  </div>
                  <label className="block text-xs font-medium text-[#514347]">
                    4. Destination web address (URL)
                    <input
                      type="url"
                      value={editor.target_url || ''}
                      onChange={(e) => setEditor({ ...editor, target_url: e.target.value })}
                      placeholder="https://example.com/tool"
                      className={inputCls}
                    />
                  </label>
                  <label className="block text-xs font-medium text-[#514347]">
                    5. Display order
                    <input
                      type="number"
                      value={editor.sort_order ?? 0}
                      onChange={(e) => setEditor({ ...editor, sort_order: Number(e.target.value) })}
                      className={inputCls}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <button
                      onClick={() => saveUtility(false)}
                      disabled={busy}
                      className="cursor-pointer rounded-full border border-[#D6C1C6] bg-white px-5 py-2.5 text-sm font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/60"
                    >
                      Save as hidden
                    </button>
                    <button
                      onClick={() => saveUtility(true)}
                      disabled={busy}
                      className="cursor-pointer rounded-full bg-[#410C25] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#5C223B]"
                    >
                      Save & publish
                    </button>
                    <button
                      onClick={() => setEditor(null)}
                      className="cursor-pointer rounded-full border border-[#D6C1C6] bg-white px-5 py-2.5 text-sm font-medium text-[#514347] transition-colors hover:bg-[#F3DDE2]/40"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* AdSense */}
          {tab === 'AdSense' && (
            <section className="space-y-5 rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-stationery">
              <p className="text-sm text-[#514347]">
                Enter your publisher ID (for example, ca-pub-…). Ad code loads only when enabled and approved by Google.
              </p>
              <div className="divide-y divide-[#D6C1C6]/35">
                {[
                  'adsense_publisher_id',
                  'adsense_enabled',
                  'adsense_auto_ads',
                  'adsense_desktop_enabled',
                  'adsense_mobile_enabled',
                  'adsense_header_slot',
                  'adsense_content_slot',
                  'adsense_footer_slot'
                ].map((k) => (
                  <label key={k} className="flex flex-wrap items-center justify-between gap-4 py-3 text-sm">
                    <span className="capitalize text-[#1C1C18]">{k.replaceAll('_', ' ')}</span>
                    {k.includes('enabled') || k === 'adsense_auto_ads' ? (
                      <input
                        type="checkbox"
                        checked={data.settings?.[k] === '1'}
                        onChange={(e) =>
                          setData({ ...data, settings: { ...data.settings, [k]: e.target.checked ? '1' : '0' } })
                        }
                        className="h-4 w-4 accent-[#410C25]"
                      />
                    ) : (
                      <input
                        value={data.settings?.[k] || ''}
                        onChange={(e) => setData({ ...data, settings: { ...data.settings, [k]: e.target.value } })}
                        className="w-64 max-w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-3.5 py-2 font-mono-code text-xs text-[#1C1C18] outline-none focus:border-[#410C25]"
                      />
                    )}
                  </label>
                ))}
              </div>
              <button
                onClick={() => act('save_settings', { settings: data.settings || {} })}
                className="cursor-pointer rounded-full bg-[#410C25] px-6 py-2.5 text-sm font-medium text-white shadow-stationery transition-colors hover:bg-[#5C223B]"
              >
                Save AdSense settings
              </button>
            </section>
          )}

          {/* Settings */}
          {tab === 'Settings' && (
            <section className="space-y-6 rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-stationery">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-xs font-medium text-[#514347]">
                  Customer milestone target
                  <input
                    value={data.settings?.admin_customer_alert_target || ''}
                    onChange={(e) =>
                      setData({ ...data, settings: { ...data.settings, admin_customer_alert_target: e.target.value } })
                    }
                    className={inputCls}
                  />
                </label>
                <label className="block text-xs font-medium text-[#514347]">
                  Active greeting image model ID
                  <input
                    value={data.settings?.greeting_image_model || ''}
                    onChange={(e) =>
                      setData({ ...data, settings: { ...data.settings, greeting_image_model: e.target.value } })
                    }
                    className={inputCls}
                  />
                </label>
              </div>

              <div className="border-t border-[#D6C1C6]/35 pt-5">
                <h2 className="font-headline text-xl font-semibold text-[#410C25]">Available greeting languages</h2>
                <p className="mt-1 text-xs text-[#514347]">
                  English, Hindi and Gujarati are enabled by default. Toggle additional languages below.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                  {[
                    'English',
                    'Hindi',
                    'Gujarati',
                    'Marathi',
                    'Bengali',
                    'Tamil',
                    'Telugu',
                    'Kannada',
                    'Malayalam',
                    'Punjabi',
                    'Urdu',
                    'Arabic',
                    'French',
                    'Spanish',
                    'German',
                    'Italian',
                    'Portuguese',
                    'Japanese',
                    'Chinese',
                    'Korean',
                    'Nepali',
                    'Sanskrit'
                  ].map((lang: string) => {
                    const checked = String(data.settings?.greeting_languages || 'English,Hindi,Gujarati')
                      .split(',')
                      .map((x: string) => x.trim())
                      .includes(lang);
                    return (
                      <label
                        key={lang}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors ${
                          checked
                            ? 'border-[#410C25]/40 bg-[#F3DDE2]/55 text-[#410C25]'
                            : 'border-[#D6C1C6]/50 bg-[#FDF9F3] text-[#514347]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const current = String(data.settings?.greeting_languages || 'English,Hindi,Gujarati')
                              .split(',')
                              .map((x: string) => x.trim())
                              .filter(Boolean);
                            const updated = e.target.checked
                              ? [...current, lang]
                              : current.filter((x: string) => x !== lang);
                            setData({
                              ...data,
                              settings: { ...data.settings, greeting_languages: updated.join(',') }
                            });
                          }}
                          className="accent-[#410C25]"
                        />
                        <span>{lang}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={() => act('save_settings', { settings: data.settings || {} })}
                className="cursor-pointer rounded-full bg-[#410C25] px-6 py-2.5 text-sm font-medium text-white shadow-stationery transition-colors hover:bg-[#5C223B]"
              >
                Save website settings
              </button>
            </section>
          )}

          {/* Audit Log */}
          {tab === 'Audit Log' && (
            <section className="rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-stationery">
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#D6C1C6]/35 pb-4">
                <h2 className="font-headline text-xl font-semibold text-[#410C25]">Recorded actions</h2>
                <button
                  onClick={() => confirm('Permanently clear the entire audit log?') && act('clear_audit_log')}
                  className="cursor-pointer rounded-full border border-[#BA1A1A]/25 px-4 py-1.5 text-xs font-medium text-[#93000A] transition-colors hover:bg-[#FFDAD6]"
                >
                  Clear all entries
                </button>
              </div>
              <div className="divide-y divide-[#D6C1C6]/35">
                {(data.logs || []).length ? (
                  (data.logs || []).map((l: any) => (
                    <div key={l.id} className="flex items-start justify-between gap-4 py-3.5 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-[#1C1C18]">
                          {l.action}{' '}
                          <span className="font-mono-code text-xs font-normal text-[#8A4C59]">
                            {l.target_type || ''} {l.target_id || ''}
                          </span>
                        </p>
                        <p className="mt-0.5 break-all font-mono-code text-xs text-[#847377]">
                          {l.created_at} {l.details_json ? `· ${l.details_json}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => confirm('Delete this audit entry?') && act('delete_audit_entry', { id: l.id })}
                        className="shrink-0 cursor-pointer text-xs font-medium text-[#93000A] hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="py-6 text-sm text-[#514347]">No audit log entries recorded.</p>
                )}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Customer Activity & Refund Modal */}
      {activity && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#1C1C18]/50 p-4 backdrop-blur-xs">
          <div className="stationery-enter mx-auto my-8 max-w-4xl space-y-6 rounded-3xl border border-[#D6C1C6]/60 bg-white p-6 shadow-stationery sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#D6C1C6]/45 pb-4">
              <div>
                <h2 className="font-headline text-2xl font-semibold text-[#410C25]">Customer activity & wallet</h2>
                <p className="mt-0.5 text-sm text-[#514347]">
                  {activity.customer?.name} ·{' '}
                  <span className="font-mono-code tabular-nums">
                    ID {String(activity.customer?.customer_number || '').padStart(6, '0')}
                  </span>{' '}
                  · {activity.customer?.email}
                </p>
              </div>
              <button
                onClick={() => setActivity(null)}
                className="cursor-pointer rounded-full border border-[#D6C1C6] px-4 py-1.5 text-xs font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/60"
              >
                Close
              </button>
            </div>

            <section className="space-y-4 rounded-2xl border border-[#D6C1C6]/50 bg-[#F7F3ED] p-5">
              <h3 className="font-headline text-lg font-semibold text-[#410C25]">Issue wallet refund</h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-medium text-[#514347]">
                  Amount (₹)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={refund.amount_inr}
                    onChange={(e) => setRefund({ ...refund, amount_inr: e.target.value })}
                    className={inputCls}
                  />
                </label>
                <label className="text-xs font-medium text-[#514347]">
                  Refund date
                  <input
                    type="date"
                    value={refund.effective_date}
                    onChange={(e) => setRefund({ ...refund, effective_date: e.target.value })}
                    className={inputCls}
                  />
                </label>
                <label className="text-xs font-medium text-[#514347]">
                  Reason / reference
                  <input
                    value={refund.reason}
                    onChange={(e) => setRefund({ ...refund, reason: e.target.value })}
                    className={inputCls}
                  />
                </label>
              </div>
              <button
                onClick={() => {
                  if (!activity.customer?.id) {
                    setNotice('Open Activity for the user before issuing a refund.');
                    return;
                  }
                  if (!refund.amount_inr || !refund.reason.trim()) {
                    setNotice('Enter a refund amount and reason.');
                    return;
                  }
                  act('refund_wallet', {
                    customer_id: activity.customer.id,
                    amount_inr: Number(refund.amount_inr),
                    effective_date: refund.effective_date,
                    reason: refund.reason
                  });
                  setActivity(null);
                }}
                className="cursor-pointer rounded-full bg-[#410C25] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#5C223B]"
              >
                Credit refund to wallet
              </button>
              <p className="text-xs text-[#514347]">
                Refunds create a separate wallet ledger entry. The selected date is used for yearly accounting and logged in the audit trail.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-headline text-lg font-semibold text-[#410C25]">Activity history</h3>
              <div className="divide-y divide-[#D6C1C6]/35">
                {(activity.activity || []).map((a: any) => (
                  <div key={a.id} className="py-2.5 text-sm">
                    <span className="font-medium text-[#1C1C18]">{a.activity_type}</span> ·{' '}
                    <span className="font-mono-code tabular-nums text-xs text-[#847377]">{a.occurred_at}</span>
                    {a.details && <p className="text-xs text-[#514347]">{a.details}</p>}
                  </div>
                ))}
                {!(activity.activity || []).length && (
                  <p className="py-2 text-sm text-[#514347]">No activity records yet.</p>
                )}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="font-headline text-lg font-semibold text-[#410C25]">Wallet ledger</h3>
              <div className="divide-y divide-[#D6C1C6]/35">
                {(activity.ledger || []).map((l: any) => (
                  <div key={l.id} className="flex items-start justify-between gap-4 py-2.5 text-sm">
                    <div>
                      <span className="font-medium text-[#1C1C18]">{l.type}</span>
                      {l.notes && <span className="text-[#514347]"> · {l.notes}</span>}
                      <span className="block font-mono-code tabular-nums text-xs text-[#847377]">
                        Effective: {l.effective_at} · Recorded: {l.created_at}
                      </span>
                    </div>
                    <span className="tabular-nums font-semibold text-[#410C25]">
                      ₹{Number(l.amount_inr).toFixed(2)}
                    </span>
                  </div>
                ))}
                {!(activity.ledger || []).length && (
                  <p className="py-2 text-sm text-[#514347]">No wallet entries yet.</p>
                )}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="font-headline text-lg font-semibold text-[#410C25]">Greetings & purchases</h3>
              <div className="divide-y divide-[#D6C1C6]/35 text-sm">
                {(activity.wishes || []).map((w: any) => (
                  <div key={w.id} className="py-2 text-[#1C1C18]">
                    {w.occasion} · {w.recipient_name} · {w.language} ·{' '}
                    <span className="font-mono-code tabular-nums text-xs text-[#847377]">{w.created_at}</span>
                  </div>
                ))}
                {(activity.purchases || []).map((p: any) => (
                  <div key={p.id} className="py-2 text-[#1C1C18]">
                    Purchase <span className="font-mono-code text-xs">{p.design_id}</span> ·{' '}
                    <span className="tabular-nums font-medium">₹{Number(p.price_inr).toFixed(2)}</span> · Downloads:{' '}
                    <span className="tabular-nums">{p.successful_download_count}</span> ·{' '}
                    <span className="font-mono-code tabular-nums text-xs text-[#847377]">{p.created_at}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
