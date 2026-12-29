import React, { useEffect, useState } from 'react';

type Props = { token: string; onLogout: () => void };

const tabs = ['Dashboard','Users / Leads','Customers','Blog','Utilities','Pricing','AI Providers','AdSense','Settings','Audit Log'] as const;
type Tab = typeof tabs[number];

export function AdminPortal({ token, onLogout }: Props) {
  const [tab,setTab] = useState<Tab>('Dashboard');
  const [data,setData] = useState<any>({});
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const [editor,setEditor] = useState<any>(null);
  const [search,setSearch] = useState('');
  const [pricing,setPricing] = useState<any[]>([]);
  const [providers,setProviders] = useState<any[]>([]);

  const load = async (view = tab) => {
    setBusy(true);
    try {
      if (view === 'Pricing') {
        const r=await fetch('/api/admin/pricing',{headers:{Authorization:'Bearer '+token}});
        const d=await r.json(); if(!r.ok) throw new Error(d.error||'Unable to load pricing');
        setPricing(d.pricing||[]); return;
      }
      if (view === 'AI Providers') {
        const r=await fetch('/api/admin/providers',{headers:{Authorization:'Bearer '+token}});
        const d=await r.json(); if(!r.ok) throw new Error(d.error||'Unable to load providers');
        setProviders(d.providers||[]); return;
      }
      const r = await fetch('/api/admin/portal?view='+encodeURIComponent(view.toLowerCase().replaceAll(' ','_').replace('/','')), {headers:{Authorization:'Bearer '+token}});
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Unable to load admin data');
      setData(d);
    } catch(e:any) { setNotice(e.message || 'Could not load data'); }
    finally { setBusy(false); }
  };
  useEffect(()=>{ load(tab); },[tab]);
  useEffect(()=>{
    Promise.all([
      fetch('/api/admin/pricing',{headers:{Authorization:'Bearer '+token}}).then(r=>r.json()),
      fetch('/api/admin/providers',{headers:{Authorization:'Bearer '+token}}).then(r=>r.json())
    ]).then(([p,a])=>{if(p.pricing)setPricing(p.pricing);if(a.providers)setProviders(a.providers);}).catch(()=>{});
  },[token]);
  const savePrice=async (service_type:string,price_inr:number)=>{
    const r=await fetch('/api/admin/pricing',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({service_type,price_inr})});
    const d=await r.json();setNotice(d.success?'Price updated.':(d.error||'Unable to save price.'));
  };
  const saveProvider=async (p:any)=>{
    const r=await fetch('/api/admin/providers',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id:p.id,priority_rank:Number(p.priority_rank),is_enabled:Number(p.is_enabled)})});
    const d=await r.json();setNotice(d.success?'AI provider settings updated.':(d.error||'Unable to update provider.'));
  };
  const exportCsv=()=>{
    const rows=data.records||[]; if(!rows.length)return;
    const keys=Object.keys(rows[0]); const esc=(v:any)=>'"'+String(v??'').replace(/"/g,'""')+'"';
    const csv=[keys.map(esc).join(','),...rows.map((row:any)=>keys.map(k=>esc(row[k])).join(','))].join('\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));
    const a=document.createElement('a');a.href=url;a.download=tab.toLowerCase().replaceAll(' ','-')+'.csv';a.click();URL.revokeObjectURL(url);
  };

  const act = async (action:string, payload:any = {}) => {
    setBusy(true); setNotice('');
    try {
      const r = await fetch('/api/admin/portal',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action,...payload})});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error || 'Action failed');
      setNotice(d.message || 'Saved successfully.');
      setEditor(null);
      await load(tab);
    } catch(e:any) { setNotice(e.message || 'Action failed'); }
    finally { setBusy(false); }
  };

  const field=(label:string,key:string,type='text') => <label className="block text-sm font-semibold text-slate-700">{label}<input type={type} value={editor?.[key] ?? ''} onChange={e=>setEditor({...editor,[key]:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 font-normal" /></label>;
  const area=(label:string,key:string) => <label className="block text-sm font-semibold text-slate-700">{label}<textarea rows={7} value={editor?.[key] ?? ''} onChange={e=>setEditor({...editor,[key]:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 font-normal" /></label>;
  const savePost=()=>act('save_blog_post',{post:editor});
  const saveUtility=()=>act('save_utility',{utility:editor});

  return <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
    <header className="rounded-3xl bg-slate-900 p-6 text-white flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-xs uppercase tracking-widest text-rose-200">MyWarmWishes</p><h1 className="text-2xl font-extrabold">Administration</h1><p className="text-sm text-slate-300">Users, customers, publishing and site controls</p></div>
      <button onClick={onLogout} className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold">Logout</button>
    </header>
    <nav className="flex flex-wrap gap-2">{tabs.map(t=><button key={t} onClick={()=>{setTab(t);setEditor(null);}} className={'rounded-xl px-4 py-2 text-sm font-bold '+(tab===t?'bg-rose-600 text-white':'bg-white border text-slate-700')}>{t}</button>)}</nav>
    {notice && <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">{notice}</div>}
    {busy && <p className="text-sm text-slate-500">Loading…</p>}
    {tab==='Dashboard' && <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Object.entries(data.metrics||{}).map(([k,v])=><div key={k} className="rounded-2xl border bg-white p-5"><p className="text-xs uppercase text-slate-500">{k.replaceAll('_',' ')}</p><p className="mt-2 text-3xl font-extrabold text-slate-900">{String(v)}</p></div>)}
      <div className="sm:col-span-2 lg:col-span-4 rounded-2xl border bg-white p-5"><b>Customer milestone:</b> {Number(data.metrics?.customers||0)} of {Number(data.metrics?.customer_milestone_target||100)} successful-download customers. {Number(data.metrics?.customers||0)>=Number(data.metrics?.customer_milestone_target||100)?'Milestone reached.':'Progress is being tracked.'}</div>
      <div className="sm:col-span-2 lg:col-span-4 rounded-2xl border bg-white p-5"><h2 className="font-bold">Recent activity</h2><div className="mt-3 divide-y">{(data.recent||[]).map((x:any)=><p key={x.id} className="py-2 text-sm">{x.action} · {x.created_at}</p>)}</div></div>
    </section>}
    {(tab==='Users / Leads'||tab==='Customers') && <section className="rounded-2xl border bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">{tab}</h2><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, email or phone" className="rounded-xl border p-2 text-sm"/></div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="p-2">ID</th><th className="p-2">Name / Email</th><th className="p-2">Mobile</th><th className="p-2">Wallet ₹</th><th className="p-2">Greetings</th><th className="p-2">Downloads</th><th className="p-2">Joined</th><th className="p-2">Action</th></tr></thead><tbody>{(data.records||[]).filter((x:any)=>(x.name+' '+x.email+' '+(x.mobile||'')).toLowerCase().includes(search.toLowerCase())).map((x:any)=><tr key={x.id} className="border-b"><td className="p-2">{x.customer_number ? String(x.customer_number).padStart(7,'0') : '—'}</td><td className="p-2"><b>{x.name}</b><br/><span className="text-xs text-slate-500">{x.email}</span></td><td className="p-2">{x.mobile||'—'}</td><td className="p-2">{Number(x.wallet_balance||0).toFixed(2)}</td><td className="p-2">{x.greeting_count||0}</td><td className="p-2">{x.download_count||0}</td><td className="p-2">{x.created_at}</td><td className="p-2"><button onClick={()=>confirm('Permanently delete this account and its linked wishes, purchases and wallet ledger?')&&act('delete_customer',{id:x.id})} className="rounded-lg border border-rose-200 px-2 py-1 text-xs font-bold text-rose-700">Delete</button></td></tr>)}</tbody></table></div>
      <p className="text-xs text-slate-500">Leads have generated greetings but have no confirmed successful download. Customers have at least one confirmed successful download.</p>
    </section>}
    {(tab==='Users / Leads'||tab==='Customers') && <div className="flex justify-end"><button onClick={exportCsv} className="rounded-lg border bg-white px-4 py-2 text-sm font-bold">Export CSV</button></div>}
    {tab==='Pricing' && <section className="rounded-2xl border bg-white p-5 space-y-4"><h2 className="text-xl font-bold">Greeting pricing</h2>{pricing.map((p:any)=><div key={p.service_type} className="flex flex-wrap items-center justify-between gap-3 border-b py-3"><span className="font-semibold">{p.service_type.replaceAll('_',' ')}</span><div className="flex gap-2"><input type="number" min="0" max="10000" step="0.5" value={p.price_inr} onChange={e=>setPricing(old=>old.map(x=>x.service_type===p.service_type?{...x,price_inr:e.target.value}:x))} className="w-32 rounded-lg border p-2"/><button onClick={()=>savePrice(p.service_type,Number(p.price_inr))} className="rounded-lg bg-rose-600 px-4 py-2 text-white text-sm font-bold">Save</button></div></div>)}</section>}
    {tab==='AI Providers' && <section className="rounded-2xl border bg-white p-5 space-y-4"><h2 className="text-xl font-bold">AI provider priority</h2>{providers.map((p:any)=><div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3"><div><b>{p.provider_name}</b><p className="text-xs text-slate-500">{p.model_id}</p></div><div className="flex items-center gap-2"><select value={p.priority_rank} onChange={e=>setProviders(old=>old.map(x=>x.id===p.id?{...x,priority_rank:Number(e.target.value)}:x))} className="rounded-lg border p-2"><option value="1">Rank 1</option><option value="2">Rank 2</option><option value="3">Rank 3</option><option value="4">Rank 4</option></select><label className="text-sm"><input type="checkbox" checked={!!p.is_enabled} onChange={e=>setProviders(old=>old.map(x=>x.id===p.id?{...x,is_enabled:e.target.checked?1:0}:x))}/> Enabled</label><button onClick={()=>saveProvider(p)} className="rounded-lg bg-rose-600 px-3 py-2 text-white text-sm font-bold">Save</button></div></div>)}</section>}
    {tab==='Blog' && <section className="rounded-2xl border bg-white p-5 space-y-4">
      <div className="flex justify-between gap-3"><h2 className="text-xl font-bold">Blog posts</h2><button onClick={()=>setEditor({title:'',slug:'',excerpt:'',content:'',cover_image_url:'',category:'',seo_title:'',seo_description:'',status:'draft'})} className="rounded-xl bg-rose-600 px-4 py-2 text-white text-sm font-bold">New post</button></div>
      {(data.posts||[]).map((p:any)=><div key={p.id} className="flex flex-wrap items-center justify-between border-b py-3 gap-3"><div><b>{p.title}</b><p className="text-xs text-slate-500">/{p.slug} · {p.status}</p></div><div className="flex gap-2"><button onClick={()=>setEditor(p)} className="rounded-lg border px-3 py-1">Edit</button><button onClick={()=>act('toggle_blog_post',{id:p.id,status:p.status==='published'?'draft':'published'})} className="rounded-lg border px-3 py-1">{p.status==='published'?'Unpublish':'Publish'}</button><button onClick={()=>confirm('Delete this post?')&&act('delete_blog_post',{id:p.id})} className="rounded-lg border border-rose-200 text-rose-700 px-3 py-1">Delete</button></div></div>)}
      {editor && <div className="rounded-2xl border bg-slate-50 p-4 space-y-3"><h3 className="font-bold">Edit blog post</h3>{field('Title','title')}{field('URL slug','slug')}{field('Excerpt','excerpt')}{field('Cover image URL','cover_image_url')}{field('Category','category')}{field('SEO title','seo_title')}{field('SEO description','seo_description')}{area('Article content (HTML or plain text)','content')}<div className="flex gap-2"><button onClick={savePost} disabled={busy} className="rounded-xl bg-rose-600 px-4 py-2 text-white font-bold">Save draft</button><button onClick={()=>act('save_blog_post',{post:{...editor,status:'published'}})} className="rounded-xl bg-emerald-700 px-4 py-2 text-white font-bold">Save & publish</button><button onClick={()=>setEditor(null)} className="rounded-xl border px-4 py-2">Cancel</button></div></div>}
    </section>}
    {tab==='Utilities' && <section className="rounded-2xl border bg-white p-5 space-y-4"><div className="flex justify-between"><h2 className="text-xl font-bold">Public utilities</h2><button onClick={()=>setEditor({title:'',slug:'',description:'',utility_type:'link',target_url:'',sort_order:0,is_published:0})} className="rounded-xl bg-rose-600 px-4 py-2 text-white text-sm font-bold">Add utility</button></div>{(data.utilities||[]).map((u:any)=><div key={u.id} className="flex justify-between border-b py-3 gap-2"><div><b>{u.title}</b><p className="text-xs text-slate-500">{u.slug} · {u.is_published?'Published':'Hidden'}</p></div><div className="flex gap-2"><button onClick={()=>setEditor(u)} className="rounded-lg border px-3 py-1">Edit</button><button onClick={()=>act('toggle_utility',{id:u.id,is_published:u.is_published?0:1})} className="rounded-lg border px-3 py-1">{u.is_published?'Hide':'Publish'}</button><button onClick={()=>confirm('Delete this utility?')&&act('delete_utility',{id:u.id})} className="rounded-lg border px-3 py-1 text-rose-700">Delete</button></div></div>)}{editor&&<div className="rounded-2xl border bg-slate-50 p-4 space-y-3"><h3 className="font-bold">Utility details</h3>{field('Title','title')}{field('Slug','slug')}{field('Description','description')}{field('Type (link/tool)','utility_type')}{field('Target URL','target_url')}{field('Display order','sort_order','number')}<div className="flex gap-2"><button onClick={saveUtility} className="rounded-xl bg-rose-600 px-4 py-2 text-white font-bold">Save utility</button><button onClick={()=>setEditor(null)} className="rounded-xl border px-4 py-2">Cancel</button></div></div>}</section>}
    {tab==='AdSense' && <section className="rounded-2xl border bg-white p-5 space-y-4"><h2 className="text-xl font-bold">Google AdSense settings</h2><p className="text-sm text-slate-500">Enter your publisher ID (for example, ca-pub-…). Ad code is loaded only when enabled and approved by Google.</p><div>{['adsense_publisher_id','adsense_enabled','adsense_auto_ads','adsense_desktop_enabled','adsense_mobile_enabled','adsense_header_slot','adsense_content_slot','adsense_footer_slot'].map(k => <label key={k} className="flex items-center justify-between gap-4 border-b py-2 text-sm"><span>{k.replaceAll('_',' ')}</span>{k.includes('enabled')||k==='adsense_auto_ads' ? <input type="checkbox" checked={data.settings?.[k]==='1'} onChange={e=>setData({...data,settings:{...data.settings,[k]:e.target.checked?'1':'0'}})} /> : <input value={data.settings?.[k]||''} onChange={e=>setData({...data,settings:{...data.settings,[k]:e.target.value}})} className="w-64 max-w-full rounded-lg border p-2" />}</label>)}</div><button onClick={() => act('save_settings',{settings:data.settings||{}})} className="rounded-xl bg-rose-600 px-5 py-3 text-white font-bold">Save AdSense settings</button></section>}
    {tab==='Settings' && <section className="rounded-2xl border bg-white p-5 space-y-4"><h2 className="text-xl font-bold">Site settings</h2>{['admin_customer_alert_target'].map(k=><label key={k} className="flex items-center justify-between gap-4 border-b py-3 text-sm"><span>{k.replaceAll('_',' ')}</span><input value={data.settings?.[k]||''} onChange={e=>setData({...data,settings:{...data.settings,[k]:e.target.value}})} className="w-48 rounded-lg border p-2"/></label>)}<button onClick={()=>act('save_settings',{settings:data.settings||{}})} className="rounded-xl bg-rose-600 px-5 py-3 text-white font-bold">Save settings</button></section>}
    {tab==='Audit Log' && <section className="rounded-2xl border bg-white p-5"><h2 className="text-xl font-bold mb-4">Admin activity log</h2><div className="mb-3 flex justify-end"><button onClick={()=>confirm('Permanently clear the entire audit log?')&&act('clear_audit_log')} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">Delete all log entries</button></div>{(data.logs||[]).map((l:any)=><div key={l.id} className="flex items-start justify-between gap-3 border-b py-3 text-sm"><div><b>{l.action}</b> · {l.target_type||''} {l.target_id||''}<p className="text-xs text-slate-500">{l.created_at} · {l.details_json||''}</p></div><button onClick={()=>confirm('Delete this audit entry?')&&act('delete_audit_entry',{id:l.id})} className="text-xs font-bold text-rose-700">Delete</button></div>)}</section>}
  </div>;
}
