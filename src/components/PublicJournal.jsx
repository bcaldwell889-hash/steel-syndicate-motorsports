import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { photoUrl } from '../lib/gallery';
import './BuildJournal.css';
export default function PublicJournal(){
 const [entries,setEntries]=useState([]),[photos,setPhotos]=useState({}),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{let active=true;async function load(){try{const [a,b]=await Promise.all([supabase.from('build_journal').select('id,title,body,category,entry_date,photo_ids').eq('published',true).order('entry_date',{ascending:false}).order('created_at',{ascending:false}),supabase.from('gallery_photos').select('id,title,storage_path')]);if(a.error||b.error)throw new Error('Build updates are temporarily unavailable.');if(active){setEntries(a.data||[]);setPhotos(Object.fromEntries((b.data||[]).map(p=>[p.id,p])));}}catch(e){if(active)setError(e.message);}finally{if(active)setLoading(false);}}load();return()=>{active=false;};},[]);
 return <section className="site-container page-section ssm-journal"><span className="section-index">02 / BUILD JOURNAL</span><h2>BUILD UPDATES</h2>{loading?<p>Loading updates...</p>:error?<p role="alert">{error}</p>:!entries.length?<p>No build updates published yet.</p>:entries.map(e=><article className="journal-public-entry" key={e.id}><small>{e.entry_date} / {e.category.toUpperCase()}</small><h3>{e.title}</h3><p className="journal-body">{e.body}</p><div className="journal-public-photos">{(e.photo_ids||[]).map(id=>photos[id]).filter(Boolean).map(p=><figure key={p.id}><img loading="lazy" src={photoUrl(p.storage_path)} alt={p.title||'Build photograph'}/>{p.title&&<figcaption>{p.title}</figcaption>}</figure>)}</div></article>)}</section>;
}
