import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, ListChecks, CalendarDays, ShieldCheck, Wallet, Camera, ImagePlus, Users, LogOut, Settings, Menu, X } from 'lucide-react';

const links = [
  {to:'/hq/paddock',text:'Paddock Moderation',Icon:Users},
  {to:'/hq/logbook',text:'Vehicle Logbook',Icon:ListChecks},
  {to:'/hq/events',text:'Competition',Icon:CalendarDays},
  {to:'/hq/inventory',text:'Service Inventory',Icon:Wallet},
  { to: '/hq', end: true, text: 'Overview', Icon: LayoutDashboard },
  { to: '/hq/tasks', text: 'Build Tasks', Icon: ListChecks },
  { to: '/hq/timeline', text: 'Timeline', Icon: CalendarDays },
  { to: '/hq/compliance', text: 'Compliance', Icon: ShieldCheck },
  { to: '/hq/parts', text: 'Parts & Budget', Icon: Wallet },
  { to: '/hq/analytics', text: 'Visitor Analytics', Icon: LayoutDashboard },
  { to: '/hq/videos', text: 'Video Manager', Icon: Camera },
  { to: '/hq/photos', text: 'Photo Manager', Icon: ImagePlus },
  { to: '/hq/journal', text: 'Build Journal', Icon: Camera },
  { to: '/hq/homepage', text: 'Homepage Settings', Icon: Settings },
  { to: '/hq/team', text: 'Team', Icon: Users },
];

export default function BuildHQSidebar({ onSignOut, role }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname]);
  return (
    <aside className={`hq-sidebar${open ? " hq-menu-open" : ""}`}>
      <div className="hq-sidebar-brand"><strong>SSM <span>#52</span></strong><small>BUILD HQ</small></div>
      <button type="button" className="hq-mobile-toggle" aria-expanded={open} aria-controls="hq-mobile-navigation" onClick={() => setOpen(v => !v)}>{open ? <X size={22}/> : <Menu size={22}/>} {open ? "Close menu" : "Build HQ menu"}</button>
      <nav id="hq-mobile-navigation" className="hq-sidebar-nav" aria-label="Build HQ navigation">
        {links.filter(l => !['/hq/paddock','/hq/videos','/hq/analytics'].includes(l.to) || role === 'admin').map(({to,end,text,Icon}) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({isActive}) => `hq-nav-link${isActive ? ' active' : ''}`}>
            <Icon size={18} aria-hidden="true" /><span>{text}</span>
          </NavLink>
        ))}
      </nav>
      <button type="button" className="hq-sidebar-signout" onClick={onSignOut}><LogOut size={17}/> Sign out</button>
    </aside>
  );
}
