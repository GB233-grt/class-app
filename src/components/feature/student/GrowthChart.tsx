import type { GrowthMilestone, GrowthWeek } from '../../../lib/growth';

interface GrowthChartProps {
  weeks: GrowthWeek[];
  milestones: GrowthMilestone[];
}

const WIDTH = 800;
const HEIGHT = 340;
const PADDING = { top: 24, right: 24, bottom: 58, left: 64 };

export function GrowthChart({ weeks, milestones }: GrowthChartProps) {
  const chartWidth = WIDTH - PADDING.left - PADDING.right;
  const chartHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const highestBalance = Math.max(0, ...weeks.map((week) => week.balance));
  const scaleMax = highestBalance === 0 ? 1 : highestBalance * 1.1;
  const x = (index: number) =>
    PADDING.left + (weeks.length === 1 ? chartWidth / 2 : (index / (weeks.length - 1)) * chartWidth);
  const y = (balance: number) => PADDING.top + chartHeight - (balance / scaleMax) * chartHeight;
  const coordinates = weeks.map((week, index) => ({ week, x: x(index), y: y(week.balance) }));
  const baseline = y(0);
  const linePath = coordinates.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const areaPath = coordinates.length
    ? `${linePath} L ${coordinates[coordinates.length - 1].x} ${baseline} L ${coordinates[0].x} ${baseline} Z`
    : '';
  const milestoneLabels = new Map(
    milestones.map((milestone) => [milestone.weekKey, milestone.descriptions.join(' ') ] as const),
  );
  const yTicks = [0, scaleMax / 2, scaleMax];
  const xTickIndexes = [...new Set([0, Math.floor((weeks.length - 1) / 2), weeks.length - 1])];

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500">
        <span>期末余额（积分）</span>
        <span>每周一至周日，按 UTC 自然周汇总</span>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label="按周展示的个人积分余额累积面积图"
        className="h-72 w-full overflow-visible sm:h-96"
      >
        {yTicks.map((tick) => {
          const tickY = y(tick);
          return (
            <g key={tick}>
              <line
                x1={PADDING.left}
                x2={WIDTH - PADDING.right}
                y1={tickY}
                y2={tickY}
                className="stroke-ink-100"
              />
              <text
                x={PADDING.left - 10}
                y={tickY + 4}
                textAnchor="end"
                className="fill-ink-400 text-[11px]"
              >
                {Math.round(tick)}
              </text>
            </g>
          );
        })}
        <path d={areaPath} className="fill-brand-100/70" />
        <path d={linePath} fill="none" strokeWidth="3" className="stroke-brand-600" />
        {coordinates.map(({ week, x: pointX, y: pointY }) => {
          const milestoneLabel = milestoneLabels.get(week.key);
          return (
            <g key={week.key}>
              {milestoneLabel && (
                <circle
                  cx={pointX}
                  cy={pointY}
                  r="6"
                  className="fill-white stroke-brand-700"
                  strokeWidth="3"
                  tabIndex={0}
                >
                  <title>{milestoneLabel}</title>
                </circle>
              )}
            </g>
          );
        })}
        {xTickIndexes.map((index) => {
          const point = coordinates[index];
          return (
            <text
              key={point.week.key}
              x={point.x}
              y={HEIGHT - 24}
              textAnchor="middle"
              className="fill-ink-400 text-[11px]"
            >
              {point.week.label}
            </text>
          );
        })}
      </svg>
      <p className="mt-1 text-center text-xs text-ink-400">
        标记点可悬停或聚焦查看关键记录说明
      </p>
    </div>
  );
}
