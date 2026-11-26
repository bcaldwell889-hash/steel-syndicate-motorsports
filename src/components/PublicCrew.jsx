import {useEffect,useState} from 'react';
import {supabase} from '../lib/supabase';
export default function PublicCrew(){
 const [crew,setCrew]=useState([]);
 useEffect(()=>{let active=true;supabase.from('crew_profiles').select('id,name,role,bio,photo_data').eq('published',true).order('name').then(({data,error})=>{if(active&&!error)setCrew(data||[])});return()=>{active=false}},[]);
 if(!crew.length)return null;
 return <section className="site-container" style={{paddingBlock:'2rem'}}><span className="section-index">THE PEOPLE BEHIND THE BUILD</span><h2>CREW</h2>{crew.map(c=><article key={c.id} style={{marginBlock:'1.5rem',display:'flex',gap:'1.25rem',alignItems:'flex-start',flexWrap:'wrap'}}>{c.photo_data?<img src={c.photo_data} alt={c.name} loading="lazy" style={{width:144,height:144,objectFit:'cover',borderRadius:8}}/>:<svg viewBox="0 0 64 64" width="144" height="144" aria-label="No profile photo" style={{background:'#303840',borderRadius:8}} fill="#aab3bc"><circle cx="32" cy="21" r="12"/><path d="M8 58c0-15 10-23 24-23s24 8 24 23z"/></svg>}<div style={{flex:'1 1 200px',minWidth:0}}><h3>{c.name}</h3><strong>{c.role}</strong><p style={{whiteSpace:'pre-wrap'}}>{c.bio}</p></div></article>)}</section>;
}
