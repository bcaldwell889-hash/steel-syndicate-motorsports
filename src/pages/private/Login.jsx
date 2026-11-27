
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice,setNotice]=useState('');
  async function reset(){if(!email.trim()){setError('Enter your email first.');return;}setLoading(true);setError('');setNotice('');try{const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+import.meta.env.BASE_URL});if(error)throw error;setNotice('If your account is eligible, a recovery email will be sent.');}catch(e){setError(e.message)}finally{setLoading(false)}}

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);
    setError('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    navigate('/hq');
  }

  return (
    <section className="page login-page">
      <div className="login-panel">
        <div className="eyebrow">AUTHORIZED TEAM ACCESS</div>
        <h1>BUILD HQ</h1>
        <p>Sign in to manage the Fiesta ST #52 rally build.</p>

        <form onSubmit={handleLogin}>
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {error && <p className="login-error">{error}</p>}

          <button
            className="primary-button"
            type="submit"
            disabled={loading}
          >
            {loading ? 'SIGNING IN...' : 'SIGN IN'}
          </button>
        </form>
        <button type="button" disabled={loading} onClick={reset}>FORGOT PASSWORD</button>
        {notice&&<p role="status">{notice}</p>}
      </div>
    </section>
  );
}
