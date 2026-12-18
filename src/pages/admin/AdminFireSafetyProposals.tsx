import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Copy, RefreshCw, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../supabase';
import { fireSafetyLanguages } from '../../utils/fireSafetyLocales.js';

const statusLabels = {
  pending: ['발송 대기', 'text-amber-800'],
  sending: ['발송 중', 'text-blue-700'],
  sent: ['발송 완료', 'text-emerald-800'],
  failed: ['발송 실패', 'text-red-700'],
} as const;

interface ProposalRequest {
  id: string;
  company_name: string;
  contact_name: string;
  email: string;
  source_path: '/' | '/fire-safety-ai';
  locale: string;
  created_at: string;
  delivery_status: keyof typeof statusLabels;
  sent_at: string | null;
}

const PAGE_SIZE = 25;
const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hour12: false,
});
const control = 'inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50';
const columns = 'xl:grid-cols-[1fr_1.4fr_10rem_10rem_4rem] gap-4 items-center px-5';

export default function AdminFireSafetyProposals() {
  const { user, isAdmin, loading } = useAuth();
  if (loading) return <p role="status" className="p-6">조회 권한을 확인하고 있습니다.</p>;
  if (!user || !isAdmin) return <p role="alert" className="p-6">관리자 권한이 필요합니다.</p>;
  return (
    <div key={user.id} className="mx-auto max-w-[1440px] p-4 md:p-8">
      <ProposalList userId={user.id} />
    </div>
  );
}

function ProposalList({ userId }: { userId: string }) {
  const [records, setRecords] = useState<ProposalRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = loading || deleting;
  const refresh = () => setRevision(value => value + 1);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      setLoading(true);
      setRecords([]);
      setError('');
      try {
        // The admin shell and the RLS allowlist are separate permissions.
        const membership = await supabase.from('fire_safety_demo_admins')
          .select('user_id').eq('user_id', userId).abortSignal(signal).maybeSingle();
        if (signal.aborted) return;
        if (membership.error) throw membership.error;
        if (!membership.data) {
          setError('제안서 신청을 조회하려면 관리자에게 담당자 등록을 요청해 주세요.');
          return;
        }
        const result = await supabase.from('fire_safety_proposal_requests')
          .select('id,company_name,contact_name,email,source_path,locale,created_at,delivery_status,sent_at', { count: 'exact' })
          .order('created_at', { ascending: false }).order('id', { ascending: false })
          .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1).abortSignal(signal);
        if (signal.aborted) return;
        if (page > 0 && (result.status === 416 || result.data?.length === 0)) {
          setPage(0);
          return;
        }
        if (result.error) throw result.error;
        setRecords(result.data as ProposalRequest[]);
        setTotal(result.count ?? 0);
      } catch {
        if (!signal.aborted) setError('신청 내역을 불러오지 못했습니다. 연결 상태를 확인하고 새로고침해 주세요.');
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [userId, page, revision]);

  async function copyEmail(email: string) {
    setNotice('');
    try {
      await navigator.clipboard.writeText(email);
      setNotice('이메일 주소를 복사했습니다.');
    } catch {
      setNotice('이메일 주소를 복사하지 못했습니다. 주소를 선택해 직접 복사해 주세요.');
    }
  }

  async function deleteRequest(id: string) {
    if (busy || !window.confirm('이 제안서 신청 내역과 개인정보를 삭제할까요? 삭제 후에는 복구할 수 없습니다.')) return;
    setDeleting(true);
    try {
      const result = await supabase.from('fire_safety_proposal_requests')
        .delete({ count: 'exact' }).eq('id', id);
      if (result.error || result.count !== 1) throw result.error;
      setNotice('제안서 신청 내역을 삭제했습니다.');
      if (page > 0 && records.length === 1) setPage(page - 1);
      else refresh();
    } catch {
      setNotice('삭제하지 못했습니다. 새로고침한 뒤 다시 시도해 주세요.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Link to="/admin/fire-safety-leads" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:underline">
        <ChevronLeft size={16} aria-hidden="true" />AI 민원 리드 관리
      </Link>
      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">PDF 제안서 신청 내역</h1>
        <button type="button" className={control} disabled={busy} onClick={() => { setNotice(''); refresh(); }}>
          <RefreshCw size={16} aria-hidden="true" className={loading ? 'motion-safe:animate-spin' : ''} />새로고침
        </button>
      </div>
      {notice && <p role="status" className="pointer-events-none fixed bottom-4 right-4 z-30 max-w-[calc(100%-2rem)] rounded-lg bg-gray-900 px-4 py-3 text-sm text-white">{notice}</p>}
      {error ? <p role="alert" className="text-red-700">{error}</p> : loading ? (
        <p role="status" className="text-sm text-gray-600">신청 내역을 불러오고 있습니다.</p>
      ) : !records.length ? (
        <p className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-600">아직 접수된 제안서 신청이 없습니다.</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-gray-600">전체 {total.toLocaleString('ko-KR')}건 중 {page * PAGE_SIZE + 1}–{page * PAGE_SIZE + records.length}건</p>
          <div className="rounded-xl border border-gray-200 bg-white text-sm">
            <div aria-hidden="true" className={`hidden xl:grid ${columns} rounded-t-xl border-b border-gray-200 bg-gray-50 py-3 font-medium text-gray-600`}>
              <span>회사·건물명 / 담당자</span><span>이메일</span><span>신청 경로 / 접수일</span><span>메일 발송 상태</span><span className="text-center">관리</span>
            </div>
            <ul className="divide-y divide-gray-200">
              {records.map(record => {
                const [status, color] = statusLabels[record.delivery_status];
                return (
                  <li key={record.id} className={`grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[1fr_1fr_auto] ${columns} py-4 max-xl:gap-y-2`}>
                    <div className="min-w-0">
                      <h2 className="font-bold">{record.company_name}</h2>
                      <p className="mt-1 text-gray-600">{record.contact_name}</p>
                    </div>
                    <div className="col-span-full flex min-w-0 items-center gap-2 sm:col-auto">
                      <span className="select-all break-all">{record.email}</span>
                      <button type="button" className="shrink-0 rounded-lg p-2.5 text-blue-700 hover:bg-blue-50" onClick={() => copyEmail(record.email)} aria-label={`${record.contact_name} 이메일 복사`} title="이메일 복사">
                        <Copy size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="col-span-full sm:col-auto sm:col-start-1 xl:col-start-auto">
                      {record.source_path === '/' ? '홈페이지' : '방재실 AI 소개'}
                      <span className="block text-xs text-slate-700">제안서 · <bdi>{fireSafetyLanguages.find(item => item.code === record.locale)?.label ?? record.locale}</bdi></span>
                      <time dateTime={record.created_at} className="mt-1 block text-xs tabular-nums text-gray-600">{dateFormat.format(new Date(record.created_at))} 접수</time>
                    </div>
                    <div className="col-span-full sm:col-auto">
                      <span className={`font-bold ${color}`}>{status}</span>
                      {record.sent_at && <time dateTime={record.sent_at} className="mt-1 block text-xs tabular-nums text-gray-600">{dateFormat.format(new Date(record.sent_at))} 발송</time>}
                    </div>
                    <button type="button" className="col-start-2 row-start-1 inline-flex items-center justify-center gap-1 justify-self-end rounded-lg px-1.5 py-2.5 text-red-700 hover:bg-red-50 disabled:opacity-50 sm:col-start-3 xl:col-start-auto xl:row-start-auto" onClick={() => deleteRequest(record.id)} disabled={busy} aria-label={`${record.contact_name} 신청 삭제`}>
                      <Trash2 size={15} aria-hidden="true" />삭제
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          {total > PAGE_SIZE && (
            <nav aria-label="제안서 신청 내역 페이지" className="mt-5 flex items-center justify-center gap-4 text-sm">
              <button type="button" className={control} disabled={busy || !page} onClick={() => { setNotice(''); setPage(page - 1); }}>이전</button>
              <span>{page + 1} / {Math.ceil(total / PAGE_SIZE)}</span>
              <button type="button" className={control} disabled={busy || (page + 1) * PAGE_SIZE >= total} onClick={() => { setNotice(''); setPage(page + 1); }}>다음</button>
            </nav>
          )}
        </>
      )}
    </>
  );
}
