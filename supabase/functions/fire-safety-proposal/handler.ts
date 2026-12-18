import { Buffer } from 'node:buffer';

const approvedOrigins = new Set(['https://bigplanner.co.kr', 'https://www.bigplanner.co.kr']);
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const emailAddress = /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
export const pdfHash = 'd232cb00ab6ed79188e788c7364a0ce890e6bb1430f6a16b4d2f76fd26e2dee9';
export const pdfName = '빅플래너파트너스_방재실_AI_민원_도우미_기업제안서.pdf';

type Lead = { company: string; name: string; email: string; path: string };
type Job = { id: string; email: string; attempts: number };
type Outcome = 'sent' | 'pending' | 'failed';
export interface Dependencies {
  key: string;
  sender: string;
  submit(lead: Lead, ip: string): Promise<string | null>;
  claim(token: string): Promise<Job | null>;
  attachment(): Promise<ArrayBuffer>;
  finish(job: Job, state: Outcome | 'blocked', receipt?: string): Promise<void>;
  post: typeof fetch;
}

function validEmail(email: string) {
  const local = email.split('@')[0];
  return email.length <= 254 && local.length <= 64 && emailAddress.test(email)
    && !local.startsWith('.') && !local.endsWith('.') && !local.includes('..');
}

function parseLead(input: Record<string, unknown>): Lead | null {
  const field = (key: string) => typeof input[key] === 'string' ? input[key].trim() : '';
  const company = field('company_name');
  const name = field('contact_name');
  const email = field('email').toLowerCase();
  const path = input.source_path;
  if (!company || company.length > 120 || !name || name.length > 80 ||
    /[\x00-\x1f\x7f]/.test(company + name) || !validEmail(email) ||
    (path !== '/' && path !== '/fire-safety-ai') || input.website !== '' ||
    input.consent_granted !== true || input.consent_version !== 'proposal-v1') return null;
  return { company, name, email, path };
}

async function send(job: Job, deps: Dependencies) {
  const bytes = await deps.attachment();
  const digest = Buffer.from(await crypto.subtle.digest('SHA-256', bytes)).toString('hex');
  if (digest !== pdfHash) throw Error('Incorrect attachment');
  // Never interpolate applicant-controlled text into the subject, body, or filenames.
  const response = await deps.post('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + deps.key,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'fire-safety-proposal/' + job.id,
    },
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({
      from: '빅플래너파트너스 <' + deps.sender + '>',
      reply_to: 'bigplanner0799@gmail.com',
      to: [job.email],
      subject: '[빅플래너파트너스] 방재실 AI 민원 도우미 기업 도입 제안서',
      text: [
        '안녕하세요. 빅플래너파트너스입니다.',
        '홈페이지에서 신청하신 방재실 AI 민원 도우미 기업 도입 제안서를 PDF로 첨부했습니다.',
        '현장 적용이나 시연에 관해 궁금한 점이 있으시면 이 메일에 답장해 주세요.',
        '감사합니다.\n빅플래너파트너스 드림',
        '직접 신청하지 않으셨다면 이 메일을 삭제해 주세요.',
      ].join('\n\n'),
      attachments: [{ filename: pdfName, content: Buffer.from(bytes).toString('base64') }],
    }),
  });
  if (response.ok) {
    const { id } = await response.json();
    if (typeof id === 'string' && uuid.test(id)) return id;
  }
  // Do not persist provider responses, which may include personal information.
  if (response.status === 401 || response.status === 403) return false;
  if (response.status === 400 || response.status === 422) return null;
  throw Error('Delivery not confirmed');
}

async function deliver(token: string, deps: Dependencies): Promise<Outcome> {
  if (!deps.key || !validEmail(deps.sender)) return 'pending';
  const job = await deps.claim(token);
  if (!job) return 'pending';
  let outcome: Outcome;
  let receipt: string | null | false = null;
  try {
    receipt = await send(job, deps);
    outcome = receipt ? 'sent' : 'failed';
  } catch {
    outcome = job.attempts < 6 ? 'pending' : 'failed';
  }
  // A first-attempt authorization refusal cannot have delivered a message.
  // Preserve the original retry window if there was a prior ambiguous attempt.
  if (receipt === false && job.attempts === 1) {
    await deps.finish(job, 'blocked');
    return 'pending';
  }
  if (receipt === false && job.attempts < 6) outcome = 'pending';
  await deps.finish(job, outcome, receipt || undefined);
  return outcome;
}

export async function handleProposal(request: Request, deps: Dependencies) {
  const origin = request.headers.get('origin') ?? '';
  const allowed = approvedOrigins.has(origin);
  const headers = {
    'Cache-Control': 'no-store', Vary: 'Origin',
    ...(allowed ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info',
    } : {}),
  };
  const reply = (status: string, code: number) => Response.json({ status }, { status: code, headers });
  if (origin && !allowed) return reply('invalid', 403);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method === 'GET') {
    return reply(deps.key && validEmail(deps.sender) ? 'configured' : 'pending', 200);
  }
  if (request.method !== 'POST') return reply('invalid', 405);
  if (!request.headers.get('content-type')?.startsWith('application/json') ||
    Number(request.headers.get('content-length')) > 4096) return reply('invalid', 400);
  let input: Record<string, unknown>;
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply('invalid', 400);
    const buf = new Uint8Array(4096);
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > buf.length) {
        await reader.cancel();
        return reply('invalid', 400);
      }
      buf.set(value, length);
      length += value.length;
    }
    input = JSON.parse(new TextDecoder().decode(buf.subarray(0, length)));
    if (!input || typeof input !== 'object' || Array.isArray(input)) return reply('invalid', 400);
  } catch { return reply('invalid', 400); }

  // Only the database scheduler has access to the random per-row job token.
  if (!origin) {
    if (typeof input.job !== 'string' || !uuid.test(input.job)) return reply('invalid', 403);
    try {
      await deliver(input.job, deps);
      return reply('accepted', 202);
    } catch { return reply('unavailable', 503); }
  }
  const lead = parseLead(input);
  if (!lead) return reply('invalid', 400);
  const ip = request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  let token;
  try {
    token = await deps.submit(lead, ip);
    if (!token) return reply('rate_limited', 429);
  } catch { return reply('unavailable', 503); }
  try {
    const result = await deliver(token, deps);
    return reply(result, result === 'sent' ? 200 : result === 'pending' ? 202 : 502);
  } catch {
    // The lead is persisted, so the scheduled worker can still finish delivery.
    return reply('pending', 202);
  }
}
