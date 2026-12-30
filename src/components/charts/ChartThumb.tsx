import ChartRenderer from '@/components/charts/ChartRenderer';
import { ChartConfig, ChartData, DEFAULT_CHART_CONFIG } from '@/types/chart';

/** A chart reduced to its shape, for choosing between several. */
export default function ChartThumb({ data, config, className }: { data: ChartData; config: Partial<ChartConfig>; className?: string }) {
  return (
    <span className={className} aria-hidden="true">
      <ChartRenderer data={data} still config={{
        ...DEFAULT_CHART_CONFIG, ...config, title: '', subtitle: '', source: '', xAxisLabel: '', yAxisLabel: '', annotations: [],
        showLegend: false, showGrid: false, showDataLabels: false, showXAxis: false, showYAxis: false, fontSize: 10,
        barCategoryGap: Math.min(config.barCategoryGap ?? 20, 20),
      }} />
    </span>
  );
}
