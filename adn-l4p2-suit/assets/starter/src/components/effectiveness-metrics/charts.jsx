import { useId, useState } from 'react';
import { distributionData, trendGeometry } from './chart-model.js';
const colors = ['var(--adn-home-completed)', 'var(--adn-home-running)', 'var(--color-chart-7)'];
const handlingColors = ['var(--adn-home-effect-automatic)', 'var(--adn-home-effect-manual)'];
const equipmentColors = [...handlingColors, 'var(--adn-home-effect-network)'];
const equipmentLabels = ['交换机', '防火墙', '其他'];
const percentFormatter = new Intl.NumberFormat('zh-CN', {
  style: 'percent',
  maximumFractionDigits: 1
});
const emptyRingColor = 'var(--chart-track, #ffffff20)';
const anomalyColor = 'var(--adn-home-error)';
const pointList = points => points.map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
export function RingLegend({
  items
}) {
  return <ul className="effectiveness-ring-legend">{items.map(({
      label,
      color,
      value,
      detail
    }) => <li key={label} title={detail}>
    <i style={{
        backgroundColor: color
      }} aria-hidden="true" />{label}{value !== undefined && <b>{value}</b>}
  </li>)}</ul>;
}
export function DistributionChart({
  chart,
  config,
  tasks
}) {
  const {
    segments,
    total
  } = distributionData(config, chart, tasks);
  const radius = 21.5,
    circumference = 2 * Math.PI * radius;
  const equipment = chart.palette === 'equipment';
  const chartColors = equipment ? equipmentColors : chart.palette === 'handling' ? handlingColors : colors;
  const items = segments.map((segment, index) => {
    const {
      label,
      value
    } = segment;
    if (equipment) {
      const percentage = total > 0 ? percentFormatter.format(value / total) : undefined;
      return {
        label,
        color: total > 0 ? chartColors[index] : emptyRingColor,
        value: percentage,
        detail: `${label} ${value} 台`
      };
    }
    return {
      label,
      color: chartColors[index],
      value: chart.showValues ? value : undefined
    };
  });
  if (equipment && !segments.length) items.push(...equipmentLabels.map(label => ({
    label,
    color: emptyRingColor
  })));
  let summary = equipment ? '暂无分类数据' : '暂无数据';
  if (total > 0) summary = segments.map(({
    label,
    value
  }, index) => equipment ? `${label} ${items[index].value}（${value} 台）` : `${label} ${value}`).join('，');else if (equipment && segments.length) summary = '累计检查设备为 0 台';
  const description = `${chart.label}：${summary}`;
  let offset = 0;
  return <div className="effectiveness-ring-chart" role="img" aria-label={description} title={description}>
    <svg viewBox="0 0 49 49" aria-hidden="true">
      <circle cx="24.5" cy="24.5" r={radius} fill="none" stroke={emptyRingColor} strokeWidth="5" />
      {total > 0 && segments.map((segment, index) => {
        const length = segment.value / total * circumference;
        const start = offset;
        offset += length;
        return length > 0 && <circle key={segment.label} cx="24.5" cy="24.5" r={radius} fill="none" stroke={chartColors[index]} strokeWidth="5" strokeDasharray={`${length} ${circumference}`} strokeDashoffset={-start} transform="rotate(-90 24.5 24.5)" />;
      })}
      {total === 0 && <text x="24.5" y="28" textAnchor="middle" fill="var(--chart-empty, #a8a8a8)" fontSize={equipment ? '12' : '8'}>{equipment ? '—' : '暂无数据'}</text>}
    </svg>
    <RingLegend items={items} />
  </div>;
}
export function CategoryChart({
  chart
}) {
  const [activeLabel, setActiveLabel] = useState(null);
  const segments = chart.segments || [],
    palette = ['var(--adn-home-effect-business)', 'var(--adn-home-effect-protocol)', 'var(--adn-home-effect-device)', 'var(--adn-home-effect-network)'];
  const description = chart.label + '：' + (segments.length ? segments.map(s => s.label + ' ' + s.value).join('，') : '暂无数据');
  const clear = label => setActiveLabel(current => current === label ? null : current);
  return <div className={'effectiveness-category-chart' + (activeLabel ? ' has-active-segment' : '')} role="img" aria-label={description} onMouseLeave={() => setActiveLabel(null)}>
    <div className="effectiveness-category-track"><div className="effectiveness-category-bar">{segments.filter(s => s.value > 0).map(segment => {
          const index = segments.indexOf(segment);
          return <span key={segment.label} className={activeLabel === segment.label ? 'is-active' : undefined} title={`${segment.label} ${segment.value}`} style={{
            flex: segment.value,
            background: palette[index]
          }} onMouseEnter={() => setActiveLabel(segment.label)} onMouseLeave={() => clear(segment.label)} />;
        })}</div></div>
    <ul aria-hidden="true">{segments.map((segment, index) => <li key={segment.label} className={activeLabel === segment.label ? 'is-active' : undefined} onMouseEnter={() => setActiveLabel(segment.label)} onMouseLeave={() => clear(segment.label)}><i style={{
          background: palette[index]
        }} />{segment.label}<b>{segment.value}</b></li>)}</ul>
    {!segments.length && <span className="effectiveness-category-empty">暂无数据</span>}
  </div>;
}
export function TrendChart({
  chart
}) {
  const id = useId().replace(/:/g, '-');
  const {
    points,
    comparisonPoints,
    change,
    anomalyPoints,
    anomalySegments
  } = trendGeometry(chart);
  const line = pointList(points);
  const description = chart.label + '：' + (points.length ? chart.series.join('、') : '暂无数据') + (comparisonPoints.length ? '；对比序列：' + chart.comparisonSeries.join('、') : '') + (anomalyPoints.length ? '；异常样本位置：第 ' + anomalyPoints.map(({
    index
  }) => index + 1).join('、') + ' 个样本' : '');
  const badge = change === null ? '—' : (change > 0 ? '↑' : change < 0 ? '↓' : '→') + Math.abs(change).toFixed(0) + '%';
  return <svg className="effectiveness-trend" viewBox="0 0 101 69.784" role="img" aria-label={description}>
    <title>{description}</title>
    <defs><linearGradient id={'trend-fill-' + id} x1="0" y1="25" x2="0" y2="56" gradientUnits="userSpaceOnUse"><stop stopColor="var(--adn-home-completed)" stopOpacity=".25" /><stop offset="1" stopColor="var(--adn-home-completed)" stopOpacity="0" /></linearGradient></defs>
    <rect x="61" y="1" width="40" height="17" rx="8" fill="var(--chart-badge, #ffffff1a)" />
    <text x="81" y="13" textAnchor="middle" fill="var(--chart-label, #c9c9c9)" fontSize="11">{badge}</text>
    <path d="M1 42.8H100" fill="none" stroke="var(--chart-grid, #f3f3f34d)" strokeDasharray="2 2" />
    {points.length > 1 && <polygon points={`2,56 ${line} 99,56`} fill={`url(#trend-fill-${id})`} />}
    {comparisonPoints.length > 1 && <polyline points={pointList(comparisonPoints)} fill="none" stroke="var(--adn-home-running)" strokeWidth="2" />}
    {comparisonPoints.length === 1 && <circle cx={comparisonPoints[0].x} cy={comparisonPoints[0].y} r="3" fill="var(--adn-home-running)" />}
    {points.length > 1 && <polyline points={line} fill="none" stroke="var(--adn-home-completed)" strokeWidth="2" />}
    {points.length === 1 && <circle cx={points[0].x} cy={points[0].y} r="2" fill="var(--adn-home-completed)" />}
    {anomalySegments.map(segment => <polyline key={segment[0].x} points={pointList(segment)} fill="none" stroke={anomalyColor} strokeWidth="2" />)}
    {anomalyPoints.map(({
      index,
      x,
      y
    }) => <circle key={index} cx={x} cy={y} r="2" fill={anomalyColor} />)}
    {!points.length && <text x="50.5" y="39" textAnchor="middle" fill="var(--chart-empty, #a8a8a8)" fontSize="10">暂无数据</text>}
    {points.length > 0 && chart.demo && <text x="99" y="68" textAnchor="end" fill="var(--chart-label, #c9c9c9)" fontSize="9">演示</text>}
  </svg>;
}
