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
  const [providerEditor,setProviderEditor] = useState<any>({provider_key:'',provider_name:'',role_description:'',model_id:'',api_base_url:''});
  const [activity,setActivity] = useState<any>(null);
  const [refund,setRefund] = useState<any>({amount_inr:'',effective_date:new Date().toISOString().slice(0,10),reason:''});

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
  const addProvider=async ()=>{
    const r=await fetch('/api/admin/providers',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'add',...providerEditor})});
    const x=await r.json();setNotice(x.success?x.message:(x.error||'Unable to add provider.'));
    if(x.success){setProviderEditor({provider_key:'',provider_name:'',role_description:'',model_id:'',api_base_url:''});await load('AI Providers');}
  };
  const deleteProvider=async (p:any)=>{
    if(!confirm('Delete '+p.provider_name+' from the provider list?'))return;
    const r=await fetch('/api/admin/providers',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'delete',id:p.id})});
    const x=await r.json();setNotice(x.success?x.message:(x.error||'Unable to delete provider.'));
    if(x.success)await load('AI Providers');
  };
  const saveProvider=async (p:any)=>{
    const r=await fetch('/api/admin/providers',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id:p.id,priority_rank:Number(p.priority_rank),is_enabled:Number(p.is_enabled),model_id:p.model_id})});
    const d=await r.json();setNotice(d.success?'AI provider settings updated.':(d.error||'Unable to update provider.'));
  };
  const openActivity=async (customerId:string)=>{
    setBusy(true);
    try {
      const r=await fetch('/api/admin/portal?view=customer_activity&customer_id='+encodeURIComponent(customerId),{headers:{Authorization:'Bearer '+token}});
      const d=await r.json(); if(!r.ok) throw new Error(d.error||'Unable to load user activity');
      setActivity(d);
    } catch(e:any) { setNotice(e.message||'Unable to load user activity'); }
    finally { setBusy(false); }
  };
  const uploadBlogImage=async (file?:File)=>{
    if(!file) return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>5*1024*1024) { setNotice('Choose a JPEG, PNG or WebP image up to 5 MB.'); return; }
    const reader=new FileReader();
    reader.onload=async ()=>{
      try {
        const r=await fetch('/api/admin/blog-image',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({dataUrl:reader.result})});
        const d=await r.json(); if(!r.ok) throw new Error(d.error||'Image upload failed');
        setEditor((old:any)=>({...old,cover_image_url:d.imageUrl}));
        setNotice('Blog image uploaded.');
      } catch(e:any) { setNotice(e.message||'Image upload failed'); }
    };
    reader.readAsDataURL(file);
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
  const saveUtility=(publish=false)=>act('save_utility',{utility:{...editor,is_published:publish?1:Number(editor?.is_published||0)}});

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
      <div className="overflow-x-auto"><table className="w-full text-left text-xs min-w-[1250px]"><thead><tr className="border-b text-slate-500"><th className="p-2">ID</th><th className="p-2">Name / Email</th><th className="p-2">Mobile</th><th className="p-2">Registered</th><th className="p-2">Last login</th><th className="p-2">Login location</th><th className="p-2">Opening ₹</th><th className="p-2">Used ₹</th><th className="p-2">Refunded ₹</th><th className="p-2">Closing ₹</th><th className="p-2">Greetings</th><th className="p-2">Downloads</th><th className="p-2">Actions</th></tr></thead><tbody>{(data.records||[]).filter((x:any)=>(x.name+' '+x.email+' '+(x.mobile||'')).toLowerCase().includes(search.toLowerCase())).map((x:any)=><tr key={x.id} className="border-b"><td className="p-2 font-bold">{x.customer_number ? String(x.customer_number).padStart(6,'0') : '—'}</td><td className="p-2"><b>{x.name}</b><br/><span className="text-slate-500">{x.email}</span></td><td className="p-2">{x.mobile||'—'}</td><td className="p-2">{x.created_at||'—'}</td><td className="p-2">{x.last_login_at||'Never'}</td><td className="p-2">{x.last_login_location||'—'}</td><td className="p-2">{Number(x.opening_balance||0).toFixed(2)}</td><td className="p-2">{Number(x.used_balance||0).toFixed(2)}</td><td className="p-2">{Number(x.refunded_balance||0).toFixed(2)}</td><td className="p-2 font-bold">{Number(x.closing_balance||0).toFixed(2)}</td><td className="p-2">{x.greeting_count||0}</td><td className="p-2">{x.download_count||0}</td><td className="p-2"><div className="flex gap-1"><button onClick={()=>openActivity(x.id)} className="rounded-lg border px-2 py-1 font-bold">Activity</button><button onClick={()=>{setActivity({customer:x,activity:[],ledger:[],wishes:[],purchases:[]});setRefund({amount_inr:'',effective_date:new Date().toISOString().slice(0,10),reason:''});}} className="rounded-lg border px-2 py-1 font-bold">Refund</button><button onClick={()=>confirm('Permanently delete this account and its linked wishes, purchases and wallet ledger?')&&act('delete_customer',{id:x.id})} className="rounded-lg border border-rose-200 px-2 py-1 font-bold text-rose-700">Delete</button></div></td></tr>)}</tbody></table></div>
      <p className="text-xs text-slate-500">Opening, used, refunded and closing balances are calculated for the current calendar year through today (India time). Login location is approximate and supplied by the network provider.</p>
    </section>}
    {(tab==='Users / Leads'||tab==='Customers') && <div className="flex justify-end"><button onClick={exportCsv} className="rounded-lg border bg-white px-4 py-2 text-sm font-bold">Export CSV</button></div>}
    {tab==='Pricing' && <section className="rounded-2xl border bg-white p-5 space-y-4"><h2 className="text-xl font-bold">Greeting pricing</h2>{pricing.map((p:any)=><div key={p.service_type} className="flex flex-wrap items-center justify-between gap-3 border-b py-3"><span className="font-semibold">{p.service_type.replaceAll('_',' ')}</span><div className="flex gap-2"><input type="number" min="0" max="10000" step="0.5" value={p.price_inr} onChange={e=>setPricing(old=>old.map(x=>x.service_type===p.service_type?{...x,price_inr:e.target.value}:x))} className="w-32 rounded-lg border p-2"/><button onClick={()=>savePrice(p.service_type,Number(p.price_inr))} className="rounded-lg bg-rose-600 px-4 py-2 text-white text-sm font-bold">Save</button></div></div>)}</section>}
    {tab==='AI Providers' && <section className="rounded-2xl border bg-white p-5 space-y-4"><h2 className="text-xl font-bold">AI provider priority</h2><p className="text-sm text-slate-600">Add or remove provider records and configure model IDs and priority. A new provider also needs server-side credentials and a compatible integration before it can process greetings. Do not enter API secrets here.</p>{providers.map((p:any)=><div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3"><div className="min-w-[260px]"><b>{p.provider_name}</b><p className="text-xs text-slate-500">{p.provider_key} · {p.role_description}</p><label className="block text-xs text-slate-500">Model ID<input value={p.model_id||''} onChange={e=>setProviders(old=>old.map(x=>x.id===p.id?{...x,model_id:e.target.value}:x))} className="mt-1 w-64 max-w-full rounded-lg border p-2 text-sm text-slate-800"/></label></div><div className="flex flex-wrap items-center gap-2"><label className="text-xs">Priority<input type="number" min="1" max="1000" value={p.priority_rank} onChange={e=>setProviders(old=>old.map(x=>x.id===p.id?{...x,priority_rank:Number(e.target.value)}:x))} className="mt-1 w-20 rounded-lg border p-2"/></label><label className="text-sm"><input type="checkbox" checked={!!p.is_enabled} onChange={e=>setProviders(old=>old.map(x=>x.id===p.id?{...x,is_enabled:e.target.checked?1:0}:x))}/> Enabled</label><button onClick={()=>saveProvider(p)} className="rounded-lg bg-rose-600 px-3 py-2 text-white text-sm font-bold">Save</button><button onClick={()=>deleteProvider(p)} className="rounded-lg border border-rose-200 px-3 py-2 text-rose-700 text-sm font-bold">Delete</button></div></div>)}<div className="rounded-xl border bg-slate-50 p-4 space-y-3"><h3 className="font-bold">Add AI provider</h3><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Provider key<input value={providerEditor.provider_key} onChange={e=>setProviderEditor({...providerEditor,provider_key:e.target.value})} placeholder="e.g. openai" className="mt-1 w-full rounded-lg border p-2"/></label><label className="text-sm">Provider name<input value={providerEditor.provider_name} onChange={e=>setProviderEditor({...providerEditor,provider_name:e.target.value})} placeholder="e.g. OpenAI" className="mt-1 w-full rounded-lg border p-2"/></label><label className="text-sm">Role / purpose<input value={providerEditor.role_description} onChange={e=>setProviderEditor({...providerEditor,role_description:e.target.value})} placeholder="e.g. Greeting image generation" className="mt-1 w-full rounded-lg border p-2"/></label><label className="text-sm">Model ID<input value={providerEditor.model_id} onChange={e=>setProviderEditor({...providerEditor,model_id:e.target.value})} placeholder="Model identifier" className="mt-1 w-full rounded-lg border p-2"/></label><label className="text-sm sm:col-span-2">API base URL (optional)<input value={providerEditor.api_base_url} onChange={e=>setProviderEditor({...providerEditor,api_base_url:e.target.value})} placeholder="https://..." className="mt-1 w-full rounded-lg border p-2"/></label></div><button onClick={addProvider} disabled={busy} className="rounded-lg bg-rose-600 px-4 py-2 text-white text-sm font-bold">Add provider</button></div></section>}
    {tab==='Blog' && <section className="rounded-2xl border bg-white p-5 space-y-4">
      <div className="flex justify-between gap-3"><h2 className="text-xl font-bold">Blog posts</h2><button onClick={()=>setEditor({title:'',slug:'',excerpt:'',content:'',cover_image_url:'',category:'',seo_title:'',seo_description:'',status:'draft'})} className="rounded-xl bg-rose-600 px-4 py-2 text-white text-sm font-bold">New post</button></div>
      {(data.posts||[]).map((p:any)=><div key={p.id} className="flex flex-wrap items-center justify-between border-b py-3 gap-3"><div><b>{p.title}</b><p className="text-xs text-slate-500">/{p.slug} · {p.status}</p></div><div className="flex gap-2"><button onClick={()=>setEditor(p)} className="rounded-lg border px-3 py-1">Edit</button><button onClick={()=>act('toggle_blog_post',{id:p.id,status:p.status==='published'?'draft':'published'})} className="rounded-lg border px-3 py-1">{p.status==='published'?'Unpublish':'Publish'}</button><button onClick={()=>confirm('Delete this post?')&&act('delete_blog_post',{id:p.id})} className="rounded-lg border border-rose-200 text-rose-700 px-3 py-1">Delete</button></div></div>)}
      {editor && <div className="rounded-2xl border bg-slate-50 p-4 space-y-3"><h3 className="font-bold">Edit blog post</h3>{field('Title','title')}{field('URL slug','slug')}{field('Excerpt','excerpt')}{field('Cover image URL','cover_image_url')}<label className="block text-sm font-semibold text-slate-700">Upload cover image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>uploadBlogImage(e.target.files?.[0])} className="mt-1 block w-full rounded-xl border border-slate-300 p-3 font-normal"/></label>{field('Category','category')}{field('SEO title','seo_title')}{field('SEO description','seo_description')}{area('Article content (HTML or plain text)','content')}<div className="flex gap-2"><button onClick={savePost} disabled={busy} className="rounded-xl bg-rose-600 px-4 py-2 text-white font-bold">Save draft</button><button onClick={()=>act('save_blog_post',{post:{...editor,status:'published'}})} className="rounded-xl bg-emerald-700 px-4 py-2 text-white font-bold">Save & publish</button><button onClick={()=>setEditor(null)} className="rounded-xl border px-4 py-2">Cancel</button></div></div>}
    </section>}
    {tab==='Utilities' && <section className="rounded-2xl border bg-white p-5 space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Website utilities</h2><p className="text-sm text-slate-600">Add a calculator, useful tool or external service link to the public website.</p></div><button onClick={()=>setEditor({title:'',slug:'',description:'',utility_type:'link',target_url:'',sort_order:(data.utilities||[]).length+1,is_published:0})} className="rounded-xl bg-rose-600 px-4 py-2 text-white text-sm font-bold">+ Add new utility</button></div>{(data.utilities||[]).map((u:any)=><div key={u.id} className="flex flex-wrap items-center justify-between border-b py-3 gap-2"><div><b>{u.title}</b><p className="text-xs text-slate-500">Website address: /{u.slug} · {u.is_published?'Published':'Hidden'}</p></div><div className="flex gap-2"><button onClick={()=>setEditor(u)} className="rounded-lg border px-3 py-1">Edit</button><button onClick={()=>act('toggle_utility',{id:u.id,is_published:u.is_published?0:1})} className="rounded-lg border px-3 py-1">{u.is_published?'Hide':'Publish'}</button><button onClick={()=>confirm('Delete this utility?')&&act('delete_utility',{id:u.id})} className="rounded-lg border px-3 py-1 text-rose-700">Delete</button></div></div>)}{editor&&<div className="rounded-2xl border-2 border-rose-200 bg-slate-50 p-4 space-y-3"><h3 className="text-lg font-bold">{editor.id?'Edit utility':'Add a new utility'}</h3><p className="text-sm text-slate-600">Fill in the details below. To add a simple external tool or website, choose “Website link” and paste its full web address. Save & publish makes it visible to visitors immediately.</p><label className="block text-sm font-semibold">1. Utility name<input value={editor.title||''} onChange={e=>setEditor({...editor,title:e.target.value,slug:editor.id?editor.slug:e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')})} placeholder="Example: Gold Jewellery Calculator" className="mt-1 w-full rounded-xl border p-3 font-normal"/></label><label className="block text-sm font-semibold">2. Website address (slug)<input value={editor.slug||''} onChange={e=>setEditor({...editor,slug:e.target.value})} placeholder="gold-jewellery-calculator" className="mt-1 w-full rounded-xl border p-3 font-normal"/><span className="text-xs font-normal text-slate-500">A short URL name. Use lowercase letters and hyphens; do not include /.</span></label><label className="block text-sm font-semibold">3. Short description<textarea rows={2} value={editor.description||''} onChange={e=>setEditor({...editor,description:e.target.value})} placeholder="Explain what visitors can do with this utility." className="mt-1 w-full rounded-xl border p-3 font-normal"/></label><div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">This form adds a card on MyWarmWishes that opens an existing external website. It does not create a new calculator or tool inside MyWarmWishes; building an in-house tool requires a separate development change.</div><label className="block text-sm font-semibold">4. Destination web address (URL)<input type="url" value={editor.target_url||''} onChange={e=>setEditor({...editor,target_url:e.target.value})} placeholder="https://example.com/tool" className="mt-1 w-full rounded-xl border p-3 font-normal"/><span className="text-xs font-normal text-slate-500">For a website link, enter the complete address starting with https://.</span></label><label className="block text-sm font-semibold">6. Display order<input type="number" value={editor.sort_order??0} onChange={e=>setEditor({...editor,sort_order:Number(e.target.value)})} className="mt-1 w-full rounded-xl border p-3 font-normal"/></label><div className="flex flex-wrap gap-2"><button onClick={()=>saveUtility(false)} disabled={busy} className="rounded-xl border px-4 py-2 font-bold">Save as hidden</button><button onClick={()=>saveUtility(true)} disabled={busy} className="rounded-xl bg-rose-600 px-4 py-2 text-white font-bold">Save & publish</button><button onClick={()=>setEditor(null)} className="rounded-xl border px-4 py-2">Cancel</button></div></div>}</section>}
    {tab==='AdSense' && <section className="rounded-2xl border bg-white p-5 space-y-4"><h2 className="text-xl font-bold">Google AdSense settings</h2><p className="text-sm text-slate-500">Enter your publisher ID (for example, ca-pub-…). Ad code is loaded only when enabled and approved by Google.</p><div>{['adsense_publisher_id','adsense_enabled','adsense_auto_ads','adsense_desktop_enabled','adsense_mobile_enabled','adsense_header_slot','adsense_content_slot','adsense_footer_slot'].map(k => <label key={k} className="flex items-center justify-between gap-4 border-b py-2 text-sm"><span>{k.replaceAll('_',' ')}</span>{k.includes('enabled')||k==='adsense_auto_ads' ? <input type="checkbox" checked={data.settings?.[k]==='1'} onChange={e=>setData({...data,settings:{...data.settings,[k]:e.target.checked?'1':'0'}})} /> : <input value={data.settings?.[k]||''} onChange={e=>setData({...data,settings:{...data.settings,[k]:e.target.value}})} className="w-64 max-w-full rounded-lg border p-2" />}</label>)}</div><button onClick={() => act('save_settings',{settings:data.settings||{}})} className="rounded-xl bg-rose-600 px-5 py-3 text-white font-bold">Save AdSense settings</button></section>}
    {tab==='Settings' && <section className="rounded-2xl border bg-white p-5 space-y-4"><h2 className="text-xl font-bold">Website-wide settings</h2><label className="block border-b py-3 text-sm font-semibold">Customer milestone target<input value={data.settings?.admin_customer_alert_target||''} onChange={e=>setData({...data,settings:{...data.settings,admin_customer_alert_target:e.target.value}})} className="mt-1 w-full rounded-lg border p-2 font-normal"/></label><label className="block border-b py-3 text-sm font-semibold">Active greeting image model ID<input value={data.settings?.greeting_image_model||''} onChange={e=>setData({...data,settings:{...data.settings,greeting_image_model:e.target.value}})} className="mt-1 w-full rounded-lg border p-2 font-normal"/></label><div className="border-b py-3"><h3 className="text-sm font-bold">Greeting languages available across the website</h3><p className="mb-3 text-xs font-normal text-slate-500">English, Hindi and Gujarati are selected by default. All other listed languages remain unchecked unless you choose them.</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{["English","Hindi","Gujarati","Marathi","Bengali","Tamil","Telugu","Kannada","Malayalam","Punjabi","Urdu","Arabic","French","Spanish","German","Italian","Portuguese","Japanese","Chinese","Korean","Nepali","Sanskrit"].map((lang:string)=><label key={lang} className="flex items-center gap-2 rounded-lg border p-2 text-sm font-normal"><input type="checkbox" checked={String(data.settings?.greeting_languages||'English,Hindi,Gujarati').split(',').map((x:string)=>x.trim()).includes(lang)} onChange={e=>{const current=String(data.settings?.greeting_languages||'English,Hindi,Gujarati').split(',').map((x:string)=>x.trim()).filter(Boolean);const updated=e.target.checked?[...current,lang]:current.filter((x:string)=>x!==lang);setData({...data,settings:{...data.settings,greeting_languages:updated.join(',')}});}}/>{lang}</label>)}</div></div><button onClick={()=>act('save_settings',{settings:data.settings||{}})} className="rounded-xl bg-rose-600 px-5 py-3 text-white font-bold">Save website-wide settings</button></section>}
    {tab==='Audit Log' && <section className="rounded-2xl border bg-white p-5"><h2 className="text-xl font-bold mb-4">Admin activity log</h2><div className="mb-3 flex justify-end"><button onClick={()=>confirm('Permanently clear the entire audit log?')&&act('clear_audit_log')} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">Delete all log entries</button></div>{(data.logs||[]).map((l:any)=><div key={l.id} className="flex items-start justify-between gap-3 border-b py-3 text-sm"><div><b>{l.action}</b> · {l.target_type||''} {l.target_id||''}<p className="text-xs text-slate-500">{l.created_at} · {l.details_json||''}</p></div><button onClick={()=>confirm('Delete this audit entry?')&&act('delete_audit_entry',{id:l.id})} className="text-xs font-bold text-rose-700">Delete</button></div>)}</section>}
    {activity && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4"><div className="mx-auto my-8 max-w-4xl rounded-2xl bg-white p-5 shadow-xl space-y-4"><div className="flex items-center justify-between"><div><h2 className="text-xl font-bold">User activity & wallet</h2><p className="text-sm text-slate-500">{activity.customer?.name} · ID {String(activity.customer?.customer_number||'').padStart(6,'0')} · {activity.customer?.email}</p></div><button onClick={()=>setActivity(null)} className="rounded-lg border px-3 py-2">Close</button></div>
      <section className="rounded-xl border p-4 space-y-3"><h3 className="font-bold">Issue wallet refund</h3><div className="grid gap-3 sm:grid-cols-3"><label className="text-sm">Amount (₹)<input type="number" min="0.01" step="0.01" value={refund.amount_inr} onChange={e=>setRefund({...refund,amount_inr:e.target.value})} className="mt-1 w-full rounded-lg border p-2"/></label><label className="text-sm">Refund date<input type="date" value={refund.effective_date} onChange={e=>setRefund({...refund,effective_date:e.target.value})} className="mt-1 w-full rounded-lg border p-2"/></label><label className="text-sm">Reason / complaint reference<input value={refund.reason} onChange={e=>setRefund({...refund,reason:e.target.value})} className="mt-1 w-full rounded-lg border p-2"/></label></div><button onClick={()=>{if(!activity.customer?.id){setNotice('Open Activity for the user before issuing a refund.');return;}if(!refund.amount_inr||!refund.reason.trim()){setNotice('Enter a refund amount and reason.');return;}act('refund_wallet',{customer_id:activity.customer.id,amount_inr:Number(refund.amount_inr),effective_date:refund.effective_date,reason:refund.reason});setActivity(null);}} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-bold text-white">Credit refund to wallet</button><p className="text-xs text-slate-500">Refunds create a separate wallet ledger entry. The selected date is used for yearly accounting; the actual admin action is also recorded in the audit log.</p></section>
      <section><h3 className="mb-2 font-bold">Activity history</h3>{(activity.activity||[]).map((a:any)=><div key={a.id} className="border-b py-2 text-sm"><b>{a.activity_type}</b> · {a.occurred_at}<p className="text-slate-500">{a.details}</p></div>)}{!(activity.activity||[]).length&&<p className="text-sm text-slate-500">No activity records yet.</p>}</section>
      <section><h3 className="mb-2 font-bold">Wallet ledger</h3>{(activity.ledger||[]).map((l:any)=><div key={l.id} className="flex justify-between border-b py-2 text-sm"><span>{l.type} · {l.notes||''}<span className="block text-xs text-slate-500">Effective: {l.effective_at} · Recorded: {l.created_at}</span></span><b>₹{Number(l.amount_inr).toFixed(2)}</b></div>)}{!(activity.ledger||[]).length&&<p className="text-sm text-slate-500">No wallet entries yet.</p>}</section>
      <section><h3 className="mb-2 font-bold">Greetings & purchases</h3>{(activity.wishes||[]).map((w:any)=><div key={w.id} className="border-b py-2 text-sm">{w.occasion} · {w.recipient_name} · {w.language} · {w.created_at}</div>)}{(activity.purchases||[]).map((p:any)=><div key={p.id} className="border-b py-2 text-sm">Purchase {p.design_id} · ₹{Number(p.price_inr).toFixed(2)} · Downloads: {p.successful_download_count} · {p.created_at}</div>)}</section>
    </div></div>}
  </div>;
}
