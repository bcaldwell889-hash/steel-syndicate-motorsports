import {supabase} from './supabase';

export const PUBLIC_PAGES = ['/','/build','/competition','/paddock','/about'];
const EVENTS = ['page_view','heartbeat','video_open','paddock_submit'];
const OPT_OUT = 'ssm.analytics.off';
const BROWSER = 'ssm.analytics.browser';
const SESSION = 'ssm.analytics.session';
const MINUTE = 60000;
const DAYS90 = 90*24*60*MINUTE;

export function browserPrivacy() {
    return navigator.globalPrivacyControl === true ||
        [navigator.doNotTrack,window.doNotTrack].includes('1') ||
        navigator.doNotTrack === 'yes';
}

export function analyticsEnabled() {
    try {
        return !browserPrivacy() && localStorage.getItem(OPT_OUT)!=='1';
    } catch {
        return false;
    }
}

export function setAnalyticsEnabled(enabled) {
    try {
        if(enabled) localStorage.removeItem(OPT_OUT);
        else {
            localStorage.setItem(OPT_OUT,'1');
            localStorage.removeItem(BROWSER);
            localStorage.removeItem(SESSION);
        }
    } catch {}
    return analyticsEnabled();
}

function read(key) {
    try {
        return JSON.parse(localStorage.getItem(key)||'null');
    } catch {
        return null;
    }
}

function identity() {
    const now=Date.now();
    let browser=read(BROWSER);
    if(!browser?.id || !browser.created || now-browser.created>=DAYS90) {
        browser={id:crypto.randomUUID(),created:now};
        localStorage.setItem(BROWSER,JSON.stringify(browser));
    }

    let session=read(SESSION);
    const fresh=!session?.id || session.visitor!==browser.id ||
        !session.last || now-session.last>=30*MINUTE;

    if(fresh) {
        session={id:crypto.randomUUID(),visitor:browser.id,last:now};
    }

    session.last=now;
    localStorage.setItem(SESSION,JSON.stringify(session));

    return {visitor:browser.id,session:session.id,fresh};
}

function source() {
    try {
        if(!document.referrer) return 'direct';
        const url=new URL(document.referrer);
        if(!['http:','https:'].includes(url.protocol)) return 'direct';

        const host=url.hostname.replace(/^www\./,'').toLowerCase();

        if(url.hostname===location.hostname) return 'direct';

        return /^[a-z0-9.-]{1,128}$/.test(host) &&
            /\.[a-z]{2,}$/.test(host) ? host : 'other';
    } catch {
        return 'direct';
    }
}

function device() {
    const ua=navigator.userAgent||'';

    if(/iPad|Tablet/i.test(ua) ||
       (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
       (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1))
        return 'tablet';

    if(/Mobi|iPhone|Android/i.test(ua)) return 'mobile';

    return 'desktop';
}

export function publicPath() {
    return location.hash.slice(1).split('?')[0]||'/';
}

export async function trackAnalytics(event,path=publicPath()) {
    if(!EVENTS.includes(event) ||
       !PUBLIC_PAGES.includes(path) ||
       !analyticsEnabled()) return;

    try {
        const ids=identity();

        const {error}=await supabase.rpc('record_site_analytics',{
            p_visitor_id:ids.visitor,
            p_session_id:ids.session,
            p_event:event==='heartbeat' && ids.fresh?'page_view':event,
            p_page:path,
            p_referrer:source(),
            p_device:device()
        });

        if(error && import.meta.env.DEV)
            console.warn('Analytics:',error.message);

    } catch(err) {
        if(import.meta.env.DEV)
            console.warn('Analytics:',err.message);
    }
}