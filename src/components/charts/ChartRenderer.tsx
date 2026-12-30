import { forwardRef, memo, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Funnel, FunnelChart, LabelList, Line,
  LineChart, Pie, PieChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, RadialBar,
  RadialBarChart, ReferenceArea, ReferenceLine, Scatter, ScatterChart, Tooltip, Treemap, XAxis, YAxis, ZAxis,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { ChartConfig, ChartData } from '@/types/chart';
import { colorAt, getPalette, seriesColor, textOn } from '@/lib/palette';
import { formatValue } from '@/lib/format';
import { SINGLE_SERIES_TYPES } from '@/lib/chart-suggest';

interface ChartRendererProps {
  data: ChartData;
  config: ChartConfig;
  /** Finished picture for export: no animation, no tooltips. */
  still?: boolean;
}

const MAX_POINTS = 500;
const SAMPLED_POINTS = 200;

const useSize = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
};

const truncate = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

interface TooltipEntry {
  name?: string;
  value?: number;
  color?: string;
  payload?: Record<string, unknown>;
}

function ChartTooltip({
  active, payload, label, format, rows,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  format: (v: number) => string;
  rows?: (point: Record<string, unknown>) => { name: string; value: string; color?: string }[];
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload ?? {};
  const entries = rows
    ? rows(point)
    : payload
        .filter(p => typeof p.value === 'number')
        .map(p => ({ name: String(p.name), value: format(p.value as number), color: p.color }));
  const heading = rows ? point.name : label;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      {heading !== undefined && heading !== '' && <p className="mb-1 font-semibold">{String(heading)}</p>}
      {entries.map((entry, i) => (
        <p key={i} className="flex items-center gap-2 leading-5">
          {entry.color && <span className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: entry.color }} />}
          <span className="text-muted-foreground">{entry.name}</span>
          <span className="ml-auto pl-3 font-medium tabular-nums">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

const ChartRenderer = forwardRef<HTMLDivElement, ChartRendererProps>(({ data, config, still = false }, ref) => {
  const { t, i18n } = useTranslation();
  const [plotRef, { width, height }] = useSize();
  const locale = i18n.language;

  const visible = useMemo(() => data.datasets.filter(ds => ds.visible), [data.datasets]);

  // Long tables: every n-th row is enough for the picture and keeps it fluid.
  const indices = useMemo(() => {
    const count = data.labels.length;
    if (count <= MAX_POINTS) return data.labels.map((_, i) => i);
    return Array.from({ length: SAMPLED_POINTS }, (_, i) => Math.round((i * (count - 1)) / (SAMPLED_POINTS - 1)));
  }, [data.labels]);

  const points = useMemo(
    () =>
      indices.map(i => {
        const point: Record<string, string | number | null> = { name: data.labels[i] };
        // Addressed by id: names may contain dots, which Recharts reads as paths.
        visible.forEach(ds => { point[ds.id] = ds.values[i] ?? null; });
        return point;
      }),
    [indices, data.labels, visible]
  );

  if (visible.length === 0 || data.labels.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6 text-center text-sm text-muted-foreground">
        {data.datasets.length > 0 && data.labels.length > 0 ? t('chart.allHidden') : t('chart.noData')}
      </div>
    );
  }

  const type = config.type;
  const palette = getPalette(config);
  const format = (v: number) => formatValue(v, config, locale);
  const compact = width > 0 && width < 480;
  const fontSize = Math.max(10, (config.fontSize ?? 12) - (compact ? 1 : 0));
  const charWidth = fontSize * 0.56;
  const animate = !still && config.animated !== false && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const animation = { isAnimationActive: animate, animationDuration: 500 };
  const opacity = (config.opacity ?? 100) / 100;
  const strokeWidth = config.strokeWidth ?? 2;
  const radius = config.barRadius ?? 4;
  const stackId = config.stacked ? 'stack' : undefined;

  const single = SINGLE_SERIES_TYPES.includes(type);
  const main = visible.find(ds => ds.id === config.seriesId) ?? visible[0];
  const slices = indices.map((i, position) => ({
    name: data.labels[i],
    value: main.values[i],
    fill: colorAt(palette, position),
  }));
  // Parts of a whole cannot be missing, zero or negative.
  const parts = slices.filter((s): s is { name: string; value: number; fill: string } => s.value !== null && s.value > 0);
  const partsTotal = parts.reduce((sum, s) => sum + s.value, 0);
  const share = (v: number) =>
    (v / (partsTotal || 1)).toLocaleString(locale, { style: 'percent', maximumFractionDigits: 1 });

  const isPie = type === 'pie' || type === 'donut';
  const showLabels = config.showDataLabels ?? isPie;

  /* ---------- Legend: drawn here, so that it also ends up in the export ---------- */

  const legend: { name: string; color: string }[] =
    type === 'waterfall'
      ? [{ name: t('chart.increase'), color: palette[0] }, { name: t('chart.decrease'), color: colorAt(palette, 1) }]
      : isPie || type === 'radialBar'
        ? (isPie ? parts : slices).map(s => ({ name: s.name, color: s.fill }))
        : type === 'bubble' || type === 'funnel' || type === 'treemap'
          ? []
          : (type === 'scatter' && visible.length > 1 ? visible.slice(1) : visible).map(ds => ({
              name: ds.name,
              color: seriesColor(data, config, ds),
            }));
  const showLegend = config.showLegend && legend.length > (isPie || type === 'radialBar' ? 0 : 1);
  const legendSide = !compact && (config.legendPosition === 'left' || config.legendPosition === 'right');

  const legendElement = showLegend && (
    <ul
      className={legendSide
        ? 'flex max-h-full w-40 shrink-0 flex-col justify-center gap-1.5 overflow-hidden px-2'
        : 'flex shrink-0 flex-wrap gap-x-4 gap-y-1'}
      style={{ fontSize }}
    >
      {legend.slice(0, 24).map((item, i) => (
        <li key={i} className="flex min-w-0 items-center gap-1.5">
          <span data-swatch className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: item.color }} />
          <span data-text className={legendSide ? 'min-w-0 break-words' : 'truncate'}>{truncate(item.name, 40)}</span>
        </li>
      ))}
    </ul>
  );

  /* ---------- Axes ---------- */

  const ink = 'hsl(var(--muted-foreground))';
  const tick = { fill: ink, fontSize };
  const grid = config.showGrid && config.gridType !== 'none' && {
    stroke: 'hsl(var(--border))',
    strokeOpacity: Math.min(1, (config.gridOpacity ?? 100) / 100),
    strokeWidth: config.gridSize ?? 1,
    strokeDasharray: { dashed: '5 5', dotted: '2 3' }[config.gridType as string],
  };

  const values = visible.flatMap(ds => ds.values).filter((v): v is number => v !== null);
  const extremes = values.length ? values.reduce(([lo, hi], v) => [Math.min(lo, v), Math.max(hi, v)], [values[0], values[0]]) : [0, 0];
  const valueWidth = Math.ceil(Math.max(...extremes.map(v => format(Math.round(v * 1.1)).length), 2) * charWidth) + 14;

  const plotWidth = Math.max(1, width - valueWidth);
  const longest = Math.min(22, points.reduce((max, p) => Math.max(max, String(p.name).length), 0));
  const slot = plotWidth / Math.max(1, points.length);
  const angle = config.xAxisRotation ?? (longest * charWidth > slot - 6 ? -40 : 0);
  const slant = Math.abs(Math.sin((angle * Math.PI) / 180));
  const labelRoom = angle === 0 ? fontSize + 14 : Math.ceil(longest * charWidth * slant + fontSize + 12);
  const xTitle = config.xAxisLabel?.trim();
  const yTitle = config.yAxisLabel?.trim();
  const titleRoom = fontSize + 10;

  const verticalTitle = (value: string) => ({
    value, angle: -90, position: 'insideLeft' as const, fill: ink, fontSize, style: { textAnchor: 'middle' as const },
  });
  const horizontalTitle = (value: string) => ({ value, position: 'insideBottom' as const, offset: 4, fill: ink, fontSize });

  const categoryAxis = (
    <XAxis
      dataKey="name"
      hide={config.showXAxis === false}
      tick={tick}
      tickLine={false}
      stroke="hsl(var(--axis))"
      angle={angle}
      textAnchor={angle === 0 ? 'middle' : angle < 0 ? 'end' : 'start'}
      height={labelRoom + (xTitle ? titleRoom : 0)}
      tickMargin={6}
      interval={angle === 0 && slot > longest * charWidth ? 0 : Math.max(0, Math.ceil((fontSize * 2) / slot) - 1)}
      tickFormatter={(v: string) => truncate(String(v), 22)}
      label={xTitle ? horizontalTitle(xTitle) : undefined}
    />
  );
  // Lengths and areas are only honest when they start at zero.
  const fromZero = ['bar', 'barHorizontal', 'area', 'composed', 'waterfall'].includes(config.type);
  const domain: [number | 'auto', number | 'auto'] = [
    config.yAxisMin ?? (fromZero && extremes[0] >= 0 ? 0 : 'auto'),
    config.yAxisMax ?? (fromZero && extremes[1] <= 0 ? 0 : 'auto'),
  ];
  const valueAxisProps = {
    type: 'number' as const,
    tick,
    tickLine: false,
    axisLine: false,
    tickFormatter: format,
    tickCount: config.yAxisTickCount ?? 5,
    domain,
    allowDataOverflow: config.yAxisMin !== undefined || config.yAxisMax !== undefined,
  };
  const valueAxis = (
    <YAxis
      {...valueAxisProps}
      hide={config.showYAxis === false}
      width={valueWidth + (yTitle ? titleRoom : 0)}
      label={yTitle ? verticalTitle(yTitle) : undefined}
    />
  );
  const zeroLine = extremes[0] < 0 && <ReferenceLine y={0} stroke="hsl(var(--axis))" />;

  const tooltip = !still && config.showTooltip && (
    <Tooltip
      content={<ChartTooltip format={format} />}
      cursor={{ fill: 'hsl(var(--foreground) / 0.05)', stroke: 'hsl(var(--foreground) / 0.25)' }}
      isAnimationActive={false}
    />
  );
  const partTooltip = !still && config.showTooltip && (
    <Tooltip
      isAnimationActive={false}
      content={
        <ChartTooltip
          format={format}
          rows={p => {
            const value = p.value as number | null;
            if (typeof value !== 'number') return [];
            const row = { name: main.name, value: format(value), color: p.fill as string };
            return isPie || type === 'treemap' ? [row, { name: t('chart.share'), value: share(value) }] : [row];
          }}
        />
      }
    />
  );

  const valueLabels = (key: string, position: 'top' | 'right' | 'center' | 'bottom') =>
    showLabels && (
      <LabelList
        dataKey={key}
        position={position}
        fontSize={fontSize - 1}
        fill="hsl(var(--foreground))"
        formatter={(v: unknown) => (typeof v === 'number' ? format(v) : '')}
      />
    );
  const labelPosition = config.dataLabelPosition === 'center' ? 'center' : config.dataLabelPosition === 'bottom' ? 'bottom' : 'top';

  const notes = (config.annotations ?? []).filter(a => a.visible);
  const annotations = (horizontal: boolean) =>
    notes.map(note => {
      const label = { value: note.label, fill: note.color, fontSize: fontSize - 1 };
      if (note.type === 'area') {
        const span = horizontal ? { x1: note.y1, x2: note.y2 } : { y1: note.y1, y2: note.y2 };
        return <ReferenceArea key={note.id} {...span} fill={note.color} fillOpacity={0.14} ifOverflow="extendDomain" label={{ ...label, position: 'insideTopRight' }} />;
      }
      const marksCategory = note.orientation === 'vertical';
      const at = marksCategory ? note.category : note.value;
      if (at === undefined) return null;
      const place = marksCategory === horizontal ? { y: at } : { x: at };
      return (
        <ReferenceLine
          key={note.id}
          {...place}
          stroke={note.color}
          strokeWidth={1.5}
          strokeDasharray={note.strokeDasharray}
          ifOverflow="extendDomain"
          label={{ ...label, position: marksCategory === horizontal ? 'insideBottomRight' : 'insideTopRight' }}
        />
      );
    });

  const marker = (color: string) => {
    const size = config.pointSize ?? 4;
    const style = config.pointStyle ?? 'circle';
    if (style === 'none' || (style === 'circle' && points.length > 40)) return false;
    return ({ cx, cy, index }: { cx?: number; cy?: number; index?: number }) => {
      if (cx == null || cy == null) return <g key={index} />;
      const common = { key: index, fill: color, stroke: 'hsl(var(--card))', strokeWidth: 1.5 };
      if (style === 'square') return <rect {...common} x={cx - size} y={cy - size} width={size * 2} height={size * 2} />;
      const s = size * 1.35;
      if (style === 'diamond') return <polygon {...common} points={`${cx},${cy - s} ${cx + s},${cy} ${cx},${cy + s} ${cx - s},${cy}`} />;
      if (style === 'triangle') return <polygon {...common} points={`${cx},${cy - s} ${cx + s},${cy + size} ${cx - s},${cy + size}`} />;
      return <circle {...common} cx={cx} cy={cy} r={size} />;
    };
  };

  const frame = { width, height, data: points, margin: { top: showLabels || notes.length ? 22 : 8, right: 18, bottom: 0, left: 0 } };
  const barGap = config.barGap ?? 2;
  const barCategoryGap = `${config.barCategoryGap ?? 20}%`;

  const renderChart = (): ReactElement | null => {
    switch (type) {
      case 'line':
        return (
          <LineChart {...frame}>
            {grid && <CartesianGrid vertical={false} {...grid} />}
            {categoryAxis}{valueAxis}{tooltip}{zeroLine}{annotations(false)}
            {visible.map(ds => {
              const color = seriesColor(data, config, ds);
              return (
                <Line key={ds.id} name={ds.name} dataKey={ds.id} type={config.smooth ? 'monotone' : 'linear'} stroke={color}
                  strokeWidth={strokeWidth} strokeOpacity={opacity} dot={marker(color) as never} activeDot={{ r: 5 }} {...animation}>
                  {valueLabels(ds.id, labelPosition)}
                </Line>
              );
            })}
          </LineChart>
        );

      case 'area':
        return (
          <AreaChart {...frame}>
            {grid && <CartesianGrid vertical={false} {...grid} />}
            {categoryAxis}{valueAxis}{tooltip}{zeroLine}
            {visible.map(ds => {
              const color = seriesColor(data, config, ds);
              return (
                <Area key={ds.id} name={ds.name} dataKey={ds.id} type={config.smooth ? 'monotone' : 'linear'} stroke={color}
                  strokeWidth={strokeWidth} strokeOpacity={opacity} fill={color} fillOpacity={(config.fillOpacity ?? 30) / 100}
                  stackId={stackId} {...animation}>
                  {valueLabels(ds.id, 'top')}
                </Area>
              );
            })}
            {annotations(false)}
          </AreaChart>
        );

      case 'bar':
        return (
          <BarChart {...frame} barGap={barGap} barCategoryGap={barCategoryGap}>
            {grid && <CartesianGrid vertical={false} {...grid} />}
            {categoryAxis}{valueAxis}{tooltip}
            {visible.map((ds, i) => (
              <Bar key={ds.id} name={ds.name} dataKey={ds.id} fill={seriesColor(data, config, ds)} fillOpacity={opacity}
                maxBarSize={96} stackId={stackId} radius={!stackId || i === visible.length - 1 ? [radius, radius, 0, 0] : 0} {...animation}>
                {valueLabels(ds.id, stackId ? 'center' : labelPosition)}
              </Bar>
            ))}
            {zeroLine}{annotations(false)}
          </BarChart>
        );

      case 'barHorizontal':
        return (
          <BarChart {...frame} layout="vertical" barGap={barGap} barCategoryGap={barCategoryGap}
            margin={{ ...frame.margin, right: showLabels ? valueWidth + 8 : 20 }}>
            {grid && <CartesianGrid horizontal={false} {...grid} />}
            <XAxis {...valueAxisProps} hide={config.showYAxis === false} height={fontSize + 14 + (yTitle ? titleRoom : 0)}
              label={yTitle ? horizontalTitle(yTitle) : undefined} />
            <YAxis dataKey="name" type="category" tick={tick} tickLine={false} stroke="hsl(var(--axis))"
              hide={config.showXAxis === false}
              width={Math.min(width * 0.4, Math.min(32, points.reduce((m, p) => Math.max(m, String(p.name).length), 0)) * charWidth + 14) + (xTitle ? titleRoom : 0)}
              interval={Math.max(0, Math.ceil((fontSize * 1.4 * points.length) / Math.max(1, height)) - 1)}
              tickFormatter={(v: string) => truncate(String(v), Math.max(8, Math.min(32, Math.floor((width * 0.4) / charWidth))))}
              label={xTitle ? verticalTitle(xTitle) : undefined} />
            {tooltip}
            {visible.map((ds, i) => (
              <Bar key={ds.id} name={ds.name} dataKey={ds.id} fill={seriesColor(data, config, ds)} fillOpacity={opacity}
                maxBarSize={48} stackId={stackId} radius={!stackId || i === visible.length - 1 ? [0, radius, radius, 0] : 0} {...animation}>
                {valueLabels(ds.id, stackId ? 'center' : 'right')}
              </Bar>
            ))}
            {annotations(true)}
          </BarChart>
        );

      case 'composed':
        return (
          <ComposedChart {...frame} barGap={barGap} barCategoryGap={barCategoryGap}>
            {grid && <CartesianGrid vertical={false} {...grid} />}
            {categoryAxis}{valueAxis}{tooltip}{zeroLine}
            {visible.map((ds, i) => {
              const color = seriesColor(data, config, ds);
              return i % 2 === 0 ? (
                <Bar key={ds.id} name={ds.name} dataKey={ds.id} fill={color} fillOpacity={opacity} maxBarSize={96}
                  radius={[radius, radius, 0, 0]} {...animation}>
                  {valueLabels(ds.id, 'top')}
                </Bar>
              ) : (
                <Line key={ds.id} name={ds.name} dataKey={ds.id} type={config.smooth ? 'monotone' : 'linear'} stroke={color}
                  strokeWidth={strokeWidth} dot={marker(color) as never} {...animation}>
                  {valueLabels(ds.id, 'top')}
                </Line>
              );
            })}
            {annotations(false)}
          </ComposedChart>
        );

      case 'scatter':
      case 'bubble': {
        // The leading series are the axes: x and y (and the bubble size after them).
        const hasX = visible.length >= (type === 'bubble' ? 3 : 2);
        const xSeries = hasX ? visible[0] : null;
        const rest = hasX ? visible.slice(1) : visible;
        const groups = type === 'bubble' ? rest.slice(0, 1) : rest;
        const size = type === 'bubble' ? rest[1] ?? rest[0] : null;
        const xName = xTitle || xSeries?.name || '';
        const yName = yTitle || (groups.length === 1 ? groups[0].name : '');
        return (
          <ScatterChart width={width} height={height} margin={{ ...frame.margin, right: 24 }}>
            {grid && <CartesianGrid {...grid} />}
            <XAxis type="number" dataKey="x" tick={tick} tickLine={false} stroke="hsl(var(--axis))" tickFormatter={format}
              domain={['auto', 'auto']} height={fontSize + 18 + (xName ? titleRoom : 0)} label={xName ? horizontalTitle(xName) : undefined} />
            <YAxis {...valueAxisProps} dataKey="y" width={valueWidth + (yName ? titleRoom : 0)} label={yName ? verticalTitle(yName) : undefined} />
            {size && <ZAxis type="number" dataKey="z" range={[40, 900]} />}
            {!still && config.showTooltip && (
              <Tooltip
                isAnimationActive={false}
                cursor={false}
                content={
                  <ChartTooltip
                    format={format}
                    rows={p => [
                      ...(xSeries ? [{ name: xSeries.name, value: format(p.x as number) }] : []),
                      { name: String(p.series), value: format(p.y as number), color: p.color as string },
                      ...(size && size.name !== p.series ? [{ name: size.name, value: format(p.z as number) }] : []),
                    ]}
                  />
                }
              />
            )}
            {groups.map(ds => {
              const color = seriesColor(data, config, ds);
              const dots = indices
                .map(i => ({ name: data.labels[i], x: xSeries ? xSeries.values[i] : i + 1, y: ds.values[i], z: size?.values[i], series: ds.name, color }))
                .filter(p => p.x !== null && p.y !== null && p.z !== null);
              return (
                <Scatter key={ds.id} name={ds.name} data={dots} fill={color} fillOpacity={(size ? 0.65 : 0.85) * opacity} stroke="hsl(var(--card))" {...animation}>
                  {showLabels && <LabelList dataKey="name" position="top" fontSize={fontSize - 1} fill="hsl(var(--foreground))" />}
                </Scatter>
              );
            })}
          </ScatterChart>
        );
      }

      case 'pie':
      case 'donut': {
        const inside = config.pieLabelPosition !== 'outside' || compact;
        const outer = Math.min(width, height) / 2 - (showLabels && !inside ? fontSize * 2.4 : 6);
        const inner = type === 'donut' ? Math.max(config.pieInnerRadius || 0, 55) / 100 : (config.pieInnerRadius ?? 0) / 100;
        const start = 90 - (config.pieStartAngle ?? 0);
        return (
          <PieChart width={width} height={height}>
            <Pie data={parts} dataKey="value" nameKey="name" outerRadius={Math.max(10, outer)} innerRadius={Math.max(0, outer * inner)}
              startAngle={start} endAngle={start - 360} stroke="hsl(var(--card))" strokeWidth={2} fillOpacity={opacity} labelLine={false} {...animation}
              label={showLabels && ((slice: { cx: number; cy: number; midAngle: number; innerRadius: number; outerRadius: number; value: number; fill: string; index: number }) => {
                if (inside && slice.value / partsTotal < 0.05) return null;
                const r = inside
                  ? slice.innerRadius + (slice.outerRadius - slice.innerRadius) * (type === 'donut' ? 0.5 : 0.68)
                  : slice.outerRadius + fontSize;
                const rad = (-slice.midAngle * Math.PI) / 180;
                const x = slice.cx + r * Math.cos(rad);
                return (
                  <text key={slice.index} x={x} y={slice.cy + r * Math.sin(rad)} fontSize={fontSize} fontWeight={600} dominantBaseline="central"
                    textAnchor={inside ? 'middle' : x > slice.cx ? 'start' : 'end'} fill={inside ? textOn(slice.fill) : 'hsl(var(--foreground))'}>
                    {config.dataLabelFormat === 'value' ? format(slice.value) : share(slice.value)}
                  </text>
                );
              })}>
              {parts.map((s, i) => <Cell key={i} fill={s.fill} />)}
            </Pie>
            {partTooltip}
          </PieChart>
        );
      }

      case 'radar':
        return (
          <RadarChart width={width} height={height} data={points} outerRadius="72%">
            <PolarGrid stroke="hsl(var(--border))" />
            <PolarAngleAxis dataKey="name" tick={tick} tickFormatter={(v: string) => truncate(String(v), 18)} />
            <PolarRadiusAxis tick={{ ...tick, fontSize: fontSize - 1 }} axisLine={false} tickFormatter={format} angle={90 - 180 / Math.max(points.length, 1)} />
            {tooltip}
            {visible.map(ds => {
              const color = seriesColor(data, config, ds);
              return <Radar key={ds.id} name={ds.name} dataKey={ds.id} stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={opacity * 0.2} {...animation} />;
            })}
          </RadarChart>
        );

      case 'radialBar':
        return (
          <RadialBarChart width={width} height={height} data={slices} innerRadius="25%" outerRadius="95%" startAngle={90} endAngle={-270}>
            <PolarAngleAxis type="number" domain={[0, Math.max(extremes[1], 0) * 1.25 || 1]} tick={false} axisLine={false} />
            <RadialBar dataKey="value" cornerRadius={radius} background={{ fill: 'hsl(var(--foreground) / 0.06)' }} {...animation}>
              {showLabels && <LabelList dataKey="value" position="insideStart" fill="#fff" fontSize={fontSize - 1} formatter={(v: number) => format(v)} />}
            </RadialBar>
            {partTooltip}
          </RadialBarChart>
        );

      case 'funnel': {
        const steps = [...parts].sort((a, b) => b.value - a.value);
        return (
          <FunnelChart width={width} height={height} margin={{ top: 4, right: Math.min(width * 0.35, 200), bottom: 4, left: 8 }}>
            {partTooltip}
            <Funnel data={steps} dataKey="value" lastShapeType="rectangle" stroke="hsl(var(--card))" strokeWidth={2} fillOpacity={opacity} isAnimationActive={false}>
              {steps.map((s, i) => <Cell key={i} fill={s.fill} />)}
              <LabelList position="right" dataKey="name" stroke="none" fill="hsl(var(--foreground))" fontSize={fontSize}
                content={({ x, y, width: w, height: h, index }: { x?: number | string; y?: number | string; width?: number | string; height?: number | string; index?: number }) => {
                  const step = steps[index ?? 0];
                  return (
                    <text x={Number(x) + Number(w) + 10} y={Number(y) + Number(h) / 2} dominantBaseline="central" fontSize={fontSize} fill="hsl(var(--foreground))">
                      {truncate(step.name, 24)}: {format(step.value)}
                    </text>
                  );
                }} />
            </Funnel>
          </FunnelChart>
        );
      }

      case 'treemap':
        return (
          <Treemap width={width} height={height} data={parts as never} dataKey="value" nameKey="name" isAnimationActive={false}
            content={((node: { depth: number; x: number; y: number; width: number; height: number; name: string; value: number; fill: string }) => {
              if (node.depth !== 1) return <g />;
              const max = Math.floor((node.width - 16) / charWidth);
              return (
                <g>
                  <rect x={node.x} y={node.y} width={node.width} height={node.height} fill={node.fill} fillOpacity={opacity} stroke="hsl(var(--card))" strokeWidth={2} />
                  {max >= 4 && node.height > fontSize * 2 && (
                    <text x={node.x + 10} y={node.y + fontSize + 8} fontSize={fontSize} fontWeight={600} fill={textOn(node.fill)}>{truncate(node.name, max)}</text>
                  )}
                  {max >= 4 && node.height > fontSize * 4 && (
                    <text x={node.x + 10} y={node.y + fontSize * 2.4 + 8} fontSize={fontSize} fill={textOn(node.fill)}>{truncate(format(node.value), max)}</text>
                  )}
                </g>
              );
            }) as never}>
            {partTooltip as never}
          </Treemap>
        );

      case 'waterfall': {
        let running = 0;
        const steps = slices.map(s => {
          const before = running;
          running += s.value ?? 0;
          return { name: s.name, value: s.value, span: [before, running], fill: (s.value ?? 0) >= 0 ? palette[0] : colorAt(palette, 1) };
        });
        return (
          <BarChart {...frame} data={steps} barCategoryGap={barCategoryGap}>
            {grid && <CartesianGrid vertical={false} {...grid} />}
            {categoryAxis}
            <YAxis {...valueAxisProps} hide={config.showYAxis === false} width={format(running).length * charWidth + 20 + (yTitle ? titleRoom : 0)}
              label={yTitle ? verticalTitle(yTitle) : undefined} />
            {partTooltip}
            <ReferenceLine y={0} stroke="hsl(var(--axis))" />
            <Bar dataKey="span" radius={radius} maxBarSize={96} {...animation}>
              {steps.map((s, i) => <Cell key={i} fill={s.fill} fillOpacity={opacity} />)}
              {valueLabels('value', 'top')}
            </Bar>
          </BarChart>
        );
      }

      default:
        return null;
    }
  };

  const position = compact && legendSide ? 'top' : config.legendPosition ?? 'top';
  const sampled = data.labels.length > MAX_POINTS;

  return (
    <div
      ref={ref}
      className="flex h-full w-full flex-col gap-2 text-foreground"
      style={{ backgroundColor: config.backgroundColor === 'transparent' ? undefined : config.backgroundColor }}
    >
      {(config.title || config.subtitle) && (
        <div className="shrink-0">
          {config.title && <h2 data-text className="font-semibold leading-tight" style={{ fontSize: fontSize + (compact ? 5 : 8) }}>{config.title}</h2>}
          {config.subtitle && <p data-text className="mt-0.5 text-muted-foreground" style={{ fontSize: fontSize + 1 }}>{config.subtitle}</p>}
        </div>
      )}
      {position === 'top' && legendElement}
      <div className="flex min-h-0 flex-1">
        {position === 'left' && !compact && legendElement}
        <div
          ref={plotRef}
          className="relative min-w-0 flex-1 overflow-hidden"
          role="img"
          aria-label={t('chart.aria', { type: t(`chartTypes.${type}`), title: config.title || main.name, rows: data.labels.length })}
        >
          <div className="absolute inset-0">{width > 0 && height > 0 && renderChart()}</div>
        </div>
        {position === 'right' && !compact && legendElement}
      </div>
      {position === 'bottom' && legendElement}
      {!still && single && parts.length < slices.length && type !== 'waterfall' && type !== 'radialBar' && (
        <p className="shrink-0 text-xs text-muted-foreground">{t('chart.partsSkipped', { count: slices.length - parts.length })}</p>
      )}
      {config.source && <p data-text className="shrink-0 text-muted-foreground" style={{ fontSize: fontSize - 1 }}>{t('chart.source')}: {config.source}</p>}
      {!still && sampled && (
        <p className="shrink-0 text-xs text-muted-foreground">
          {t('chart.sampled', { shown: SAMPLED_POINTS.toLocaleString(locale), total: data.labels.length.toLocaleString(locale) })}
        </p>
      )}
    </div>
  );
});
ChartRenderer.displayName = 'ChartRenderer';

export default memo(ChartRenderer);
