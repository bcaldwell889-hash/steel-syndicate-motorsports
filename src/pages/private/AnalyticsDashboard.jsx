import {useEffect,useState} from 'react';
import {supabase} from '../../lib/supabase';
import './AnalyticsDashboard.css';

const pageLabels={
    '/':'Homepage',
    '/build':'The Build',
    '/competition':'Gallery',
    '/paddock':'The Paddock',
    '/about':'About'
};

const number=n=>Number(n||0).toLocaleString();

function duration(n) {
    const s=Math.round(Number(n||0));
    return Math.floor(s/60)+'m '+String(s%60).padStart(2,'0')+'s';
}

function Breakdown({title,rows=[],label=x=>x}) {
    const max=Math.max(1,...rows.map(r=>Number(r.count)));

    return <section className="hq-panel ssma-panel">
        <h2>{title}</h2>

        {!rows.length?<p>No data yet.</p>:rows.map(r=>
            <div className="ssma-row" key={r.label}>
                <div>
                    <span>{label(r.label)}</span>
                    <strong>{number(r.count)}</strong>
                </div>
                <div className="ssma-track">
                    <i style={{width:(100*r.count/max)+'%'}}/>
                </div>
            </div>
        )}
    </section>;
}

export default function AnalyticsDashboard() {
    const [days,setDays]=useState(30);
    const [refresh,setRefresh]=useState(0);
    const [data,setData]=useState(null);
    const [loading,setLoading]=useState(true);
    const [error,setError]=useState('');

    useEffect(()=>{
        let live=true;
        setLoading(true);
        setData(null);
        setError('');

        (async()=>{
            try {
                const r=await supabase.rpc('get_site_analytics',{p_days:days});
                if(r.error) throw r.error;
                if(live) setData(r.data);
            } catch(e) {
                if(live) setError(e.message||'Analytics unavailable.');
            } finally {
                if(live) setLoading(false);
            }
        })();

        return()=>{live=false;};
    },[days,refresh]);

    const stats=data?.stats;
    const daily=data?.daily||[];
    const max=Math.max(1,...daily.map(d=>Number(d.views)));

    return <div className="ssma">

        <div className="ssma-tools">
            <label>Reporting period
                <select value={days} onChange={e=>setDays(Number(e.target.value))}>
                    {[7,30,90].map(n=>
                        <option key={n} value={n}>Last {n} days</option>
                    )}
                </select>
            </label>
            <button type="button" onClick={()=>setRefresh(n=>n+1)}>Refresh</button>
        </div>

        {loading&&<p role="status">Loading analytics...</p>}
        {error&&<p className="hq-error" role="alert">{error}</p>}

        {stats&&<>
            <div className="ssma-stats">
                {[
                    ['Unique browsers',number(stats.visitors)],
                    ['Page views',number(stats.views)],
                    ['Sessions',number(stats.sessions)],
                    ['Avg. observed session',duration(stats.avg_seconds)],
                    ['Returning browsers',number(stats.returning)],
                    ['New browsers',number(stats.visitors-stats.returning)]
                ].map(([label,value])=>
                    <div className="hq-panel ssma-stat" key={label}>
                        <span>{label}</span>
                        <strong>{value}</strong>
                    </div>
                )}
            </div>

            <section className="hq-panel ssma-panel">
                <h2>DAILY TRAFFIC</h2>

                <div className="ssma-chart" role="img"
                    aria-label="Daily page views. Exact values are in the table below.">

                    {daily.map(d=>
                        <div className="ssma-bar-group" key={d.date}
                            title={d.date+': '+d.views+' views, '+d.visitors+' browsers'}>
                            <i style={{height:(100*d.views/max)+'%'}}/>
                        </div>
                    )}
                </div>

                <div className="ssma-axis">
                    <span>{daily[0]?.date}</span>
                    <span>{daily.at(-1)?.date}</span>
                </div>

                <details>
                    <summary>Daily traffic details</summary>

                    <div className="ssma-table-wrap">
                        <table>
                            <thead>
                                <tr><th>Date (UTC)</th><th>Browsers</th><th>Page views</th></tr>
                            </thead>
                            <tbody>
                                {[...daily].reverse().map(d=>
                                    <tr key={d.date}>
                                        <td>{d.date}</td>
                                        <td>{number(d.visitors)}</td>
                                        <td>{number(d.views)}</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </details>
            </section>

            <div className="ssma-grid">
                <Breakdown title="MOST VISITED PAGES"
                    rows={data.pages} label={p=>pageLabels[p]||p}/>

                <Breakdown title="TRAFFIC SOURCES (SESSIONS)"
                    rows={data.sources} label={s=>s==='direct'?'Direct / unknown':s}/>

                <Breakdown title="DEVICE TYPES (SESSIONS)" rows={data.devices}/>

                <section className="hq-panel ssma-panel">
                    <h2>COMMUNITY ENGAGEMENT</h2>
                    <div className="ssma-count">
                        <span>YouTube player opens</span>
                        <strong>{number(stats.video_opens)}</strong>
                    </div>
                    <div className="ssma-count">
                        <span>Paddock submissions</span>
                        <strong>{number(stats.paddock_submissions)}</strong>
                    </div>
                </section>
            </div>

            <p className="ssma-note">
                Traffic begins when tracking is installed.
                Dates are UTC. Visitors are pseudonymous browsers, not identified people.
                Returning browsers have more than one recorded session.
                Duration is estimated from visible-page activity.
                Video opens are not completed plays.
                Opted-out or blocked visits are not counted.
            </p>
        </>}
    </div>;
}