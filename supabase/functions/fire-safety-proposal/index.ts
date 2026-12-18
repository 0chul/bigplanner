import { createClient } from 'npm:@supabase/supabase-js@2.99.2';
import { Buffer } from 'node:buffer';
import { handleProposal, type Dependencies } from './handler.ts';

const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const encoder = new TextEncoder();
const ipKey = await crypto.subtle.importKey(
  'raw', encoder.encode(serviceKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
);

const deps: Dependencies = {
  key: Deno.env.get('RESEND_API_KEY')?.trim() ?? '',
  sender: Deno.env.get('RESEND_FROM_EMAIL')?.trim() || 'proposal@bigplanner.co.kr',
  post: fetch,
  async submit(lead, ip) {
    const digest = await crypto.subtle.sign('HMAC', ipKey, encoder.encode('proposal:' + ip));
    const { data, error } = await db.rpc('request_fire_proposal', {
      p_company: lead.company, p_name: lead.name, p_email: lead.email,
      p_path: lead.path, p_hash: Buffer.from(digest).toString('hex'),
    });
    if (error) throw Error('Registration failed');
    return data;
  },
  async claim(token) {
    const { data, error } = await db.rpc('claim_fire_proposal', { p_token: token }).maybeSingle();
    if (error) throw Error('Claim failed');
    return data as { id: string; email: string; attempts: number } | null;
  },
  async attachment() {
    const { data, error } = await db.storage.from('fire-safety-proposals').download('proposal-v1.pdf');
    if (error || !data) throw Error('PDF unavailable');
    return data.arrayBuffer();
  },
  async finish(job, state, receipt) {
    const blocked = state === 'blocked';
    const retryMinutes = blocked ? 30 : [5, 15, 60, 180, 360, 360][job.attempts - 1] ?? 360;
    const { error } = await db.from('fire_safety_proposal_requests')
      .update({
        delivery_status: blocked ? 'pending' : state,
        ...(blocked ? { attempts: 0, first_attempt_at: null } : {}),
        sent_at: state === 'sent' ? new Date().toISOString() : null,
        provider_id: receipt ?? null,
        next_attempt_at: new Date(Date.now() + retryMinutes * 60_000).toISOString(),
      })
      .eq('id', job.id).eq('attempts', job.attempts).eq('delivery_status', 'sending');
    if (error) throw Error('Receipt update failed');
  },
};

Deno.serve(request => handleProposal(request, deps));
