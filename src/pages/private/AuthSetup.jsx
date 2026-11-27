import {useState} from 'react';
import {supabase} from '../../lib/supabase';
import './AuthSetup.css';
export default function AuthSetup({link,onDone}) {
 const valid = ['invite','recovery'].includes(link.type) && (link.token || (link.access && link.refresh));
 const [stage,setStage]=useState(!link.error && valid?'verify':'error');
 const [message,setMessage]=useState(link.error || '');
 const [password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false);
 async function verify(){
  setBusy(true);setMessage('');
  try {
   const {data,error}=link.token ? await supabase.auth.verifyOtp({token_hash:link.token,type:link.type}) : await supabase.auth.setSession({access_token:link.access,refresh_token:link.refresh});
   if(error) throw error;
   if(!data.session) throw Error('No authenticated session was returned.');
   window.history.replaceState(null,'',window.location.pathname+'#/');
   setStage('password');
  } catch(e){setMessage(e.message);setStage('error')} finally{setBusy(false)}
 }
 async function save(e){
  e.preventDefault();setMessage('');
  if(password.length<12 || password!==confirm){setMessage('Use at least 12 characters and matching passwords.');return;}
  setBusy(true);
  try {const {error}=await supabase.auth.updateUser({password});if(error)throw error;setStage('done');
   setPassword('');setConfirm('');
   const {error:signOutError}=await supabase.auth.signOut({scope:'local'});
   if(signOutError) throw Error('Password saved, but sign-out failed. Use Return to Login to retry.');
   onDone(true);}
  catch(e){setMessage(e.message)}finally{setBusy(false)}
 }
 async function exit(){
  setBusy(true);
  try {if(stage==='password'||stage==='done') {const {error}=await supabase.auth.signOut({scope:'local'});if(error)throw error;} onDone(stage==='done');}
  catch(e){setMessage(e.message);setBusy(false)}
 }
 return <main className="ssm-auth"><section className="ssm-auth-card"><div className="ssm-auth-brand">52 / STEEL SYNDICATE MOTORSPORTS</div><h1>{({verify:'CONFIRM ACCESS',password:'SET PASSWORD',done:'PASSWORD SAVED',error:'REQUEST A NEW LINK'})[stage]}</h1>
 {stage==='verify'?<><p>Confirm your email to securely set your password.</p><button disabled={busy} onClick={verify}>{busy?'VERIFYING…':'CONTINUE'}</button></>:stage==='password'?<form onSubmit={save}><label htmlFor="new-password">New password (12 characters minimum)</label><input id="new-password" type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e=>setPassword(e.target.value)}/><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={12} required value={confirm} onChange={e=>setConfirm(e.target.value)}/><button disabled={busy}>{busy?'SAVING…':'SET PASSWORD'}</button></form>:stage==='done'?<p>Your password has been saved. Return to login to sign in.</p>:<p>This link is invalid or expired. Return to login and request a fresh password recovery email, or contact your administrator.</p>}
 {message&&<p role="alert" className="ssm-auth-error">{message}</p>}
 <button className="ssm-auth-secondary" disabled={busy} onClick={exit}>RETURN TO LOGIN</button></section></main>;
}
