import { Buffer } from 'node:buffer';
import { proposalEmailFor } from './email.ts';
import { isProposalLocale, pdfFiles, type ProposalLocale } from './localized.ts';

const approvedOrigins = new Set(['https://bigplanner.co.kr', 'https://www.bigplanner.co.kr']);
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const emailAddress = /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
export const pdfHash = pdfFiles.ko.sha256;
export const pdfName = '빅플래너파트너스_방재실_AI_민원_도우미_기업제안서.pdf';

type Lead = { company: string; name: string; email: string; path: string; locale: ProposalLocale };
type Job = { id: string; email: string; attempts: number; locale: ProposalLocale };
type Outcome = 'sent' | 'pending' | 'failed';
export interface Dependencies {
  configured: boolean;
  waitUntil?(task: Promise<unknown>): void;
  submit(lead: Lead, ip: string): Promise<string | null>;
  claim(token: string): Promise<Job | null>;
  attachment(locale: ProposalLocale): Promise<ArrayBuffer>;
  finish(job: Job, state: Outcome | 'blocked', receipt?: string): Promise<void>;
  reserve(job: Job): Promise<boolean>;
  sendMail(message: ProposalMessage): Promise<{ accepted: string[]; messageId: string }>;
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
  // Earlier versions of the Korean form omitted locale.
  const locale = input.locale === undefined ? 'ko' : input.locale;
  if (!isProposalLocale(locale) || !company || company.length > 120 || !name || name.length > 80 ||
    /[\x00-\x1f\x7f]/.test(company + name) || !validEmail(email) ||
    (path !== '/' && path !== '/fire-safety-ai') || input.website !== '' ||
    input.consent_granted !== true || input.consent_version !== 'proposal-v1') return null;
  return { company, name, email, path, locale };
}

export const sender = 'bigplanner.mkt@gmail.com';
export interface ProposalMessage {
  from: { name: string; address: string };
  to: string;
  subject: string;
  text: string;
  html: string;
  messageId: string;
  attachments: { filename: string; content: Buffer; contentType: string }[];
}

async function messageFor(job: Job, deps: Dependencies): Promise<ProposalMessage> {
  const { locale } = job;
  if (!isProposalLocale(locale)) throw Error('Unknown proposal language');
  const bytes = await deps.attachment(locale);
  const digest = Buffer.from(await crypto.subtle.digest('SHA-256', bytes)).toString('hex');
  if (digest !== pdfFiles[locale].sha256) throw Error('Incorrect attachment');
  return {
    from: { name: locale === 'ko' ? '빅플래너파트너스' : 'Bigplanner Partners', address: sender },
    to: job.email,
    messageId: '<proposal-' + job.id + '@bigplanner.co.kr>',
    ...proposalEmailFor(locale),
    attachments: [{
      filename: locale === 'ko' ? pdfName : 'Bigplanner-Proposal-' + locale + '.pdf',
      content: Buffer.from(bytes), contentType: 'application/pdf',
    }],
  };
}

async function deliver(token: string, deps: Dependencies): Promise<Outcome> {
  if (!deps.configured) return 'pending';
  const job = await deps.claim(token);
  if (!job) return 'pending';
  let result: Outcome | 'blocked' = 'failed';
  let receipt: string | undefined;
  let started = false;
  try {
    const message = await messageFor(job, deps);
    // SMTP cannot deduplicate a message if the worker dies after acceptance.
    // Exclude this attempt from automatic reclaims until its result is known.
    if (!await deps.reserve(job)) return 'failed';
    started = true;
    const info = await deps.sendMail(message);
    if (info.accepted?.includes(job.email) && info.messageId) {
      receipt = info.messageId;
      result = 'sent';
    }
  } catch (error) {
    const { code, responseCode, command } = error as {
      code?: string; responseCode?: number; command?: string;
    };
    // Retry only known pre-delivery failures or an explicit temporary rejection.
    // Never include SMTP responses, credentials or addresses in logs.
    if (code === 'EAUTH') result = 'blocked';
    else if (job.attempts < 6 && (!started || (responseCode && responseCode >= 400 && responseCode < 500)
      || (!responseCode && ['CONN', 'EHLO', 'HELO', 'MAIL FROM', 'RCPT TO'].includes(command ?? '')))) {
      result = 'pending';
    }
  }
  await deps.finish(job, result, receipt);
  return result === 'blocked' ? 'pending' : result;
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
    return reply(deps.configured ? 'configured' : 'pending', 200);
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

  // A 4 MB Gmail attachment can outlive the browser or pg_net HTTP request.
  // Register the task before acknowledging the already durable lead. A worker
  // interruption before SMTP is recoverable via the scheduled delivery job.
  const process = async (token: string): Promise<Outcome> => {
    const delivery = deliver(token, deps);
    if (!deps.waitUntil) return delivery;
    deps.waitUntil(delivery.catch(() => undefined));
    return 'pending';
  };

  // Only the database scheduler has access to the random per-row job token.
  if (!origin) {
    if (typeof input.job !== 'string' || !uuid.test(input.job)) return reply('invalid', 403);
    try {
      await process(input.job);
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
    const result = await process(token);
    return reply(result, result === 'sent' ? 200 : result === 'pending' ? 202 : 502);
  } catch {
    // The lead is persisted. A missing SMTP receipt must never be presented as success.
    return reply('pending', 202);
  }
}
