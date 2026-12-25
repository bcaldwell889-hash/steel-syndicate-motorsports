import AnalyticsTracker, { AnalyticsPreference } from './components/AnalyticsTracker';
import Paddock, { FeaturedQuotes } from './components/Paddock';
import { Link, HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Menu, X, Wrench, Flag, Gauge, CalendarDays } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { photoUrl } from './lib/gallery';
import './App.css';
import Login from './pages/private/Login';
import AuthSetup from './pages/private/AuthSetup';
import ProtectedRoute from './components/layout/ProtectedRoute';
import BuildDashboard from './pages/private/BuildDashboard';
import PublicGallery from './components/PublicGallery';
import PublicJournal from './components/PublicJournal';
import PublicCrew from './components/PublicCrew';
import DynamicHome, {useHomepageSettings, formatTarget} from './components/DynamicHome';
import './pages/private/PhotoManager.css';

const asset = (name) => `${import.meta.env.BASE_URL}images/${name}`;
const photos = {
  hero: asset('fiesta-dust.png'),
  corner: asset('fiesta-corner.png'),
  side: asset('fiesta-side.png'),
  action: asset('fiesta-action.png'),
};

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const links = [ ['/', 'HOME'], ['/build', 'THE BUILD'], ['/competition', 'GALLERY'], ['/paddock', 'THE PADDOCK'], ['/about', 'ABOUT'], ['/hq', 'BUILD HQ'] ];
  return <header className="site-header">
    <Link className="brand" to="/" onClick={() => setMenuOpen(false)} aria-label="Steel Syndicate Motorsports home">
      <span className="brand-mark">52</span>
      <span className="brand-name">STEEL SYNDICATE <strong>MOTORSPORTS</strong></span>
    </Link>
    <button className="mobile-menu-button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={23}/> : <Menu size={23}/>}</button>
    <nav className={menuOpen ? 'open' : ''} aria-label="Main navigation">
      {links.map(([path, name]) => <Link key={path} to={path} className={location.pathname === path ? 'active' : ''} onClick={() => setMenuOpen(false)}>{name}</Link>)}
    </nav>
  </header>;
}

function SectionHeading({ index, kicker, title, description }) {
  return <div className="section-heading"><div className="section-index">{index} / {kicker}</div><h2>{title}</h2>{description && <p>{description}</p>}</div>;
}

function Home() {
  const settings = useHomepageSettings();
  const [hero, setHero] = useState(photos.hero);
  useEffect(() => {
    let active = true;
    async function loadHero() {
      const { data, error } = await supabase.from('gallery_photos')
        .select('storage_path').eq('is_featured', true).maybeSingle();
      if (!active || error || !data) return;
      const url = photoUrl(data.storage_path);
      const image = new Image();
      image.onload = () => { if (active) setHero(url); };
      image.src = url;
    }
    loadHero();
    return () => { active = false; };
  }, []);
  return <main>
    <section className="home-hero" style={{ '--hero-image': `url("${hero}")` }}>
      <div className="hero-overlay" />
      <div className="hero-content site-container">
        <div className="hero-eyebrow"><span className="orange-rule"/> 2016 FORD FIESTA ST <span className="hero-dot">/</span> ARA LIMITED 2WD PROJECT</div>
        <h1>FROM<br/><em>RALLYCROSS</em><br/>TO STAGE RALLY<span className="orange-period">.</span></h1>
        <p>A grassroots Fiesta ST build. Rallycross experience, garage fabrication, and a target: get the car ready for its first stage rally.</p>
        <div className="hero-actions"><Link className="button-orange" to="/build">EXPLORE THE BUILD <ArrowUpRight size={19}/></Link><Link className="button-quiet" to="/competition">VIEW GALLERY <ArrowRight size={17}/></Link></div>
      </div>
      <div className="hero-bottom site-container"><span>STEEL SYNDICATE MOTORSPORTS</span><span>CAR #52 · BUILD IN PROGRESS</span></div>
    </section>
    <DynamicHome settings={settings}/>
    <FeaturedQuotes/>
    <section className="intro-section site-container">
      <div className="intro-title"><span className="section-index">01 / THE PROJECT</span><h2>ONE CAR.<br/><span>ONE OBJECTIVE.</span></h2></div>
      <div className="intro-copy"><p>Steel Syndicate Motorsports is a small, hands-on effort to take a 2016 Ford Fiesta ST from local rallycross to American Rally Association stage rally competition.</p><p>Most of the work happens in the garage, with help from family and friends. This site tracks the build, the decisions, and what actually happens along the way.</p><Link className="text-link" to="/about">MORE ABOUT THE PROJECT <ArrowUpRight size={17}/></Link></div>
    </section>
    <section className="feature-photo"><img src={photos.side} alt="Ford Fiesta ST competing on a dirt rallycross course" loading="lazy"/><div className="feature-photo-caption site-container"><span>RALLYCROSS / THE STARTING POINT</span><span>FIESTA ST · PRE-STAGE-RALLY BUILD</span></div></section>
    <section className="work-section site-container"><SectionHeading index="02" kicker="IN THE GARAGE" title="THE BUILD" description="A practical look at what it takes to prepare a street-based hatchback for stage rally."/><div className="work-grid">
      <article className="work-card"><div className="work-number">01</div><Wrench size={27}/><h3>FABRICATION</h3><p>Interior teardown, cage planning, mounting hardware, and the work that doesn't show up in race photos.</p></article>
      <article className="work-card"><div className="work-number">02</div><Gauge size={27}/><h3>PREPARATION</h3><p>Safety equipment, reliability, suspension, and the practical decisions behind the build.</p></article>
      <article className="work-card"><div className="work-number">03</div><Flag size={27}/><h3>THE TARGET</h3><p>ARA Limited 2WD. Build completion target: {formatTarget(settings.target_date)}. Competition comes after the car is ready.</p></article>
    </div><Link className="button-outline" to="/build">VIEW BUILD DETAILS <ArrowUpRight size={18}/></Link></section>
    <section className="image-split"><div className="split-image"><img src={photos.corner} alt="Fiesta ST kicking up dust while turning at rallycross" loading="lazy"/></div><div className="split-copy"><span className="section-index">03 / ON THE DIRT</span><h2>IT STARTED<br/>WITH <span>RALLYCROSS.</span></h2><p>The Fiesta has already spent time on dirt. Rallycross is where we learn what works, what breaks, and what needs attention before the move to stage rally.</p><Link className="text-link" to="/competition">SEE THE GALLERY <ArrowUpRight size={17}/></Link></div></section>
    <section className="closing-cta site-container"><span className="section-index">FOLLOW THE PROJECT</span><h2>THE CAR ISN'T FINISHED.<br/><span>THAT'S THE POINT.</span></h2><Link className="button-orange" to="/build">SEE THE BUILD <ArrowUpRight size={19}/></Link></section>
  </main>;
}

const buildStages = [
  ['01','STRIP & MEASURE','Interior teardown and 3D scanning to plan the safety structure.'],
  ['02','ROLL CAGE','CAD, fabrication, welding, and inspection.'],
  ['03','SAFETY SYSTEMS','Seats, harnesses, fire protection, electrical disconnect, and related hardware.'],
  ['04','SHAKEDOWN','Systems checks, testing, and resolving issues before competition.'],
];
function Build() {
  const settings = useHomepageSettings();
  return <main className="subpage"><section className="subpage-hero site-container"><span className="section-index">THE PROJECT / CAR #52</span><h1>THE <span>BUILD.</span></h1><p>2016 Ford Fiesta ST → ARA Limited 2WD. Work in progress, with a {formatTarget(settings.target_date)} build-completion target.</p></section><div className="subpage-wide-image"><img src={photos.action} alt="Ford Fiesta ST on a rallycross course"/></div><section className="site-container page-section"><SectionHeading index="01" kicker="BUILD PLAN" title="THE WORK AHEAD" description="The main workstreams involved in preparing the car for stage rally. These are project areas, not claims of completion."/><div className="stage-list">{buildStages.map(([number,title,desc]) => <div className="stage-row" key={number}><span>{number}</span><h3>{title}</h3><p>{desc}</p></div>)}</div></section><PublicJournal /><section className="page-bottom site-container"><Link to="/" className="text-link">BACK TO HOME <ArrowUpRight size={17}/></Link></section></main>;
}
function Competition() { return <main className="subpage"><section className="subpage-hero site-container"><span className="section-index">DIRT / EXPERIENCE / DEVELOPMENT</span><h1>MEDIA <span>GALLERY.</span></h1><p>Rallycross, fabrication, and progress on the Fiesta ST stage rally build.</p></section><PublicGallery /><section className="page-bottom site-container"><p>The planned stage rally car number is #52. Older photographs show the car as #73.</p></section></main>; }
function About() { return <main className="subpage"><section className="subpage-hero site-container"><span className="section-index">ABOUT / STEEL SYNDICATE MOTORSPORTS</span><h1>THE <span>PROJECT.</span></h1><p>A driver, a Fiesta ST, and a few friends working toward stage rally.</p></section><section className="site-container about-layout"><div><span className="section-index">THE SETUP</span><h2>SMALL OPERATION.<br/>SERIOUS PROJECT.</h2></div><div><p>Steel Syndicate Motorsports is the name behind a grassroots rally build centered on a 2016 Ford Fiesta ST. The goal is to prepare the car for ARA Limited 2WD competition.</p><p>The work is primarily hands-on, with help from friends and family. My brother is the Crew Chief. For now, the focus is getting the car built correctly and making it to the first stage rally.</p><Link to="/build" className="text-link">FOLLOW THE BUILD <ArrowUpRight size={17}/></Link></div></section><PublicCrew /></main>; }
function App() {
 const [authNotice, setAuthNotice] = useState('');
 const [authLink, setAuthLink] = useState(() => {
   const q = new URLSearchParams(window.location.search);
   const h = new URLSearchParams(window.location.hash.slice(1));
   const get = key => q.get(key) || h.get(key);
   const link = {token:get('token_hash'), type:get('type'), error:get('error_description') || get('error'), access:get('access_token'), refresh:get('refresh_token')};
   return link.token || link.error || link.access || ['invite','recovery'].includes(link.type) ? link : null;
 });
 if(authLink) return <AuthSetup link={authLink} onDone={(saved=false)=>{window.history.replaceState(null,'',window.location.pathname+'#/login');setAuthNotice(saved?'Password saved successfully. Sign in with your new password.':'');setAuthLink(null);}}/>;
 return <HashRouter><div className="public-site"><AnalyticsTracker/><SiteHeader/><Routes><Route path="/" element={<Home/>}/><Route path="/build" element={<Build/>}/><Route path="/competition" element={<Competition/>}/><Route path="/paddock" element={<Paddock/>}/><Route path="/about" element={<About/>}/><Route path="/login" element={<Login initialNotice={authNotice} onNoticeConsumed={()=>setAuthNotice('')}/> }/><Route path="/hq/*" element={<ProtectedRoute><BuildDashboard/></ProtectedRoute>}/></Routes><footer className="site-footer"><div className="site-container footer-inner"><span>© {new Date().getFullYear()} STEEL SYNDICATE MOTORSPORTS</span><span>2016 FIESTA ST / CAR #52 / ARA LIMITED 2WD PROJECT</span><AnalyticsPreference/></div></footer></div></HashRouter>; }
export default App;

