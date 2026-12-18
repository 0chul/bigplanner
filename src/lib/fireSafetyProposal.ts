import { supabase } from '../supabase';

interface ProposalRequest {
  locale: string;
  company_name: string;
  contact_name: string;
  email: string;
  consent_granted: true;
  source_path: '/' | '/fire-safety-ai';
  website: string;
}

type RequestResult = 'sent' | 'pending' | 'invalid' | 'rate_limited' | 'unavailable' | 'failed';

export async function proposalDeliveryDelayed(signal: AbortSignal): Promise<boolean> {
  const { data } = await supabase.functions.invoke('fire-safety-proposal', { method: 'GET', signal });
  return data?.status === 'pending';
}

export async function requestProposal(payload: ProposalRequest): Promise<RequestResult> {
  const { data, error } = await supabase.functions.invoke('fire-safety-proposal', {
    body: { ...payload, consent_version: 'proposal-v1' },
    signal: AbortSignal.timeout(30_000),
  });

  if (error) {
    switch (error.context?.status) {
      case 400: return 'invalid';
      case 429: return 'rate_limited';
      case 503: return 'unavailable';
      default: return 'failed';
    }
  }
  return data?.status === 'sent' || data?.status === 'pending' ? data.status : 'failed';
}
