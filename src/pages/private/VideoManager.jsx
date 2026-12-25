import {useEffect,useState} from 'react';
import {supabase} from '../../lib/supabase';
import {youtubeId,thumbnail,VIDEO_CATEGORIES} from '../../lib/videos';
import '../../components/VideoGallery.css';

const blank = {
    url:'', title:'', description:'', event_date:'',
    category:'rallycross', sort_order:0,
    published:false, featured:false
};

export default function VideoManager() {
    const [form,setForm] = useState(blank);
    const [editing,setEditing] = useState(null);
    const [videos,setVideos] = useState([]);
    const [error,setError] = useState('');
    const [notice,setNotice] = useState('');
    const [busy,setBusy] = useState(false);

    async function load() {
        const {data,error} = await supabase.from('gallery_videos')
            .select('*')
            .order('sort_order',{ascending:false})
            .order('created_at',{ascending:false});
        if(error) setError(error.message);
        else setVideos(data||[]);
    }

    useEffect(()=>{load();},[]);

    const update = (key,value)=>setForm(f=>({...f,[key]:value}));

    function reset() {
        setEditing(null);
        setForm(blank);
    }

    async function save(e) {
        e.preventDefault();
        if(busy) return;
        setError('');
        setNotice('');
        setBusy(true);

        try {
            const {url,...rest} = form;
            const payload = {
                ...rest,
                title:rest.title.trim(),
                youtube_id:youtubeId(url),
                event_date:rest.event_date||null,
                sort_order:Number(rest.sort_order)
            };

            if(!payload.title) throw new Error('Title is required.');

            const query = editing?
                supabase.from('gallery_videos').update(payload).eq('id',editing):
                supabase.from('gallery_videos').insert(payload);

            const {data,error} = await query.select('id');
            if(error||!data?.length)
                throw new Error(error?.message||'Video was not saved.');

            reset();
            setNotice('Video saved.');
            await load();
        } catch(e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    }

    function edit(v) {
        setEditing(v.id);
        setForm({
            url:`https://www.youtube.com/watch?v=${v.youtube_id}`,
            title:v.title,
            description:v.description,
            event_date:v.event_date||'',
            category:v.category,
            sort_order:v.sort_order,
            published:v.published,
            featured:v.featured
        });
        setNotice('');
        setError('');
        window.scrollTo({top:0,behavior:'smooth'});
    }

    async function remove(v) {
        if(!window.confirm(`Delete "${v.title}" from the gallery? This does not delete the YouTube video.`)) return;

        setBusy(true);
        setError('');
        setNotice('');

        try {
            const {data,error} = await supabase.from('gallery_videos')
                .delete().eq('id',v.id).select('id');
            if(error||!data?.length)
                throw new Error(error?.message||'Video was not deleted.');

            if(editing===v.id) reset();
            setNotice('Video deleted.');
            await load();
        } catch(e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    }

    return <section className="hq-panel">
        <h2>{editing?'EDIT VIDEO':'ADD VIDEO'}</h2>
        <p>Paste a public or unlisted YouTube video URL. New videos are drafts until published.</p>

        {error&&<p role="alert" className="hq-error">{error}</p>}
        {notice&&<p role="status">{notice}</p>}

        <form className="hq-form" onSubmit={save}>
            <label>YouTube URL
                <input type="url" required value={form.url}
                    onChange={e=>update('url',e.target.value)}/>
            </label>
            <label>Title
                <input required maxLength={160} value={form.title}
                    onChange={e=>update('title',e.target.value)}/>
            </label>
            <label>Description
                <textarea maxLength={2000} rows={4} value={form.description}
                    onChange={e=>update('description',e.target.value)}/>
            </label>

            <div className="hq-form-grid">
                <label>Category
                    <select value={form.category} onChange={e=>update('category',e.target.value)}>
                        {VIDEO_CATEGORIES.map(([key,label])=>
                            <option key={key} value={key}>{label}</option>
                        )}
                    </select>
                </label>
                <label>Event date
                    <input type="date" value={form.event_date}
                        onChange={e=>update('event_date',e.target.value)}/>
                </label>
                <label>Sort order (higher first)
                    <input type="number" min="0" max="999999" required
                        value={form.sort_order}
                        onChange={e=>update('sort_order',e.target.value)}/>
                </label>
            </div>

            <label className="hq-checkbox">
                <input type="checkbox" checked={form.published}
                    onChange={e=>update('published',e.target.checked)}/>
                Published
            </label>
            <label className="hq-checkbox">
                <input type="checkbox" checked={form.featured}
                    onChange={e=>update('featured',e.target.checked)}/>
                Featured (first in gallery)
            </label>

            <div className="ssm-video-admin-actions">
                <button disabled={busy} type="submit">
                    {editing?'SAVE CHANGES':'ADD VIDEO'}
                </button>
                {editing&&<button type="button" className="hq-secondary"
                    disabled={busy} onClick={reset}>Cancel</button>}
            </div>
        </form>

        <h2>MANAGE VIDEOS ({videos.length})</h2>

        <div className="ssm-video-admin-list">
            {videos.map(v=>
                <article className="ssm-video-admin-row" key={v.id}>
                    <img src={thumbnail(v.youtube_id)} alt=""/>
                    <strong>{v.title}</strong>
                    <p>{v.published?'Published':'Draft'}
                        {v.featured?' | Featured':''} | Order {v.sort_order}</p>
                    <div className="ssm-video-admin-actions">
                        <button className="hq-secondary" disabled={busy}
                            onClick={()=>edit(v)}>Edit</button>
                        <button className="hq-secondary" disabled={busy}
                            onClick={()=>remove(v)}>Delete</button>
                    </div>
                </article>
            )}
        </div>
    </section>;
}