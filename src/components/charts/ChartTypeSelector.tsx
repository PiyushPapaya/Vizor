import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AreaChart, BarChart3, BarChartHorizontal, ChartNoAxesCombined, ChartPie, ChartScatter, CircleDashed, Donut, Filter,
  Grid2x2, LineChart, Radar, Droplets, Rows3, type LucideIcon,
} from 'lucide-react';
import { ChartType } from '@/types/chart';
import { cn } from '@/lib/utils';

const GROUPS: { key: string; types: [ChartType, LucideIcon][] }[] = [
  { key: 'compare', types: [['bar', BarChart3], ['barHorizontal', BarChartHorizontal], ['composed', ChartNoAxesCombined], ['radar', Radar]] },
  { key: 'trend', types: [['line', LineChart], ['area', AreaChart], ['waterfall', Rows3]] },
  { key: 'parts', types: [['pie', ChartPie], ['donut', Donut], ['treemap', Grid2x2], ['funnel', Filter], ['radialBar', CircleDashed]] },
  { key: 'relation', types: [['scatter', ChartScatter], ['bubble', Droplets]] },
];

function ChartTypeSelector({ selected, onSelect }: { selected: ChartType; onSelect: (type: ChartType) => void }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-5">
      {GROUPS.map(group => (
        <section key={group.key}>
          <h2 className="mb-2 text-sm font-semibold">{t(`typeGroups.${group.key}`)}</h2>
          <div className="grid grid-cols-2 gap-1.5">
            {group.types.map(([type, Icon]) => (
              <button key={type} type="button" data-type={type} aria-pressed={selected === type} onClick={() => onSelect(type)}
                className={cn(
                  'flex min-h-11 items-center gap-2.5 rounded-md border px-2.5 text-left text-sm leading-tight transition-colors',
                  selected === type ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-input hover:bg-accent'
                )}>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 hyphens-auto break-words">{t(`chartTypes.${type}`)}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default memo(ChartTypeSelector);
