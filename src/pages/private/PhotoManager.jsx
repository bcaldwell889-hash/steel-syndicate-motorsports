import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { GALLERY_BUCKET, PHOTO_CATEGORIES, photoUrl, optimizePhoto } from '../../lib/gallery';
import './PhotoManager.css';

export default function PhotoManager() {
  const [photos, setPhotos] = useState([]);
  const [files, setFiles] = useState([]);
  const [category, setCategory] = useState('rallycross');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    const { data, error: e } = await supabase.from('gallery_photos').select('*')
      .order('sort_order', { ascending: false }).order('created_at', { ascending: false }).order('id', { ascending: false });
    if (e) setError(e.message); else setPhotos(data || []);
  }
  useEffect(() => { refresh(); }, []);

  async function upload(event) {
    event.preventDefault();
    if (!files.length || busy) return;
    setBusy(true); setError(''); setMessage('');
    let successes = 0;
    const failures = [];
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) { setError('Please sign in again.'); setBusy(false); return; }
    for (const file of files) {
      let path;
      try {
        const blob = await optimizePhoto(file);
        path = `${crypto.randomUUID()}.webp`;
        const { error: uploadError } = await supabase.storage.from(GALLERY_BUCKET)
          .upload(path, blob, { contentType: 'image/webp', upsert: false });
        if (uploadError) throw uploadError;
        const { error: dbError } = await supabase.from('gallery_photos').insert({
          storage_path: path, title: file.name.replace(/\.[^.]+$/, '').slice(0, 120),
          category, created_by: auth.user.id, sort_order: Date.now(),
        });
        if (dbError) {
          await supabase.storage.from(GALLERY_BUCKET).remove([path]);
          throw dbError;
        }
        successes += 1;
      } catch (e) { failures.push(`${file.name}: ${e.message}`); }
    }
    setMessage(successes ? `${successes} photo${successes === 1 ? '' : 's'} published to the gallery.` : '');
    if (failures.length) setError(failures.join(' | '));
    setFiles([]);
    const picker = document.getElementById('ssm-photo-files');
    if (picker) picker.value = '';
    await refresh(); setBusy(false);
  }

  async function move(photo, position) {
    if (busy) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: e } = await supabase.rpc('move_gallery_photo_to', { p_photo_id: photo.id, p_position: position });
      if (e) throw e;
      await refresh();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function feature(photo) {
    if (busy) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: e } = await supabase.rpc('set_gallery_featured', { p_photo_id: photo.is_featured ? null : photo.id });
      if (e) throw e;
      await refresh();
      setMessage(photo.is_featured ? 'Original homepage image restored.' : 'Homepage image updated.');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function save(photo, changes) {
    setError('');
    const { error: e } = await supabase.from('gallery_photos').update(changes).eq('id', photo.id);
    if (e) setError(e.message); else await refresh();
  }
  async function remove(photo) {
    if (!window.confirm(`Permanently delete ${photo.title || 'this photo'} from the public gallery?`)) return;
    setError('');
    // Remove metadata first so the public gallery stops displaying it immediately.
    const { error: e } = await supabase.from('gallery_photos').delete().eq('id', photo.id);
    if (e) { setError(e.message); return; }
    const { error: storageError } = await supabase.storage.from(GALLERY_BUCKET).remove([photo.storage_path]);
    if (storageError) setError(`Gallery entry deleted, but storage cleanup failed: ${storageError.message}`);
    await refresh();
  }
  return <div className="ssm-photo-manager">
    <section className="hq-panel">
      <h2>UPLOAD TO PUBLIC GALLERY</h2>
      <p>Anyone with authorized Build HQ access can publish photos. Uploads appear on the public Gallery page immediately.</p>
      <form onSubmit={upload} className="ssm-photo-upload">
        <label>Photographs (multiple allowed)
          <input id="ssm-photo-files" type="file" accept="image/jpeg,image/png,image/webp" multiple
            onChange={e => setFiles(Array.from(e.target.files || []))} required />
        </label>
        <label>Category
          <select value={category} onChange={e => setCategory(e.target.value)}>
            {PHOTO_CATEGORIES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <button type="submit" disabled={busy || !files.length}>{busy ? 'UPLOADING…' : `PUBLISH ${files.length || ''} PHOTO${files.length === 1 ? '' : 'S'}`}</button>
      </form>
      <small>JPG, PNG, or WebP. Images are resized in your browser before uploading. Uploaded photos are public.</small>
      {message && <p role="status" className="ssm-photo-success">{message}</p>}
      {error && <p role="alert" className="hq-error">{error}</p>}
    </section>
    <section className="hq-panel">
      <h2>MANAGE PHOTOS ({photos.length})</h2>
      {!photos.length && <p>No gallery photos yet. Upload photographs to get started.</p>}
      <div className="ssm-photo-grid">{photos.map((photo, index) => <PhotoEditor key={photo.id} photo={photo} onSave={save} onDelete={remove} onFeature={feature} onMove={move} index={index} total={photos.length} busy={busy} />)}</div>
    </section>
  </div>;
}

function PhotoEditor({ photo, onSave, onDelete, onFeature, onMove, index, total, busy }) {
  const [title, setTitle] = useState(photo.title || '');
  const [caption, setCaption] = useState(photo.caption || '');
  const [category, setCategory] = useState(photo.category);
  const [position, setPosition] = useState(String(index + 1));
  useEffect(() => { setPosition(String(index + 1)); }, [index]);
  const validPosition = /^\d+$/.test(position) && Number(position) >= 1 && Number(position) <= total;
  return <article className="ssm-photo-card">
    <img src={photoUrl(photo.storage_path)} alt={photo.title || 'Uploaded photo'} loading="lazy" />
    {photo.is_featured && <strong style={{ color: '#f47720' }}>CURRENT HOMEPAGE IMAGE</strong>}
    <button type="button" disabled={busy} onClick={() => onFeature(photo)}>
      {photo.is_featured ? 'RESTORE ORIGINAL HOMEPAGE IMAGE' : 'SET AS HOMEPAGE IMAGE'}
    </button>
    <div className="ssm-photo-order">
      <span>Position {index + 1} of {total}</span>
      <label>Move to position
        <input type="number" min={1} max={total} step={1} value={position}
          disabled={busy} onChange={e => setPosition(e.target.value)} />
      </label>
      <button type="button" disabled={busy || !validPosition || Number(position) === index + 1}
        onClick={() => onMove(photo, Number(position))}>MOVE</button>
    </div>
    <label>Title<input value={title} maxLength={120} onChange={e => setTitle(e.target.value)} /></label>
    <label>Caption<textarea value={caption} rows={2} onChange={e => setCaption(e.target.value)} /></label>
    <label>Category<select value={category} onChange={e => setCategory(e.target.value)}>
      {PHOTO_CATEGORIES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
    <div className="ssm-photo-actions">
      <button type="button" disabled={busy} onClick={() => onSave(photo, { title, caption, category })}>SAVE</button>
      <button type="button" className="hq-danger" disabled={busy} onClick={() => onDelete(photo)}>DELETE</button>
    </div>
  </article>;
}
