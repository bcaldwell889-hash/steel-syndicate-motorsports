import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import './AuthSetup.css';

export default function Login({initialNotice='', onNoticeConsumed}) {
  const navigate = useNavigate();
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [error,setError] = useState('');
  const [notice,setNotice] = useState(initialNotice);
  const [busy,setBusy] = useState('');
  useEffect(()=>{if(initialNotice) onNoticeConsumed?.();},[initialNotice,onNoticeConsumed]);
  async function reset(){
    setError('');setNotice('');
    if(!email.trim() || !document.getElementById('login-email').checkValidity()){
      setError('Enter a valid email address first.');return;
    }
    setBusy('reset');
    try {
      const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+import.meta.env.BASE_URL});
      if(error)throw error;
      setNotice('If your account is eligible, a recovery email will be sent. Check your inbox and spam folder.');
    }catch(e){setError(e.message)}finally{setBusy('')}
  }
  async function handleLogin(event){
    event.preventDefault();setBusy('login');setError('');setNotice('');
    try{
      const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
      if(error)throw error;
      navigate('/hq',{replace:true});
    }catch(e){setError(e.message)}finally{setBusy('')}
  }
  return <main className="ssm-auth ssm-login"><section className="ssm-auth-card">
    <div className="ssm-auth-brand">52 / STEEL SYNDICATE MOTORSPORTS</div>
    <h1>BUILD HQ</h1><p>Authorized crew access. Sign in to manage the Fiesta ST #52 rally build.</p>
    {notice&&<p className="ssm-auth-notice" role="status">{notice}</p>}
    <form onSubmit={handleLogin}>
      <label htmlFor="login-email">Email</label>
      <input id="login-email" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/>
      <label htmlFor="login-password">Password</label>
      <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/>
      {error&&<p className="ssm-auth-error" role="alert">{error}</p>}
      <button type="submit" disabled={!!busy}>{busy==='login'?'SIGNING IN…':'SIGN IN'}</button>
    </form>
    <button className="ssm-auth-secondary" type="button" disabled={!!busy} onClick={reset}>{busy==='reset'?'SENDING…':'FORGOT PASSWORD'}</button>
  </section></main>;
}
