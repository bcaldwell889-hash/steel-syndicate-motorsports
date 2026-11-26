import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { photoUrl } from '../../lib/gallery';
import '../../components/BuildJournal.css';
const categories = ['General','Interior','Roll Cage','Fabrication','Safety','Mechanical','Testing','Competition'];
const blank = () => ({title:'',body:'',category:'General',entry_date:new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10),photo_ids:[],published:false});
export default function BuildJournal(){
 const [entries,setEntries]=useState([]), [photos,setPhotos]=useState([]), [form,setForm]=useState(blank), [id,setId]=useState(null), [busy,setBusy]=useState(false), [loading,setLoading]=useState(true), [error,setError]=useState(''), [message,setMessage]=useState('');
 async function load(){
  const [a,b]=await Promise.all([supabase.from('build_journal').select('*').order('entry_date',{ascending:false}).order('created_at',{ascending:false}),supabase.from('gallery_photos').select('id,title,storage_path').order('sort_order')]);
  if(a.error||b.error) throw new Error(a.error?.message||b.error?.message);
  setEntries(a.data||[]);setPhotos(b.data||[]);
 }
 useEffect(()=>{load().catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);
 function reset(){setId(null);setForm(blank());}
 function change(k,v){setForm(f=>({...f,[k]:v}));}
 async function save(published){
  if(busy)return;
  if(!form.title.trim()||!form.body.trim()||!form.entry_date){setError('Enter a title, date and update.');return;}
  setBusy(true);setError('');setMessage('');
  try{
   const payload={...form,title:form.title.trim(),body:form.body.trim(),published,updated_at:new Date().toISOString()};
   const q=id?supabase.from('build_journal').update(payload).eq('id',id):supabase.from('build_journal').insert(payload);
   const {data,error}=await q.select('id').single();if(error||!data)throw new Error(error?.message||'Entry not saved.');
   reset();setMessage(published?'Entry published.':'Draft saved.');await load();
  }catch(e){setError(e.message);}finally{setBusy(false);}
 }
 async function remove(entry){if(busy||!window.confirm(`Delete "${entry.title}"?`))return;setBusy(true);setError('');setMessage('');try{const {error}=await supabase.from('build_journal').delete().eq('id',entry.id).select('id').single();if(error)throw error;if(id===entry.id)reset();await load();setMessage('Entry deleted.');}catch(e){setError(e.message);}finally{setBusy(false);}}
 function edit(e){setId(e.id);setForm({title:e.title,body:e.body,category:e.category,entry_date:e.entry_date,photo_ids:e.photo_ids||[],published:e.published});setMessage('');setError('');window.scrollTo({top:0,behavior:'smooth'});}
 if(loading)return <p>Loading journal...</p>;
 return <div className="ssm-journal"><section className="hq-panel"><h2>{id?'EDIT JOURNAL ENTRY':'NEW JOURNAL ENTRY'}</h2>{error&&<p role="alert" className="hq-error">{error}</p>}{message&&<p role="status">{message}</p>}
 <form className="hq-form" onSubmit={e=>{e.preventDefault();save(form.published);}}><fieldset disabled={busy} className="journal-fields">
 <label>Title<input required maxLength={200} value={form.title} onChange={e=>change('title',e.target.value)}/></label>
 <div className="hq-form-grid"><label>Date<input required type="date" value={form.entry_date} onChange={e=>change('entry_date',e.target.value)}/></label><label>Category<select value={form.category} onChange={e=>change('category',e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label></div>
 <label>Build update<textarea required rows={10} maxLength={50000} value={form.body} onChange={e=>change('body',e.target.value)} placeholder="Work completed, decisions, measurements, and next steps."/></label>
 <h3>ATTACH GALLERY PHOTOS ({form.photo_ids.length})</h3><p>Selected photos are already public in the gallery. Draft text remains private.</p><div className="journal-picker">{photos.map(p=><label key={p.id} className="journal-pick"><img src={photoUrl(p.storage_path)} alt={p.title||'Gallery photo'}/><span><input type="checkbox" checked={form.photo_ids.includes(p.id)} onChange={e=>setForm(f=>({...f,photo_ids:e.target.checked?[...f.photo_ids,p.id]:f.photo_ids.filter(x=>x!==p.id)}))}/>{p.title||'Gallery photo'}</span></label>)}</div>
 <div className="hq-actions"><button type="button" onClick={()=>save(false)}>{form.published?'UNPUBLISH & SAVE DRAFT':'SAVE DRAFT'}</button><button type="button" onClick={()=>save(true)}>{form.published?'UPDATE PUBLISHED ENTRY':'PUBLISH ENTRY'}</button><button type="button" className="hq-secondary" onClick={reset}>CANCEL</button></div></fieldset></form></section>
 <section className="hq-panel"><h2>JOURNAL ENTRIES ({entries.length})</h2>{!entries.length&&<p>No entries yet.</p>}{entries.map(e=><article className="hq-task journal-entry-row" key={e.id}><div><small>{e.entry_date} · {e.category} · {e.published?'PUBLISHED':'DRAFT'}</small><h3>{e.title}</h3></div><div className="hq-actions"><button disabled={busy} className="hq-secondary" onClick={()=>edit(e)}>EDIT</button><button disabled={busy} className="hq-danger" onClick={()=>remove(e)}>DELETE</button></div></article>)}</section></div>;
}
