import {useEffect,useRef,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {
    PUBLIC_PAGES,
    analyticsEnabled,
    browserPrivacy,
    setAnalyticsEnabled,
    trackAnalytics
} from '../lib/analytics';

export default function AnalyticsTracker() {
    const {pathname}=useLocation();
    const previous=useRef(null);

    useEffect(()=>{
        if(!PUBLIC_PAGES.includes(pathname)) {
            previous.current=null;
            return;
        }

        if(previous.current!==pathname) {
            previous.current=pathname;
            void trackAnalytics('page_view',pathname);
        }

        let lastActivity=Date.now();
        const activity=()=>{lastActivity=Date.now();};
        const events=['pointerdown','keydown','scroll','touchstart'];

        events.forEach(name=>
            window.addEventListener(name,activity,{passive:true})
        );

        const visibility=()=>{
            if(!document.hidden) activity();
        };

        document.addEventListener('visibilitychange',visibility);

        const timer=setInterval(()=>{
            if(!document.hidden && Date.now()-lastActivity<90000)
                void trackAnalytics('heartbeat',pathname);
        },30000);

        return ()=>{
            clearInterval(timer);
            events.forEach(name=>window.removeEventListener(name,activity));
            document.removeEventListener('visibilitychange',visibility);
        };
    },[pathname]);

    return null;
}

export function AnalyticsPreference() {
    const [enabled,setEnabled]=useState(analyticsEnabled);
    const privacy=browserPrivacy();

    return <button type="button"
        style={{
            background:'transparent',
            border:0,
            color:'inherit',
            font:'inherit',
            textDecoration:'underline',
            cursor:privacy?'default':'pointer'
        }}
        disabled={privacy}
        aria-pressed={enabled}
        title="Anonymous traffic measurement. Toggle to opt out."
        onClick={()=>setEnabled(setAnalyticsEnabled(!enabled))}>
        {privacy?'Analytics off (browser preference)':
            enabled?'Analytics on - opt out':'Analytics off - opt in'}
    </button>;
}