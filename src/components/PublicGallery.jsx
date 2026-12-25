import VideoGallery from './VideoGallery';
import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../lib/supabase';
import { photoUrl, PHOTO_CATEGORIES } from '../lib/gallery';
import './PublicGallery.css';

function PhotoGallery() {
  const [photos, setPhotos] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [active, setActive] = useState(null);
  const dialog = useRef(null);
  const trigger = useRef(null);
  const visible = photos.filter(p => category === 'all' || p.category === category);
  const index = visible.findIndex(p => p.id === active);
  const selected = visible[index];
  useEffect(() => {
    let mounted = true;
    supabase.from('gallery_photos').select('id,storage_path,title,caption,category')
      .order('sort_order', { ascending: false }).order('created_at', { ascending: false }).order('id', { ascending: false })
      .then(({ data, error: e }) => {
        if (!mounted) return;
        if (e) setError('Gallery photos are temporarily unavailable.');
        else setPhotos(data || []);
        setLoading(false);
      });
    return () => { mounted = false; };
  }, []);
  function step(delta) {
    if (visible.length) setActive(visible[(index + delta + visible.length) % visible.length].id);
  }
  function close() { dialog.current?.close(); setActive(null); trigger.current?.focus(); }
  useEffect(() => {
    if (active !== null && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [active]);
  return <>
    <div className="site-container ssm-gallery-filters" aria-label="Filter photographs">
      {[['all','All photos'], ...PHOTO_CATEGORIES].map(([key,label]) => <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)}>{label}</button>)}
    </div>
    {loading && <p className="gallery-notice site-container" role="status">Loading photographs…</p>}
    {error && <p className="gallery-notice site-container" role="alert">{error}</p>}
    {!loading && !error && !visible.length && <p className="gallery-notice site-container">No photographs in this category yet.</p>}
    <section className="gallery site-container" aria-label="Rallycross and build photo gallery">
      {visible.map(photo => <figure className="ssm-gallery-item" key={photo.id}>
        <button className="ssm-gallery-open" type="button" aria-label={`Enlarge ${photo.title || 'photograph'}`} onClick={e => { trigger.current = e.currentTarget; setActive(photo.id); }}>
          <img src={photoUrl(photo.storage_path)} alt={photo.title || photo.caption || 'Fiesta ST build photograph'} loading="lazy" />
        </button>
        {(photo.title || photo.caption) && <figcaption>{photo.title && <strong>{photo.title}</strong>}{photo.caption && <span>{photo.caption}</span>}</figcaption>}
      </figure>)}
    </section>
    {createPortal(<dialog ref={dialog} className="ssm-lightbox" aria-label="Enlarged gallery photograph" onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === dialog.current) close(); }} onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); } }}>
      {selected && <div className="ssm-lightbox-content">
        <div className="ssm-lightbox-toolbar"><span>{index + 1} / {visible.length}</span><button type="button" onClick={close} autoFocus>Close ×</button></div>
        <img src={photoUrl(selected.storage_path)} alt={selected.title || selected.caption || 'Fiesta ST photograph'} />
        <div className="ssm-lightbox-caption"><strong>{selected.title}</strong><p>{selected.caption}</p></div>
        <div className="ssm-lightbox-toolbar"><button type="button" disabled={visible.length < 2} onClick={() => step(-1)}>← Previous</button><button type="button" disabled={visible.length < 2} onClick={() => step(1)}>Next →</button></div>
      </div>}
    </dialog>, document.body)}
  </>;
}

export default function PublicGallery() {
    const [tab,setTab] = useState('photos');
    return <>
        <div className="site-container ssm-gallery-filters" aria-label="Media type">
            {['photos','videos'].map(t => <button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t==='photos'?'Photos':'Videos'}</button>)}
        </div>
        {tab==='photos'?<PhotoGallery/>:<VideoGallery/>}
    </>;
}