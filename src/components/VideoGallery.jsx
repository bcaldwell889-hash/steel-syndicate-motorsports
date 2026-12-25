import { trackAnalytics } from '../lib/analytics';
import {useEffect,useState} from 'react';
import {supabase} from '../lib/supabase';
import {VIDEO_CATEGORIES,thumbnail} from '../lib/videos';
import './VideoGallery.css';

export default function VideoGallery() {
    const [videos,setVideos] = useState([]);
    const [loading,setLoading] = useState(true);
    const [error,setError] = useState('');
    const [category,setCategory] = useState('all');
    const [active,setActive] = useState(null);

    useEffect(()=>{
        let live = true;
        supabase.from('gallery_videos')
            .select('*')
            .eq('published',true)
            .order('featured',{ascending:false})
            .order('sort_order',{ascending:false})
            .order('created_at',{ascending:false})
            .then(({data,error})=>{
                if(live) {
                    setVideos(data||[]);
                    setError(error?'Videos are temporarily unavailable.':'');
                    setLoading(false);
                }
            });
        return ()=>{live=false;};
    },[]);

    const visible = videos.filter(v=>category==='all'||v.category===category);

    return <>
        <div className="site-container ssm-gallery-filters">
            {[['all','All videos'],...VIDEO_CATEGORIES].map(([key,label])=>
                <button key={key} aria-pressed={category===key}
                    onClick={()=>{setCategory(key);setActive(null);}}>
                    {label}
                </button>
            )}
        </div>
        <section className="site-container ssm-video-grid" aria-label="Video gallery">
            {loading?<p>Loading videos...</p>:
            error?<p role="alert">{error}</p>:
            !visible.length?<p>No videos in this category yet.</p>:
            visible.map(v=>
                <article key={v.id} className="ssm-video-card">
                    {active===v.id?
                        <iframe title={v.title}
                            src={`https://www.youtube-nocookie.com/embed/${v.youtube_id}`}
                            allow="encrypted-media; picture-in-picture; fullscreen"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allowFullScreen/>:
                        <button className="ssm-video-preview"
                            onClick={()=>{setActive(v.id);void trackAnalytics('video_open');}}
                            aria-label={`Load video: ${v.title}`}>
                            <img src={thumbnail(v.youtube_id)} alt="" loading="lazy"/>
                            <span>&#9654;</span>
                        </button>
                    }
                    <h3>{v.title}</h3>
                    {v.featured&&<small>FEATURED</small>}
                    {v.event_date&&<p>{v.event_date}</p>}
                    <p>{v.description}</p>
                    <a href={`https://www.youtube.com/watch?v=${v.youtube_id}`}
                        target="_blank" rel="noopener noreferrer">
                        Watch on YouTube
                    </a>
                </article>
            )}
        </section>
    </>;
}