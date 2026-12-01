import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});
class RequestError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
function check<T>(result: { data: T; error: unknown }, operation: string): T {
  if (result.error) {
    console.error('crew-admin operation failed:', operation);
    throw new RequestError(`Unable to ${operation}. Check account state before retrying.`, 500);
  }
  return result.data;
}
const actions = ['list', 'link', 'invite', 'resend', 'reset', 'revoke', 'enable', 'role'];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const redirect = 'https://steelsyndicatemotorsports.com/';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const token = req.headers.get('Authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
    if (!token) return reply({ error: 'Unauthorized' }, 401);
    const url = Deno.env.get('SUPABASE_URL')!;
    const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error } = await db.auth.getUser(token);
    if (error || !user) return reply({ error: 'Unauthorized' }, 401);
    const actor = check(await db.from('team_members').select('role,active')
      .eq('user_id', user.id).maybeSingle(), 'verify administrator access');
    if (actor?.role !== 'admin' || !actor.active) return reply({ error: 'Forbidden' }, 403);

    let body;
    try { body = await req.json(); } catch { throw new RequestError('Invalid JSON'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new RequestError('Invalid request');
    const { action, crew_id, role } = body;
    if (typeof action !== 'string' || !actions.includes(action)) throw new RequestError('Invalid action');
    if (action === 'list') return reply({ accounts: check(await db.from('crew_accounts')
      .select('*,team_members(role,active)'), 'list accounts') });
    if (typeof crew_id !== 'string' || !uuid.test(crew_id)) throw new RequestError('Invalid crew ID');
    if (['invite', 'role'].includes(action) && !['helper', 'crew_chief'].includes(role)) {
      throw new RequestError('Invalid role');
    }
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (['link', 'invite'].includes(action) && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      throw new RequestError('Valid email required');
    }
    const crew = check(await db.from('crew_profiles').select('id,name').eq('id', crew_id).maybeSingle(), 'find crew profile');
    if (!crew) throw new RequestError('Crew profile not found', 404);
    const existing = check(await db.from('crew_accounts').select('*').eq('crew_id', crew_id).maybeSingle(), 'find linked account');
    let target = existing?.user_id;
    if (action === 'link') {
      if (existing) throw new RequestError('Already linked', 409);
      let found;
      for (let page = 1; page <= 100; page++) {
        const { users } = check(await db.auth.admin.listUsers({ page, perPage: 100 }), 'search accounts');
        found = users.find(u => u.email?.toLowerCase() === email);
        if (found || users.length < 100) break;
      }
      if (!found) throw new RequestError('Existing account not found');
      target = found.id;
      const member = check(await db.from('team_members').select('role,active').eq('user_id', target).maybeSingle(), 'verify membership');
      if (!member?.active) throw new RequestError('Only existing active HQ accounts can be linked');
      check(await db.from('crew_accounts').insert({ crew_id, user_id: target, email: found.email }), 'link account');
    } else if (action === 'invite') {
      if (existing) throw new RequestError('Already linked', 409);
      const invited = check(await db.auth.admin.inviteUserByEmail(email, { redirectTo: redirect }), 'send invitation');
      target = invited.user.id;
      // Insert inactive first. Never deactivate or delete a pre-existing membership on failure.
      check(await db.from('team_members').insert({ user_id: target, display_name: crew.name, role, active: false }), 'create inactive membership');
      try {
        check(await db.from('crew_accounts').insert({ crew_id, user_id: target, email }), 'link invited account');
        const activated = check(await db.from('team_members').update({ active: true }).eq('user_id', target)
          .eq('role', role).eq('active', false).select('user_id').maybeSingle(), 'activate invited account');
        if (!activated) throw new Error('Membership changed during invitation');
      } catch {
        console.error('Invitation provisioning incomplete; administrator reconciliation required', target);
        throw new RequestError('Invitation sent, but HQ setup may be incomplete. Check the linked account and membership before retrying.', 500);
      }
    } else {
      if (!target) throw new RequestError('Invalid target');
      const member = check(await db.from('team_members').select('role,active').eq('user_id', target).single(), 'find membership');
      if (action === 'resend' || action === 'reset') {
        if (!member.active) throw new RequestError('Restore access first');
        const account = check(await db.auth.admin.getUserById(target), 'find authentication account').user;
        if (!account?.email) throw new RequestError('No account email');
        if (action === 'resend' && !account.email_confirmed_at) {
          check(await db.auth.admin.inviteUserByEmail(account.email, { redirectTo: redirect }), 'resend invitation');
        } else {
          const mail = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
          check(await mail.auth.resetPasswordForEmail(account.email, { redirectTo: redirect }), 'send password reset');
        }
      } else {
        if (target === user.id || member.role === 'admin') throw new RequestError('Administrator protected', 403);
        const patch = action === 'role' ? { role } : { active: action === 'enable' };
        const changed = check(await db.from('team_members').update(patch).eq('user_id', target)
          .neq('role', 'admin').select('user_id').maybeSingle(), 'update membership');
        if (!changed) throw new RequestError('Membership changed or administrator protected', 409);
      }
    }
    // An audit failure must not misrepresent an already completed action as failed.
    try {
      const audit = await db.from('account_audit_log').insert({ actor: user.id, target, action });
      if (audit.error) throw new Error('Audit insert failed');
    } catch {
      console.error('Account action completed but audit failed', { actor: user.id, target, action });
      return reply({ ok: true, warning: 'Action completed, but audit logging failed.' });
    }
    return reply({ ok: true });
  } catch (e) {
    if (e instanceof RequestError) return reply({ error: e.message }, e.status);
    console.error('Unexpected crew-admin failure');
    return reply({ error: 'Request failed. Check account state before retrying.' }, 500);
  }
});
