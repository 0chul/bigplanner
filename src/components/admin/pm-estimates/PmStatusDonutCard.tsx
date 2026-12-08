import { useMemo, useState } from 'react';
import * as d3 from 'd3';

export type ProjectStatusKey = 'draft' | 'completed' | 'pending';

export interface ProjectStatusCounts {
  draft: number;
  completed: number;
  pending: number;
}

interface PmStatusDonutCardProps {
  counts: ProjectStatusCounts;
  loading?: boolean;
}

interface StatusMeta {
  key: ProjectStatusKey;
  label: string;
  description: string;
  color: string;
  dotClass: string;
}

const STATUS_ITEMS: StatusMeta[] = [
  {
    key: 'draft',
    label: '임시',
    description: '작성·임시저장',
    color: '#9ca3af',
    dotClass: 'bg-gray-400',
  },
  {
    key: 'completed',
    label: '완료',
    description: '견적·상담 완료',
    color: '#111827',
    dotClass: 'bg-gray-900',
  },
  {
    key: 'pending',
    label: '대기',
    description: '검토·진행 대기',
    color: '#d97706',
    dotClass: 'bg-amber-600',
  },
];

interface PieSliceDatum {
  key: ProjectStatusKey;
  label: string;
  value: number;
  color: string;
  percent: number;
}

const CHART_SIZE = 88;
const CENTER = CHART_SIZE / 2;
const INNER_RADIUS = 25;
const OUTER_RADIUS = 38;
const HOVER_OUTER_RADIUS = 41;

export default function PmStatusDonutCard({
  counts,
  loading = false,
}: PmStatusDonutCardProps) {
  const [hoveredKey, setHoveredKey] = useState<ProjectStatusKey | null>(null);

  const total = counts.draft + counts.completed + counts.pending;

  const slices = useMemo<PieSliceDatum[]>(() => {
    return STATUS_ITEMS.map((item) => {
      const value = counts[item.key];
      const percent = total > 0 ? Math.round((value / total) * 100) : 0;
      return {
        key: item.key,
        label: item.label,
        value,
        color: item.color,
        percent,
      };
    });
  }, [counts, total]);

  const { arcs, emptyRingPath } = useMemo(() => {
    const emptyArcGen = d3
      .arc<unknown>()
      .innerRadius(INNER_RADIUS)
      .outerRadius(OUTER_RADIUS)
      .startAngle(0)
      .endAngle(Math.PI * 2);

    const nonZeroSlices = slices.filter((s) => s.value > 0);
    if (nonZeroSlices.length === 0) {
      return {
        arcs: [] as {
          datum: PieSliceDatum;
          path: string;
          hoverPath: string;
        }[],
        emptyRingPath: emptyArcGen({}) || '',
      };
    }

    const pieGen = d3
      .pie<PieSliceDatum>()
      .value((d) => d.value)
      .sort(null)
      .padAngle(nonZeroSlices.length > 1 ? 0.04 : 0);

    const arcGen = d3
      .arc<d3.PieArcDatum<PieSliceDatum>>()
      .innerRadius(INNER_RADIUS)
      .outerRadius(OUTER_RADIUS)
      .cornerRadius(2.5);

    const hoverArcGen = d3
      .arc<d3.PieArcDatum<PieSliceDatum>>()
      .innerRadius(INNER_RADIUS)
      .outerRadius(HOVER_OUTER_RADIUS)
      .cornerRadius(2.5);

    const computedArcs = pieGen(nonZeroSlices).map((arcDatum) => ({
      datum: arcDatum.data,
      path: arcGen(arcDatum) || '',
      hoverPath: hoverArcGen(arcDatum) || '',
    }));

    return {
      arcs: computedArcs,
      emptyRingPath: emptyArcGen({}) || '',
    };
  }, [slices]);

  const activeSlice = hoveredKey
    ? slices.find((s) => s.key === hoveredKey) || null
    : null;

  return (
    <section
      aria-label="프로젝트 상태별 비율"
      className="border-b border-gray-200 bg-gray-50/70 px-4 py-3 sm:px-6 print:hidden"
    >
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: D3 Donut Chart + Title */}
        <div className="flex items-center gap-4">
          <div className="relative h-[88px] w-[88px] shrink-0">
            <svg
              width={CHART_SIZE}
              height={CHART_SIZE}
              viewBox={`0 0 ${CHART_SIZE} ${CHART_SIZE}`}
              role="img"
              aria-label={`프로젝트 상태 분포 도넛 차트: 임시 ${counts.draft}건, 완료 ${counts.completed}건, 대기 ${counts.pending}건`}
              className="block overflow-visible"
            >
              <g transform={`translate(${CENTER}, ${CENTER})`}>
                {arcs.length === 0 ? (
                  <path
                    d={emptyRingPath}
                    fill="#f3f4f6"
                    stroke="#e5e7eb"
                    strokeWidth={1}
                  />
                ) : (
                  arcs.map(({ datum, path, hoverPath }) => {
                    const isHovered = hoveredKey === datum.key;
                    const isDimmed = hoveredKey !== null && !isHovered;
                    return (
                      <path
                        key={datum.key}
                        d={isHovered ? hoverPath : path}
                        fill={datum.color}
                        opacity={isDimmed ? 0.35 : 1}
                        tabIndex={0}
                        aria-label={`${datum.label} ${datum.value}건 (${datum.percent}%)`}
                        onMouseEnter={() => setHoveredKey(datum.key)}
                        onMouseLeave={() => setHoveredKey(null)}
                        onFocus={() => setHoveredKey(datum.key)}
                        onBlur={() => setHoveredKey(null)}
                        className="cursor-pointer outline-none transition-opacity duration-150"
                      />
                    );
                  })
                )}
              </g>
            </svg>

            {/* Center Readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              {loading ? (
                <span className="font-mono text-xs font-semibold text-gray-400 tabular-nums">
                  --
                </span>
              ) : activeSlice ? (
                <>
                  <span className="font-mono text-sm font-bold leading-none text-gray-900 tabular-nums">
                    {activeSlice.percent}%
                  </span>
                  <span className="mt-0.5 text-[10px] font-semibold text-gray-500">
                    {activeSlice.label}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-mono text-sm font-bold leading-none text-gray-900 tabular-nums">
                    {total}건
                  </span>
                  <span className="mt-0.5 text-[10px] font-medium text-gray-500">
                    전체
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-bold text-gray-900">
              프로젝트 상태별 비율
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              {total > 0
                ? '임시 저장 작성건과 문의 접수·완료 현황을 실시간 집계합니다.'
                : '집계된 프로젝트가 아직 없습니다. 입력 시 자동으로 반영됩니다.'}
            </p>
          </div>
        </div>

        {/* Right: Interactive Legend & Ratio Metrics */}
        <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-3">
          {STATUS_ITEMS.map((item) => {
            const slice = slices.find((s) => s.key === item.key)!;
            const isHovered = hoveredKey === item.key;

            return (
              <div
                key={item.key}
                onMouseEnter={() => setHoveredKey(item.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={`flex flex-col justify-between rounded-lg border px-2.5 py-2 transition-colors sm:min-w-[116px] sm:px-3 ${
                  isHovered
                    ? 'border-gray-900 bg-gray-50'
                    : 'border-gray-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 shrink-0 rounded-sm ${item.dotClass}`}
                    />
                    <span className="text-xs font-semibold text-gray-900 whitespace-nowrap">
                      {item.label}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-gray-900 tabular-nums whitespace-nowrap">
                    {loading ? '-' : `${slice.percent}%`}
                  </span>
                </div>

                <div className="mt-1 flex items-baseline justify-between gap-1 text-[11px] text-gray-500">
                  <span className="hidden truncate sm:inline">{item.description}</span>
                  <span className="font-mono font-medium text-gray-700 tabular-nums whitespace-nowrap">
                    {loading ? '-' : `${slice.value}건`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
